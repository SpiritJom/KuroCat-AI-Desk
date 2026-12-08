'use strict';

const fs = require('fs');
const path = require('path');

const TRANSCRIPT_READ_LIMIT = 2 * 1024 * 1024;
const TRANSCRIPT_PATH_TTL_MS = 1000;
const GIT_CACHE_TTL_MS = 30 * 1000;

let transcriptPathCache = { dir: '', at: 0, resolved: false, path: null };
let transcriptCache = null;
const gitRootCache = new Map();

function safeJsonParse(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

function statIfExists(target) {
  try {
    return fs.statSync(target);
  } catch (_) {
    return null;
  }
}

function dirExists(target) {
  const st = statIfExists(target);
  return Boolean(st && st.isDirectory());
}

function getLatestTranscriptPath(brainDir) {
  try {
    if (!dirExists(brainDir)) return null;
    const entries = fs.readdirSync(brainDir, { withFileTypes: true });
    let bestPath = null;
    let bestMtime = 0;
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      const candidate = path.join(
        brainDir,
        ent.name,
        '.system_generated',
        'logs',
        'transcript.jsonl'
      );
      const st = statIfExists(candidate);
      if (st && st.isFile() && st.mtimeMs > bestMtime) {
        bestMtime = st.mtimeMs;
        bestPath = candidate;
      }
    }
    return bestPath;
  } catch (_) {
    return null;
  }
}

function resolveLatestTranscriptPath(brainDir, now) {
  const age = now - transcriptPathCache.at;
  if (
    transcriptPathCache.resolved &&
    transcriptPathCache.dir === brainDir &&
    age >= 0 &&
    age < TRANSCRIPT_PATH_TTL_MS
  ) {
    return transcriptPathCache.path;
  }
  const found = getLatestTranscriptPath(brainDir);
  transcriptPathCache = { dir: brainDir, at: now, resolved: true, path: found };
  return found;
}

