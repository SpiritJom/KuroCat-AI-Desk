'use strict';

const { readAntigravityState } = require('./antigravity');
const { readOpenCodeState } = require('./opencode');
const { readClaudeCodeState } = require('./claude-code');
const { readCodexState } = require('./codex');

function isProviderVisible(result) {
  if (!result) return false;
  if (result.enabled === false) return false;
  if (result.enabled === true) return true;
  return Boolean(result.available);
}

function safeReadProvider(id, cfg, fn) {
  try {
    return fn(cfg);
  } catch (err) {
    return {
      id,
      label: (cfg && cfg.label) || id,
      color: (cfg && cfg.color) || '#64748b',
      available: false,
      enabled: cfg ? cfg.enabled : 'auto',
      working: false,
      error: err.message,
      tasks: [],
    };
  }
}

function collectStatus(config) {
  const providerResults = [
    safeReadProvider('antigravity', config.providers.antigravity, readAntigravityState),
    safeReadProvider('opencode', config.providers.opencode, readOpenCodeState),
    safeReadProvider('claude-code', config.providers.claudeCode, readClaudeCodeState),
    safeReadProvider('codex', config.providers.codex, readCodexState),
  ];

  const visibleProviders = providerResults.filter(isProviderVisible);
  const mode = config.petOnly || visibleProviders.length === 0 ? 'pet-only' : 'agents';

  const providers =
    mode === 'pet-only'
      ? []
      : visibleProviders.map((p) => ({
          id: p.id,
          label: p.label,
          color: p.color,
          available: p.available,
          working: p.working,
          activeCount: p.tasks.length,
        }));

  const tasks =
    mode === 'pet-only'
      ? []
      : visibleProviders.flatMap((p) => p.tasks);

  return {
    timestamp: new Date().toISOString(),
    mode,
    providers,
    tasks,
    allProviders: providerResults.map((p) => ({
      id: p.id,
      label: p.label,
      enabled: p.enabled,
      available: p.available,
      working: p.working,
      activeCount: p.tasks.length,
      error: p.error || null,
    })),
  };
}

module.exports = { collectStatus };
