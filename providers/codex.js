'use strict';

const fs = require('fs');
const path = require('path');

const TAIL_READ_LIMIT = 512 * 1024;
const HEAD_READ_LIMIT = 8192;
const MAX_ACTIVE_FILES = 8;
const MAX_CACHE_ENTRIES = 64;

const fileCache = new Map();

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

function truncateText(str, maxLen = 84) {
  if (!str || typeof str !== 'string') return null;
  const clean = str.replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  return clean.length > maxLen ? clean.slice(0, maxLen - 1) + '…' : clean;
}

function readHeadAndTail(filePath, st) {
  const fd = fs.openSync(filePath, 'r');
  try {
    let headLines = [];
    if (st.size > TAIL_READ_LIMIT) {
      const headLen = Math.min(HEAD_READ_LIMIT, st.size);
      const headBuf = Buffer.alloc(headLen);
      fs.readSync(fd, headBuf, 0, headLen, 0);
      headLines = headBuf.toString('utf8').split('\n');
      if (headLen < st.size && headLines.length > 1) headLines.pop();
    }

    const tailLen = Math.min(st.size, TAIL_READ_LIMIT);
    const tailBuf = Buffer.alloc(tailLen);
    fs.readSync(fd, tailBuf, 0, tailLen, st.size - tailLen);
    const tailLines = tailBuf.toString('utf8').trim().split('\n');
    if (st.size > tailLen && tailLines.length > 1) tailLines.shift();

    return headLines.concat(tailLines);
  } finally {
    fs.closeSync(fd);
  }
}

function parseCodexArgsDetail(rawArgs, rawInput) {
  let obj = null;
  if (typeof rawArgs === 'string') obj = safeJsonParse(rawArgs);
  else if (rawArgs && typeof rawArgs === 'object') obj = rawArgs;
  else if (typeof rawInput === 'string') return truncateText(rawInput);
  else if (rawInput && typeof rawInput === 'object') obj = rawInput;

  if (!obj) return truncateText(typeof rawArgs === 'string' ? rawArgs : null);

  if (Array.isArray(obj.cmd)) {
    return truncateText(obj.cmd.join(' '));
  }
  const candidate =
    obj.cmd ||
    obj.command ||
    obj.file_path ||
    obj.path ||
    obj.q ||
    obj.query ||
    null;
  return truncateText(typeof candidate === 'string' ? candidate : null);
}

function extractMessageText(content) {
  if (typeof content === 'string') return truncateText(content);
  if (!Array.isArray(content)) return null;
  for (const part of content) {
    if (part && typeof part.text === 'string' && part.text.trim()) {
      return truncateText(part.text);
    }
  }
  return null;
}

function parseCodexRollout(filePath, st) {
  const rawLines = readHeadAndTail(filePath, st);

  let cwd = null;
  let sessionId = path.basename(filePath, '.jsonl');
  let working = false;
  let lastTool = null;
  let lastToolDetail = null;
  let lastPrompt = null;
  let turnStartTs = 0;

  for (const line of rawLines) {
    const entry = safeJsonParse(line);
    if (!entry || typeof entry !== 'object') continue;

    const ts = Date.parse(entry.timestamp || '');
    const t = entry.type;
    const p = entry.payload || {};

    if (t === 'session_meta') {
      if (typeof p.id === 'string' && p.id.trim()) sessionId = p.id.trim();
      if (typeof p.cwd === 'string' && p.cwd.trim()) cwd = p.cwd.trim();
      continue;
    }

    if (t === 'turn_context') {
      if (typeof p.cwd === 'string' && p.cwd.trim()) cwd = p.cwd.trim();
      continue;
    }

    if (t === 'event_msg') {
      const pt = p.type;
      if (pt === 'token_count') continue;
      if (pt === 'task_started' || pt === 'user_message') {
        working = true;
        turnStartTs = ts > 0 ? ts : st.mtimeMs;
        if (pt === 'user_message') {
          const msg = truncateText(p.message || p.text);
          if (msg) lastPrompt = msg;
        }
        if (!lastTool) lastTool = 'thinking';
      } else if (pt === 'agent_reasoning') {
        working = true;
        if (!turnStartTs) turnStartTs = ts > 0 ? ts : st.mtimeMs;
        if (!lastTool) lastTool = 'thinking';
      } else if (pt === 'task_complete' || pt === 'turn_aborted' || pt === 'turn_complete') {
        working = false;
        lastTool = null;
        lastToolDetail = null;
      }
      continue;
    }

    if (t === 'response_item') {
      const pt = p.type;
      if (pt === 'function_call' || pt === 'custom_tool_call') {
        working = true;
        if (!turnStartTs) turnStartTs = ts > 0 ? ts : st.mtimeMs;
        lastTool = p.name || 'tool';
        lastToolDetail = parseCodexArgsDetail(p.arguments, p.input) || lastToolDetail;
      } else if (
        pt === 'function_call_output' ||
        pt === 'custom_tool_call_output' ||
        pt === 'reasoning'
      ) {
        working = true;
        if (!turnStartTs) turnStartTs = ts > 0 ? ts : st.mtimeMs;
      } else if (pt === 'message') {
        if (p.role === 'user') {
          working = true;
          turnStartTs = ts > 0 ? ts : st.mtimeMs;
          const txt = extractMessageText(p.content);
          if (txt) lastPrompt = txt;
        } else if (p.role === 'assistant' && p.phase !== 'commentary') {
          working = false;
          lastTool = null;
          lastToolDetail = null;
        }
      }
    }
  }

  if (!working) return null;

  const workspace = cwd
    ? path.basename(cwd.replace(/[\\/]+$/, '')) || 'workspace'
    : 'workspace';

  return {
    sessionId,
    workspace,
    tool: lastTool || 'thinking',
    title: lastToolDetail || lastPrompt || workspace,
    startTs: turnStartTs || st.mtimeMs,
  };
}

