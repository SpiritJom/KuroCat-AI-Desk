/* Shared Preferences Sync across Browser, Tauri 2 Overlay, Studio, and OBS */
(function () {
  'use strict';

  const SYNC_KEYS = new Set([
    'kurocat.cfg.v1',
    'kurocat.builds.v1',
    'kurocat.cats.v1',
    'kurocat.presetOverrides.v1',
  ]);

  let storage = null;
  try {
    storage = window.localStorage;
  } catch (_) {
    return;
  }
  if (!storage || typeof window.fetch !== 'function') return;

  const clientId = 'c_' + Math.random().toString(36).slice(2) + '_' + Date.now().toString(36);
  let currentRev = 0;
  let applyingRemote = false;
  let flushTimer = 0;
  let pending = new Map();
  let es = null;

  const origSetItem = Storage.prototype.setItem;
  const origRemoveItem = Storage.prototype.removeItem;

  function emitSyntheticStorage(key) {
    let ev = null;
    try {
      ev = new StorageEvent('storage', { key: key, storageArea: storage });
    } catch (_) {
      ev = new Event('storage');
      ev.key = key;
      ev.storageArea = storage;
    }
    window.dispatchEvent(ev);
  }

  function flushPending(useKeepalive) {
    if (flushTimer) {
      window.clearTimeout(flushTimer);
      flushTimer = 0;
    }
    if (pending.size === 0) return Promise.resolve();
    const data = {};
    for (const [k, v] of pending.entries()) {
      data[k] = v;
    }
    pending.clear();
    return window.fetch('/api/prefs', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: clientId, data: data }),
      keepalive: !!useKeepalive,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res && typeof res.rev === 'number' && res.rev > currentRev) {
          currentRev = res.rev;
        }
      })
      .catch(() => {});
  }

  function queueKey(key, value) {
    pending.set(key, value);
    if (flushTimer) window.clearTimeout(flushTimer);
    flushTimer = window.setTimeout(() => {
      flushPending(false);
    }, 180);
  }

  Storage.prototype.setItem = function (key, value) {
    const k = String(key);
    const v = String(value);
    origSetItem.call(this, k, v);
    if (this === storage && !applyingRemote && SYNC_KEYS.has(k)) {
      queueKey(k, v);
    }
  };

  Storage.prototype.removeItem = function (key) {
    const k = String(key);
    origRemoveItem.call(this, k);
    if (this === storage && !applyingRemote && SYNC_KEYS.has(k)) {
      queueKey(k, null);
    }
  };

  function collectLocalSnapshot() {
    const out = {};
    let count = 0;
    for (const k of SYNC_KEYS) {
      try {
        const v = storage.getItem(k);
        if (typeof v === 'string') {
          out[k] = v;
          count++;
        }
      } catch (_) {}
    }
    return count > 0 ? out : null;
  }

  function applyRemoteData(res, isInitial) {
    const incoming = (res && res.data && typeof res.data === 'object') ? res.data : {};
    let changed = false;
    applyingRemote = true;
    try {
      for (const k of SYNC_KEYS) {
        if (Object.prototype.hasOwnProperty.call(incoming, k) && typeof incoming[k] === 'string') {
          if (storage.getItem(k) !== incoming[k]) {
            origSetItem.call(storage, k, incoming[k]);
            changed = true;
          }
        } else if (!isInitial && storage.getItem(k) !== null) {
          origRemoveItem.call(storage, k);
          changed = true;
        }
      }
    } finally {
      applyingRemote = false;
    }
    if (typeof res.rev === 'number' && res.rev > currentRev) {
      currentRev = res.rev;
    }
    if (changed) {
      emitSyntheticStorage('kurocat.cfg.v1');
    }
  }

  function pullFromServer(isInitial) {
    return window.fetch('/api/prefs', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!res) return;
        const serverHasData = res.rev > 0 && res.data && Object.keys(res.data).length > 0;
        if (serverHasData) {
          applyRemoteData(res, isInitial);
        } else if (isInitial && res.rev === 0) {
          const localSeed = collectLocalSnapshot();
          if (localSeed) {
            for (const k of Object.keys(localSeed)) {
              pending.set(k, localSeed[k]);
            }
            return flushPending(false);
          }
        }
      })
      .catch(() => {});
  }

  function connectEvents() {
    if (typeof EventSource === 'undefined') return;
    es = new EventSource('/api/prefs-events');
    es.onmessage = function (ev) {
      try {
        const msg = JSON.parse(ev.data);
        if (!msg || msg.clientId === clientId) return;
        if (typeof msg.rev === 'number' && msg.rev <= currentRev) return;
        pullFromServer(false);
      } catch (_) {}
    };
  }

  function startSync() {
    pullFromServer(true);
    connectEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.setTimeout(startSync, 0);
    }, { once: true });
  } else {
    window.setTimeout(startSync, 0);
  }

  window.addEventListener('pagehide', () => {
    flushPending(true);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (!es || es.readyState !== 1) {
      pullFromServer(false);
    }
  });
})();
