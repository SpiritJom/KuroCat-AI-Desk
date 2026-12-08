/* KuroCat Custom Theme-Aware Floating Tooltip Controller */
'use strict';

(function (global) {
  const EDGE_MARGIN = 8;
  const GAP = 9;
  const COLD_DELAY_MS = 180;
  const WARM_DELAY_MS = 40;
  const WARM_WINDOW_MS = 350;

  let tipEl = null;
  let titleEl = null;
  let subEl = null;
  let activeTarget = null;
  let showTimer = null;
  let lastHideAt = 0;
  let lastPointerDownAt = 0;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function ensureTipEl() {
    if (tipEl && tipEl.parentNode) return tipEl;
    const doc = global.document;
    if (!doc || !doc.body) return null;

    const existing = typeof doc.getElementById === 'function' ? doc.getElementById('kcTooltip') : null;
    if (existing) {
      tipEl = existing;
      titleEl = existing.querySelector ? existing.querySelector('.kc-tip-title') : null;
      subEl = existing.querySelector ? existing.querySelector('.kc-tip-sub') : null;
      return tipEl;
    }

    const wrap = doc.createElement('div');
    wrap.id = 'kcTooltip';
    wrap.className = 'kc-tip';
    if (wrap.setAttribute) {
      wrap.setAttribute('role', 'tooltip');
      wrap.setAttribute('aria-hidden', 'true');
    }
    if (wrap.dataset) wrap.dataset.pos = 'top';

    const surface = doc.createElement('div');
    surface.className = 'kc-tip-surface';

    const accent = doc.createElement('span');
    accent.className = 'kc-tip-accent';
    if (accent.setAttribute) accent.setAttribute('aria-hidden', 'true');

    const body = doc.createElement('div');
    body.className = 'kc-tip-body';

    const t = doc.createElement('span');
    t.className = 'kc-tip-title';

    const s = doc.createElement('span');
    s.className = 'kc-tip-sub';
    s.hidden = true;

    const arrow = doc.createElement('span');
    arrow.className = 'kc-tip-arrow';
    if (arrow.setAttribute) arrow.setAttribute('aria-hidden', 'true');

    body.appendChild(t);
    body.appendChild(s);
    surface.appendChild(accent);
    surface.appendChild(body);
    wrap.appendChild(surface);
    wrap.appendChild(arrow);
    doc.body.appendChild(wrap);

    tipEl = wrap;
    titleEl = t;
    subEl = s;
    return tipEl;
  }

  function harvestTitle(el) {
    if (!el || typeof el.hasAttribute !== 'function') return;
    if (!el.hasAttribute('title')) return;
    const raw = (el.getAttribute('title') || '').trim();
    el.removeAttribute('title');
    if (!raw) return;
    if (el.dataset && !el.dataset.tip) el.dataset.tip = raw;
    if (!el.hasAttribute('aria-label')) {
      const txt = (el.textContent || '').trim();
      if (!txt) el.setAttribute('aria-label', raw);
    }
  }

  function harvestAllTitles(root) {
    const doc = global.document;
    const scope = root || doc;
    if (!scope || typeof scope.querySelectorAll !== 'function') return;
    const nodes = scope.querySelectorAll('[title]');
    for (let i = 0; i < nodes.length; i++) {
      harvestTitle(nodes[i]);
    }
  }

  function asElement(node) {
    if (!node) return null;
    if (node.nodeType === 1) return node;
    return node.parentElement || null;
  }

  function findTipTarget(node) {
    const el = asElement(node);
    if (!el || typeof el.closest !== 'function') return null;
    const match = el.closest('[data-tip], [title]');
    if (match) harvestTitle(match);
    return match;
  }

  function isSuppressed(target) {
    if (!target || typeof target.closest !== 'function') return true;
    const openDd = target.closest('.dd.open, .sdd.open');
    if (openDd) {
      const btn = openDd.querySelector ? openDd.querySelector('.dd-btn, .sdd-btn') : null;
      if (btn && (btn === target || (typeof btn.contains === 'function' && btn.contains(target)))) {
        return true;
      }
    }
    const text = target.dataset && target.dataset.tip ? String(target.dataset.tip).trim() : '';
    return !text;
  }

  function positionTip(target, tip) {
    const rect = typeof target.getBoundingClientRect === 'function'
      ? target.getBoundingClientRect()
      : { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
    const vw = global.innerWidth || (global.document && global.document.documentElement && global.document.documentElement.clientWidth) || 1280;
    const vh = global.innerHeight || (global.document && global.document.documentElement && global.document.documentElement.clientHeight) || 720;

    const tipW = tip.offsetWidth || 120;
    const tipH = tip.offsetHeight || 34;

    const preferred = (target.dataset && target.dataset.tipPos === 'bottom') ? 'bottom' : 'top';
    const spaceAbove = rect.top - EDGE_MARGIN;
    const spaceBelow = vh - rect.bottom - EDGE_MARGIN;

    let pos = preferred;
    if (preferred === 'top' && (rect.top - GAP - tipH) < EDGE_MARGIN && spaceBelow > spaceAbove) {
      pos = 'bottom';
    } else if (preferred === 'bottom' && (rect.bottom + GAP + tipH) > (vh - EDGE_MARGIN) && spaceAbove > spaceBelow) {
      pos = 'top';
    }

    let top = pos === 'top' ? (rect.top - GAP - tipH) : (rect.bottom + GAP);
    top = clamp(top, EDGE_MARGIN, Math.max(EDGE_MARGIN, vh - tipH - EDGE_MARGIN));

    const targetCenterX = rect.left + rect.width / 2;
    let left = targetCenterX - tipW / 2;
    left = clamp(left, EDGE_MARGIN, Math.max(EDGE_MARGIN, vw - tipW - EDGE_MARGIN));

    const arrowX = clamp(targetCenterX - left, 14, Math.max(14, tipW - 14));

    if (tip.dataset) tip.dataset.pos = pos;
    if (tip.setAttribute) tip.setAttribute('data-pos', pos);
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
    if (typeof tip.style.setProperty === 'function') {
      tip.style.setProperty('--tip-arrow-x', Math.round(arrowX) + 'px');
    }
  }

  function show(target) {
    if (showTimer) {
      global.clearTimeout(showTimer);
      showTimer = null;
    }
    if (!target) return;
    harvestTitle(target);
    if (isSuppressed(target)) return;

    const tip = ensureTipEl();
    if (!tip || !titleEl) return;

    const mainText = String((target.dataset && target.dataset.tip) || '').trim();
    const subText = String((target.dataset && target.dataset.tipSub) || '').trim();
    if (!mainText) return;

    activeTarget = target;
    titleEl.textContent = mainText;
    if (subEl) {
      if (subText) {
        subEl.textContent = subText;
        subEl.hidden = false;
      } else {
        subEl.textContent = '';
        subEl.hidden = true;
      }
    }

    positionTip(target, tip);
    if (tip.classList) tip.classList.add('visible');
    if (tip.setAttribute) tip.setAttribute('aria-hidden', 'false');
  }

  function hide(immediate) {
    if (showTimer) {
      global.clearTimeout(showTimer);
      showTimer = null;
    }
    if (activeTarget) lastHideAt = Date.now();
    activeTarget = null;
    if (!tipEl) return;
    if (tipEl.classList) tipEl.classList.remove('visible');
    if (tipEl.setAttribute) tipEl.setAttribute('aria-hidden', 'true');
    if (immediate && tipEl.style) {
      tipEl.style.left = '-9999px';
    }
  }

  function scheduleShow(target) {
    if (showTimer) {
      global.clearTimeout(showTimer);
      showTimer = null;
    }
    if (!target) return;
    harvestTitle(target);
    if (isSuppressed(target)) return;

    const warm = activeTarget !== null || (Date.now() - lastHideAt) < WARM_WINDOW_MS;
    const delay = warm ? WARM_DELAY_MS : COLD_DELAY_MS;
    showTimer = global.setTimeout(() => {
      showTimer = null;
      show(target);
    }, delay);
  }

  function bindEvents() {
    const doc = global.document;
    if (!doc || typeof doc.addEventListener !== 'function') return;

    doc.addEventListener('pointerover', (e) => {
      const target = findTipTarget(e.target);
      if (!target) return;
      if (target === activeTarget && !showTimer) return;
      scheduleShow(target);
    });

    doc.addEventListener('pointerout', (e) => {
      if (!activeTarget && !showTimer) return;
      const related = asElement(e.relatedTarget);
      if (activeTarget && related && typeof activeTarget.contains === 'function' && activeTarget.contains(related)) {
        return;
      }
      const nextTarget = related ? findTipTarget(related) : null;
      if (nextTarget && nextTarget === activeTarget) return;
      hide(false);
    });

    doc.addEventListener('focusin', (e) => {
      if (Date.now() - lastPointerDownAt < 250) return;
      const target = findTipTarget(e.target);
      if (!target) return;
      show(target);
    });

    doc.addEventListener('focusout', () => {
      hide(false);
    });

    doc.addEventListener('pointerdown', () => {
      lastPointerDownAt = Date.now();
      hide(false);
    }, true);

    doc.addEventListener('click', () => {
      lastPointerDownAt = Date.now();
      hide(false);
    }, true);

    doc.addEventListener('scroll', () => {
      hide(false);
    }, true);

    doc.addEventListener('wheel', () => {
      hide(false);
    }, { passive: true });

    doc.addEventListener('keydown', (e) => {
      if (e && e.key === 'Escape') hide(false);
    });

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('resize', () => hide(false));
      global.addEventListener('blur', () => hide(false));
    }

    if (doc.readyState === 'loading') {
      doc.addEventListener('DOMContentLoaded', () => {
        ensureTipEl();
        harvestAllTitles(doc);
      });
    } else {
      ensureTipEl();
      harvestAllTitles(doc);
    }
  }

  bindEvents();

  global.KuroTooltip = {
    show,
    hide,
    refresh: () => harvestAllTitles(global.document)
  };
})(typeof window !== 'undefined' ? window : globalThis);