function findGitRepoName(candidatePath, now) {
  if (!candidatePath || typeof candidatePath !== 'string') return null;
  const trimmed = candidatePath.trim().replace(/^["']+|["']+$/g, '');
  if (!trimmed || /^[a-z]+:\/\//i.test(trimmed)) return null;

  const isWinAbs = /^[a-zA-Z]:[\\/]/.test(trimmed);
  const isPosixAbs = trimmed.startsWith('/');
  if (!isWinAbs && !isPosixAbs) return null;

  let startDir = trimmed;
  const st = statIfExists(startDir);
  if (st && !st.isDirectory()) {
    startDir = path.dirname(startDir);
  } else if (!st) {
    startDir = path.dirname(startDir);
  }

  const cached = gitRootCache.get(startDir);
  if (cached && now - cached.at >= 0 && now - cached.at < GIT_CACHE_TTL_MS) {
    return cached.name;
  }

  let cur = startDir;
  let foundName = null;
  for (let depth = 0; depth < 12; depth++) {
    const gitMarker = path.join(cur, '.git');
    if (fs.existsSync(gitMarker)) {
      foundName = path.basename(cur) || null;
      break;
    }
    const parent = path.dirname(cur);
    if (!parent || parent === cur) break;
    cur = parent;
  }

  if (!foundName && st) {
    const fallbackBase = path.basename(startDir);
    if (fallbackBase && fallbackBase !== '.' && fallbackBase !== path.sep) {
      foundName = fallbackBase;
    }
  }

  gitRootCache.set(startDir, { at: now, name: foundName });
  return foundName;
}

function extractPathCandidatesFromArgs(args) {
  if (!args || typeof args !== 'object') return [];
  const candidates = [];
  const directKeys = [
    'Path',
    'path',
    'filePath',
    'file_path',
    'TargetFile',
    'SearchPath',
    'SearchDirectory',
    'DirectoryPath',
    'directory',
    'Cwd',
    'cwd',
  ];
  for (const k of directKeys) {
    if (typeof args[k] === 'string' && args[k].trim()) {
      candidates.push(args[k].trim());
    }
  }
  const cmdText = args.CommandLine || args.command || '';
  if (typeof cmdText === 'string' && cmdText.trim()) {
    const quoted = cmdText.matchAll(/["']([a-zA-Z]:[\\/][^"']+|\/[^"'\s]+)["']/g);
    for (const m of quoted) {
      if (m[1]) candidates.push(m[1]);
    }
  }
  return candidates;
}

function detectWorkspace(stepList, fromIdx, toIdx, now) {
  for (let k = toIdx; k >= fromIdx; k--) {
    const tcs = stepList[k].tool_calls;
    if (!Array.isArray(tcs)) continue;
    for (let j = tcs.length - 1; j >= 0; j--) {
      const args = tcs[j].args || tcs[j].arguments || {};
      const candidates = extractPathCandidatesFromArgs(args);
      for (const c of candidates) {
        const name = findGitRepoName(c, now);
        if (name) return name;
      }
    }
  }
  return 'workspace';
}

function isFinalReplyStep(step) {
  return (
    step.type === 'PLANNER_RESPONSE' &&
    (!Array.isArray(step.tool_calls) || step.tool_calls.length === 0)
  );
}

function parseTranscript(transcriptPath, st) {
  const readLen = Math.min(st.size, TRANSCRIPT_READ_LIMIT);
  const buf = Buffer.alloc(readLen);
  const fd = fs.openSync(transcriptPath, 'r');
  try {
    fs.readSync(fd, buf, 0, readLen, st.size - readLen);
  } finally {
    fs.closeSync(fd);
  }

  const rawLines = buf.toString('utf8').trim().split('\n');
  if (st.size > readLen && rawLines.length > 1) {
    rawLines.shift();
  }
  const steps = [];
  for (const line of rawLines) {
    const parsed = safeJsonParse(line);
    if (parsed && parsed.type) steps.push(parsed);
  }

  let openTurn = null;
  const lastStep = steps[steps.length - 1];
  if (lastStep && !isFinalReplyStep(lastStep)) {
    let turnStartIdx = 0;
    for (let i = steps.length - 1; i >= 0; i--) {
      if (isFinalReplyStep(steps[i])) {
        turnStartIdx = Math.min(steps.length - 1, i + 1);
        break;
      }
    }

    let turnStartTs = 0;
    for (let i = turnStartIdx; i < steps.length; i++) {
      const ts = Date.parse(steps[i].created_at || '');
      if (ts > 0) {
        turnStartTs = ts;
        break;
      }
    }
    if (!turnStartTs) turnStartTs = st.mtimeMs;

    let toolLabel = 'thinking';
    let currentDetail = null;
    const workspaceName = detectWorkspace(steps, turnStartIdx, steps.length - 1, Date.now());

    for (let i = steps.length - 1; i >= turnStartIdx; i--) {
      const s = steps[i];
      if (Array.isArray(s.tool_calls) && s.tool_calls.length > 0) {
        const tc = s.tool_calls[s.tool_calls.length - 1];
        const rawName = tc.name || 'working';
        const args = tc.args || tc.arguments || {};
        const rawDetail =
          args.toolSummary ||
          args.Path ||
          args.CommandLine ||
          args.Role ||
          args.TaskId ||
          null;
        if (typeof rawDetail === 'string') {
          currentDetail = rawDetail.replace(/^"+|"+$/g, '');
        }
        if (lastStep.type === 'CHECKPOINT' && i !== steps.length - 1) {
          toolLabel = `checkpoint • ${rawName}`;
        } else {
          toolLabel = rawName;
        }
        break;
      }
    }

    openTurn = { workspaceName, toolLabel, currentDetail, startTs: turnStartTs };
  }

  return { openTurn };
}

function getTranscriptSummary(brainDir, now) {
  const transcriptPath = resolveLatestTranscriptPath(brainDir, now);
  if (!transcriptPath) return null;
  const st = statIfExists(transcriptPath);
  if (!st) return null;

  const cacheKey = st.mtimeMs + ':' + st.size;
  if (
    !transcriptCache ||
    transcriptCache.path !== transcriptPath ||
    transcriptCache.key !== cacheKey
  ) {
    try {
      const parsed = parseTranscript(transcriptPath, st);
      transcriptCache = {
        path: transcriptPath,
        key: cacheKey,
        mtimeMs: st.mtimeMs,
        openTurn: parsed.openTurn,
      };
    } catch (_) {
      transcriptCache = null;
    }
  }
  return transcriptCache;
}

function readAntigravityState(cfg) {
  const label = (cfg && cfg.label) || 'Antigravity';
  const color = (cfg && cfg.color) || '#6366f1';
  const brainDir = cfg && cfg.brainDir ? cfg.brainDir : '';
  const available = dirExists(brainDir);
  const activeWindowMs =
    Math.max(1, Number(cfg && cfg.activeWindowMinutes) || 10) * 60 * 1000;

  if (!available) {
    return {
      id: 'antigravity',
      label,
      color,
      available: false,
      enabled: cfg ? cfg.enabled : 'auto',
      working: false,
      error: 'brain directory not found',
      tasks: [],
    };
  }

  const now = Date.now();
  let summary = null;
  let error = null;
  try {
    summary = getTranscriptSummary(brainDir, now);
  } catch (err) {
    error = err.message;
  }

  const tasks = [];
  if (summary && summary.openTurn && now - summary.mtimeMs < activeWindowMs) {
    const ot = summary.openTurn;
    tasks.push({
      id: 'antigravity-main',
      providerId: 'antigravity',
      providerLabel: label,
      color,
      title: ot.currentDetail || label,
      tool: ot.toolLabel,
      workspace: ot.workspaceName,
      elapsedSec: Math.max(1, Math.round((now - ot.startTs) / 1000)),
    });
  }

  return {
    id: 'antigravity',
    label,
    color,
    available: true,
    enabled: cfg ? cfg.enabled : 'auto',
    working: tasks.length > 0,
    error,
    tasks,
  };
}

module.exports = { readAntigravityState, detectWorkspace };