function getCachedRollout(filePath, st) {
  const prev = fileCache.get(filePath);
  if (prev && prev.mtimeMs === st.mtimeMs && prev.size === st.size) {
    return prev.parsed;
  }
  const parsed = parseCodexRollout(filePath, st);
  if (fileCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = fileCache.keys().next().value;
    if (oldestKey) fileCache.delete(oldestKey);
  }
  fileCache.set(filePath, { mtimeMs: st.mtimeMs, size: st.size, parsed });
  return parsed;
}

function collectRecentRolloutFiles(sessionsDir, now, activeWindowMs) {
  const found = [];

  function walk(dir, depth) {
    if (depth > 4) return;
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (_) {
      return;
    }
    entries.sort((a, b) => b.name.localeCompare(a.name));
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isFile() && ent.name.endsWith('.jsonl')) {
        const st = statIfExists(full);
        if (st && now - st.mtimeMs < activeWindowMs) {
          found.push({ filePath: full, st });
        }
      } else if (ent.isDirectory()) {
        walk(full, depth + 1);
      }
    }
  }

  walk(sessionsDir, 0);
  found.sort((a, b) => b.st.mtimeMs - a.st.mtimeMs);
  return found.slice(0, MAX_ACTIVE_FILES);
}

function readCodexState(cfg) {
  const label = (cfg && cfg.label) || 'Codex';
  const color = (cfg && cfg.color) || '#10b981';
  const sessionsDir = cfg && cfg.sessionsDir ? cfg.sessionsDir : '';
  const available = dirExists(sessionsDir);
  const activeWindowMs =
    Math.max(1, Number(cfg && cfg.activeWindowMinutes) || 10) * 60 * 1000;

  if (!available) {
    return {
      id: 'codex',
      label,
      color,
      available: false,
      enabled: cfg ? cfg.enabled : 'auto',
      working: false,
      error: '~/.codex/sessions directory not found',
      tasks: [],
    };
  }

  const now = Date.now();
  const tasks = [];
  let error = null;

  try {
    const candidates = collectRecentRolloutFiles(sessionsDir, now, activeWindowMs);
    for (const item of candidates) {
      try {
        const parsed = getCachedRollout(item.filePath, item.st);
        if (!parsed) continue;
        tasks.push({
          id: `codex-${parsed.sessionId}`,
          providerId: 'codex',
          providerLabel: label,
          color,
          title: parsed.title,
          tool: parsed.tool,
          workspace: parsed.workspace,
          elapsedSec: Math.max(1, Math.round((now - parsed.startTs) / 1000)),
        });
      } catch (_) {}
    }
  } catch (err) {
    error = err.message;
  }

  return {
    id: 'codex',
    label,
    color,
    available: true,
    enabled: cfg ? cfg.enabled : 'auto',
    working: tasks.length > 0,
    error,
    tasks,
  };
}

module.exports = { readCodexState };
