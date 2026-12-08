'use strict';

const fs = require('fs');
const path = require('path');

let DatabaseSync = null;
let sqliteLoadError = null;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch (err) {
  sqliteLoadError = err.message;
}

function safeJsonParse(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

function extractTargetDetail(partObj) {
  if (!partObj || typeof partObj !== 'object') return null;
  const input =
    partObj.input ||
    partObj.state?.input ||
    partObj.args ||
    partObj.parameters ||
    null;
  if (!input || typeof input !== 'object') return null;
  const candidate =
    input.filePath ||
    input.file_path ||
    input.path ||
    input.target ||
    input.directory ||
    input.cwd ||
    input.command ||
    null;
  return typeof candidate === 'string' ? candidate : null;
}

function parseSessionDetails(db, row, now, staleBusyMs, ignoredSet, label, color) {
  const busyAt = Number(row.time_busy || 0);
  const idleAt = Number(row.time_idle || 0);
  const updatedAt = Number(row.time_updated || busyAt || 0);

  let currentTool = null;
  let currentDetail = null;
  let lastMsgTs = updatedAt;

  const msgs = db
    .prepare(
      `SELECT type, data
       FROM session_message
       WHERE session_id = ?
       ORDER BY seq DESC
       LIMIT 10`
    )
    .all(row.id);

  for (const m of msgs) {
    const parsed = safeJsonParse(m.data);
    if (!parsed) continue;
    const msgTs = Number(
      parsed.time?.streamed ||
        parsed.time?.completed ||
        parsed.time?.created ||
        0
    );
    if (msgTs > lastMsgTs) lastMsgTs = msgTs;

    if (m.type === 'assistant') {
      const contents = Array.isArray(parsed.content) ? parsed.content : [];
      for (let i = contents.length - 1; i >= 0; i--) {
        const item = contents[i];
        if (!item || typeof item !== 'object') continue;
        if (
          !currentTool &&
          (item.type === 'tool' ||
            item.type === 'tool-call' ||
            item.type === 'tool_use' ||
            item.type === 'tool-invocation')
        ) {
          currentTool = item.tool || item.toolName || item.name || 'tool';
          currentDetail = extractTargetDetail(item);
          break;
        }
      }
      if (currentTool) break;
    }
  }

  const rawWorking = busyAt > idleAt && !ignoredSet.has(row.id);
  const isStale = rawWorking && now - Math.max(busyAt, lastMsgTs) > staleBusyMs;
  const working = rawWorking && !isStale;
  if (!working) return null;

  const elapsedSec = busyAt
    ? Math.max(1, Math.round((now - busyAt) / 1000))
    : 1;
  const dir = row.directory || '';
  const workspaceName = path.basename(dir.replace(/[\\/]+$/, '')) || 'workspace';

  return {
    id: row.id,
    providerId: 'opencode',
    providerLabel: label,
    color,
    title: row.title || currentDetail || workspaceName,
    tool: currentTool || 'thinking',
    workspace: workspaceName,
    elapsedSec,
  };
}

function readOpenCodeState(cfg) {
  const label = (cfg && cfg.label) || 'OpenCode';
  const color = (cfg && cfg.color) || '#f59e0b';
  const dbPath = cfg && cfg.dbPath ? cfg.dbPath : '';
  const staleBusyMs =
    Math.max(1, Number(cfg && cfg.staleBusyMinutes) || 15) * 60 * 1000;
  const ignoredSet = new Set(
    Array.isArray(cfg && cfg.ignoredSessionIds) ? cfg.ignoredSessionIds : []
  );

  const dbExists = Boolean(dbPath) && fs.existsSync(dbPath);
  if (!dbExists || !DatabaseSync) {
    return {
      id: 'opencode',
      label,
      color,
      available: false,
      enabled: cfg ? cfg.enabled : 'auto',
      working: false,
      error: !dbExists
        ? 'opencode.db not found'
        : sqliteLoadError || 'node:sqlite unavailable (requires Node >= 22.5)',
      tasks: [],
    };
  }

  const now = Date.now();
  const tasks = [];
  let error = null;
  let db = null;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    const rows = db
      .prepare(
        `SELECT id, directory, title, model, time_created, time_updated, time_busy, time_idle, idle_outcome
         FROM session_v2
         ORDER BY COALESCE(time_busy, time_updated, time_created) DESC
         LIMIT 12`
      )
      .all();

    for (const row of rows) {
      const task = parseSessionDetails(
        db,
        row,
        now,
        staleBusyMs,
        ignoredSet,
        label,
        color
      );
      if (task) tasks.push(task);
    }
  } catch (err) {
    error = err.message;
  } finally {
    if (db) {
      try {
        db.close();
      } catch (_) {}
    }
  }

  return {
    id: 'opencode',
    label,
    color,
    available: true,
    enabled: cfg ? cfg.enabled : 'auto',
    working: tasks.length > 0,
    error,
    tasks,
  };
}

module.exports = { readOpenCodeState };
