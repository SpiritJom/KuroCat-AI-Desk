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

function extractToolInputDetail(input) {
  if (!input || typeof input !== 'object') return null;
  const raw =
    input.description ||
    input.file_path ||
    input.path ||
    input.command ||
    input.pattern ||
    input.query ||
    input.url ||
    null;
  return truncateText(typeof raw === 'string' ? raw : null);
}

function decodeProjectFolder(folderName) {
  if (!folderName || typeof folderName !== 'string') return 'workspace';
  const parts = folderName.split('-').filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : folderName;
}

function parseClaudeTranscript(filePath, st, projectFolder) {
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

    if (typeof entry.cwd === 'string' && entry.cwd.trim()) {
      cwd = entry.cwd.trim();
    }
    if (typeof entry.sessionId === 'string' && entry.sessionId.trim()) {
      sessionId = entry.sessionId.trim();
    }

    const ts = Date.parse(entry.timestamp || '');
    const t = entry.type;

    if (t === 'system') {
      if (entry.subtype === 'turn_duration') {
        working = false;
        lastTool = null;
        lastToolDetail = null;
      }
      continue;
    }

    if (t === 'user') {
      if (entry.isMeta) continue;
      const content = entry.message && entry.message.content;
      const isToolResult =
        Array.isArray(content) &&
        content.length > 0 &&
        content.every((b) => b && b.type === 'tool_result');

      if (!isToolResult) {
        let text = null;
        if (typeof content === 'string') {
          text = content;
        } else if (Array.isArray(content)) {
          const tb = content.find((b) => b && b.type === 'text' && typeof b.text === 'string');
          if (tb) text = tb.text;
        }
        const clean = truncateText(text);
        if (clean) lastPrompt = clean;
        turnStartTs = ts > 0 ? ts : st.mtimeMs;
        lastTool = 'thinking';
        lastToolDetail = null;
      }
      working = true;
      continue;
    }

    if (t === 'progress') {
      working = true;
      if (!turnStartTs) turnStartTs = ts > 0 ? ts : st.mtimeMs;
      if (entry.data && typeof entry.data.type === 'string' && !lastTool) {
        lastTool = entry.data.type;
      }
      continue;
    }

    if (t === 'assistant') {
      const msg = entry.message || {};
      const content = Array.isArray(msg.content) ? msg.content : [];
      const toolUses = content.filter((b) => b && b.type === 'tool_use');
      const hasText = content.some((b) => b && b.type === 'text' && b.text && b.text.trim());
      const hasOnlyThinking = content.length > 0 && content.every((b) => b && b.type === 'thinking');

      if (toolUses.length > 0 || msg.stop_reason === 'tool_use') {
        working = true;
        if (!turnStartTs) turnStartTs = ts > 0 ? ts : st.mtimeMs;
        if (toolUses.length > 0) {
          const latest = toolUses[toolUses.length - 1];
          lastTool = latest.name || 'tool';
          lastToolDetail = extractToolInputDetail(latest.input) || lastToolDetail;
        }
      } else if (hasOnlyThinking) {
        working = true;
        if (!turnStartTs) turnStartTs = ts > 0 ? ts : st.mtimeMs;
        lastTool = lastTool || 'thinking';
      } else if (hasText) {
        working = false;
        lastTool = null;
        lastToolDetail = null;
      }
    }
  }

  if (!working) return null;

  const workspace = cwd
    ? path.basename(cwd.replace(/[\\/]+$/, '')) || decodeProjectFolder(projectFolder)
    : decodeProjectFolder(projectFolder);

  return {
    sessionId,
    workspace,
    tool: lastTool || 'thinking',
    title: lastToolDetail || lastPrompt || workspace,
    startTs: turnStartTs || st.mtimeMs,
  };
}

function getCachedSession(filePath, st, projectFolder) {
  const prev = fileCache.get(filePath);
  if (prev && prev.mtimeMs === st.mtimeMs && prev.size === st.size) {
    return prev.parsed;
  }
  const parsed = parseClaudeTranscript(filePath, st, projectFolder);
  if (fileCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = fileCache.keys().next().value;
    if (oldestKey) fileCache.delete(oldestKey);
  }
  fileCache.set(filePath, { mtimeMs: st.mtimeMs, size: st.size, parsed });
  return parsed;
}

function collectRecentJsonlFiles(projectsDir, now, activeWindowMs) {
  const found = [];
  const entries = fs.readdirSync(projectsDir, { withFileTypes: true });
  for (const ent of entries) {
    const full = path.join(projectsDir, ent.name);
    if (ent.isFile() && ent.name.endsWith('.jsonl')) {
      const st = statIfExists(full);
      if (st && now - st.mtimeMs < activeWindowMs) {
        found.push({ filePath: full, st, projectFolder: 'workspace' });
      }
    } else if (ent.isDirectory()) {
      let children = [];
      try {
        children = fs.readdirSync(full, { withFileTypes: true });
      } catch (_) {
        continue;
      }
      for (const ch of children) {
        if (!ch.isFile() || !ch.name.endsWith('.jsonl')) continue;
        const fp = path.join(full, ch.name);
        const st = statIfExists(fp);
        if (st && now - st.mtimeMs < activeWindowMs) {
          found.push({ filePath: fp, st, projectFolder: ent.name });
        }
      }
    }
  }
  found.sort((a, b) => b.st.mtimeMs - a.st.mtimeMs);
  return found.slice(0, MAX_ACTIVE_FILES);
}

function readClaudeCodeState(cfg) {
  const label = (cfg && cfg.label) || 'Claude Code';
  const color = (cfg && cfg.color) || '#d97757';
  const projectsDir = cfg && cfg.projectsDir ? cfg.projectsDir : '';
  const available = dirExists(projectsDir);
  const activeWindowMs =
    Math.max(1, Number(cfg && cfg.activeWindowMinutes) || 10) * 60 * 1000;

  if (!available) {
    return {
      id: 'claude-code',
      label,
      color,
      available: false,
      enabled: cfg ? cfg.enabled : 'auto',
      working: false,
      error: '~/.claude/projects directory not found',
      tasks: [],
    };
  }

  const now = Date.now();
  const tasks = [];
  let error = null;

  try {
    const candidates = collectRecentJsonlFiles(projectsDir, now, activeWindowMs);
    for (const item of candidates) {
      try {
        const parsed = getCachedSession(item.filePath, item.st, item.projectFolder);
        if (!parsed) continue;
        tasks.push({
          id: `claude-${parsed.sessionId}`,
          providerId: 'claude-code',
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
    id: 'claude-code',
    label,
    color,
    available: true,
    enabled: cfg ? cfg.enabled : 'auto',
    working: tasks.length > 0,
    error,
    tasks,
  };
}

module.exports = { readClaudeCodeState };
