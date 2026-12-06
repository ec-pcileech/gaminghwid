/**
 * STARLINE plugin: Changelog Translate
 *
 * - Update log body always uses English as the source text
 * - Floating translate button at the bottom-right of the changelog view
 * - Click → pick a language; selection is remembered and applied to ALL log entries
 * - Click again / choose English → restore original English
 *
 * Fix: do NOT override #uiChangelogView position (must stay position:fixed from .ui-view)
 */
const plugin = (function () {
  var BTN_ID = 'clt-fab';
  var POP_ID = 'clt-pop';
  var ROOT_SEL = '#uiChangelogView';
  var LIST_SEL = '#uiLogList';
  var STORAGE_KEY = 'starline.changelog.translateLang';

  var LANGS = [
    { code: 'en',    g: 'en',    label: 'English',    native: 'English' },
    { code: 'zh',    g: 'zh-CN', label: 'Chinese',    native: '中文' },
    { code: 'ru',    g: 'ru',    label: 'Russian',    native: 'Русский' },
    { code: 'de',    g: 'de',    label: 'German',     native: 'Deutsch' },
    { code: 'ja',    g: 'ja',    label: 'Japanese',   native: '日本語' },
    { code: 'es',    g: 'es',    label: 'Spanish',    native: 'Español' },
    { code: 'tr',    g: 'tr',    label: 'Turkish',    native: 'Türkçe' },
    { code: 'pt',    g: 'pt',    label: 'Portuguese', native: 'Português' },
    { code: 'fr',    g: 'fr',    label: 'French',     native: 'Français' },
    { code: 'ko',    g: 'ko',    label: 'Korean',     native: '한국어' },
    { code: 'it',    g: 'it',    label: 'Italian',    native: 'Italiano' },
    { code: 'pl',    g: 'pl',    label: 'Polish',     native: 'Polski' },
    { code: 'uk',    g: 'uk',    label: 'Ukrainian',  native: 'Українська' },
    { code: 'vi',    g: 'vi',    label: 'Vietnamese', native: 'Tiếng Việt' }
  ];

  var CACHE = Object.create(null);
  var targetLang = 'en';
  var busy = false;
  var sheet = null;
  var observer = null;
  var viewObserver = null;
  var patchedLogItems = false;
  var origLogItems = null;

  function loadPref() {
    try {
      var v = localStorage.getItem(STORAGE_KEY);
      if (v && LANGS.some(function (l) { return l.code === v; })) targetLang = v;
    } catch (e) {}
  }
  function savePref() {
    try { localStorage.setItem(STORAGE_KEY, targetLang); } catch (e) {}
  }

  function gCode(code) {
    for (var i = 0; i < LANGS.length; i++) {
      if (LANGS[i].code === code) return LANGS[i].g;
    }
    return 'en';
  }

  function isChangelogOpen() {
    var view = document.querySelector(ROOT_SEL);
    return !!(view && view.classList.contains('open'));
  }

  /* ── force English source from UI_CHANGELOG ── */
  function patchLogItems() {
    if (patchedLogItems) return;
    if (typeof window.uiLogItems !== 'function') return;
    origLogItems = window.uiLogItems;
    window.uiLogItems = function (entry) {
      if (entry && entry.en) return entry.en;
      if (origLogItems) return origLogItems(entry) || [];
      return [];
    };
    patchedLogItems = true;
  }

  function unpatchLogItems() {
    if (patchedLogItems && origLogItems) {
      window.uiLogItems = origLogItems;
    }
    patchedLogItems = false;
    origLogItems = null;
  }

  /* ── CSS: never touch #uiChangelogView position / display ── */
  function cssText() {
    return [
      /* floating action button — fixed to viewport, only shown while changelog is open */
      '#' + BTN_ID + '{',
      '  position:fixed;right:22px;bottom:22px;z-index:2147482500;',
      '  width:44px;height:44px;border-radius:50%;padding:0;',
      '  display:grid;place-items:center;cursor:pointer;',
      '  border:1px solid var(--border-2,rgba(255,255,255,.14));',
      '  background:var(--surface-2,rgba(34,34,40,.9));',
      '  color:var(--text,#fff);',
      '  box-shadow:var(--lq-drop,0 10px 28px rgba(0,0,0,.35)),var(--lq-hi,none);',
      '  backdrop-filter:blur(18px) saturate(160%);-webkit-backdrop-filter:blur(18px) saturate(160%);',
      '  opacity:0;pointer-events:none;transform:scale(.9);',
      '  transition:opacity .18s ease,transform .18s cubic-bezier(.2,.75,.25,1),background .15s,border-color .15s,color .15s,box-shadow .18s}',
      '#' + BTN_ID + '.clt-show{opacity:1;pointer-events:auto;transform:scale(1)}',
      '#' + BTN_ID + ':hover{',
      '  transform:scale(1.06);',
      '  border-color:var(--accent,#3b82f6);',
      '  color:var(--accent,#3b82f6);',
      '  background:color-mix(in srgb,var(--accent,#3b82f6) 14%,var(--surface-2,rgba(34,34,40,.92)))}',
      '#' + BTN_ID + '.clt-show:active{transform:scale(.94)}',
      '#' + BTN_ID + '.clt-busy{pointer-events:none;opacity:.75}',
      '#' + BTN_ID + '.clt-busy svg{animation:cltSpin .7s linear infinite}',
      '#' + BTN_ID + '.clt-on{',
      '  color:var(--accent,#3b82f6);',
      '  border-color:color-mix(in srgb,var(--accent,#3b82f6) 50%,transparent);',
      '  box-shadow:0 0 0 3px var(--accent-soft,rgba(59,130,246,.18)),var(--lq-drop,0 10px 28px rgba(0,0,0,.35))}',
      '#' + BTN_ID + ' svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
      '@keyframes cltSpin{to{transform:rotate(360deg)}}',

      '#' + POP_ID + '{',
      '  position:fixed;right:22px;bottom:74px;z-index:2147482501;',
      '  width:220px;max-height:min(360px,60vh);overflow-y:auto;',
      '  padding:6px;border-radius:var(--radius-lg,14px);',
      '  border:1px solid var(--border-2,rgba(255,255,255,.14));',
      '  background:var(--surface-3,rgba(46,46,54,.94));',
      '  box-shadow:var(--lq-drop,0 14px 40px rgba(0,0,0,.4)),var(--lq-hi,none);',
      '  backdrop-filter:blur(22px) saturate(170%);-webkit-backdrop-filter:blur(22px) saturate(170%);',
      '  display:none;flex-direction:column;gap:2px;',
      '  animation:cltPop .14s cubic-bezier(.2,.8,.2,1)}',
      '#' + POP_ID + '.open{display:flex}',
      '@keyframes cltPop{from{opacity:0;transform:translateY(8px) scale(.96)}to{opacity:1;transform:none}}',
      '#' + POP_ID + ' .clt-head{',
      '  padding:8px 10px 6px;font-size:11px;font-weight:700;letter-spacing:.4px;',
      '  text-transform:uppercase;color:var(--text-3,rgba(255,255,255,.45))}',
      '#' + POP_ID + ' .clt-item{',
      '  display:flex;align-items:center;gap:10px;width:100%;',
      '  padding:9px 10px;border:0;border-radius:10px;',
      '  background:transparent;color:var(--text,#fff);',
      '  font:500 13px var(--font,system-ui,sans-serif);text-align:left;cursor:pointer;',
      '  transition:background .12s ease}',
      '#' + POP_ID + ' .clt-item:hover{background:var(--surface-2,rgba(255,255,255,.06))}',
      '#' + POP_ID + ' .clt-item.on{',
      '  background:var(--accent-soft,rgba(59,130,246,.16));color:var(--accent,#3b82f6)}',
      '#' + POP_ID + ' .clt-item .clt-native{flex:1;min-width:0}',
      '#' + POP_ID + ' .clt-item .clt-sub{',
      '  font-size:11px;color:var(--text-3,rgba(255,255,255,.4));margin-top:1px}',
      '#' + POP_ID + ' .clt-item .clt-check{width:16px;height:16px;flex:none;opacity:0}',
      '#' + POP_ID + ' .clt-item.on .clt-check{opacity:1}',
      '#' + POP_ID + '::-webkit-scrollbar{width:6px}',
      '#' + POP_ID + '::-webkit-scrollbar-thumb{background:var(--border-2);border-radius:3px}',

      LIST_SEL + ' .ui-log-item[data-clt="1"] span{transition:opacity .15s ease}',

      '@media (prefers-reduced-motion:reduce){',
      '  #' + BTN_ID + '.clt-busy svg{animation:none}',
      '  #' + POP_ID + '{animation:none}}'
    ].join('\n');
  }

  function parseGoogle(json) {
    if (!json || !json[0]) return '';
    var out = '';
    for (var i = 0; i < json[0].length; i++) {
      if (json[0][i] && typeof json[0][i][0] === 'string') out += json[0][i][0];
    }
    return out;
  }

  function translateOne(text, tl) {
    var key = text + '\u0001' + tl;
    if (CACHE[key]) return Promise.resolve(CACHE[key]);
    var url = 'https://translate.googleapis.com/translate_a/single'
      + '?client=gtx&sl=en&tl=' + encodeURIComponent(tl)
      + '&dt=t&q=' + encodeURIComponent(text);
    return fetch(url, { method: 'GET', credentials: 'omit', cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var t = parseGoogle(data);
        if (!t) throw new Error('empty');
        CACHE[key] = t;
        return t;
      });
  }

  function mapPool(items, limit, worker) {
    var i = 0, active = 0, results = new Array(items.length);
    return new Promise(function (resolve) {
      function next() {
        if (i >= items.length && active === 0) return resolve(results);
        while (active < limit && i < items.length) {
          (function (idx) {
            active++;
            Promise.resolve(worker(items[idx], idx))
              .then(function (v) { results[idx] = v; })
              .catch(function () { results[idx] = null; })
              .then(function () { active--; next(); });
          })(i++);
        }
      }
      next();
    });
  }

  function itemNodes() {
    var list = document.querySelector(LIST_SEL);
    if (!list) return [];
    return Array.prototype.slice.call(list.querySelectorAll('.ui-log-item > span'));
  }

  function rememberOriginals(nodes) {
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.getAttribute('data-clt-src') == null) {
        n.setAttribute('data-clt-src', n.textContent || '');
      }
    }
  }

  function restoreEnglish() {
    var nodes = itemNodes();
    for (var i = 0; i < nodes.length; i++) {
      var src = nodes[i].getAttribute('data-clt-src');
      if (src != null) nodes[i].textContent = src;
      nodes[i].removeAttribute('data-clt');
    }
  }

  function applyTranslation(code) {
    var nodes = itemNodes();
    if (!nodes.length) return Promise.resolve();
    rememberOriginals(nodes);
    if (code === 'en') {
      restoreEnglish();
      return Promise.resolve();
    }
    var tl = gCode(code);
    var jobs = nodes.map(function (n) {
      return n.getAttribute('data-clt-src') || n.textContent || '';
    });
    return mapPool(jobs, 4, function (text) {
      if (!text.trim()) return Promise.resolve(text);
      return translateOne(text, tl);
    }).then(function (translated) {
      for (var i = 0; i < nodes.length; i++) {
        if (!nodes[i].isConnected) continue;
        if (translated[i]) {
          nodes[i].textContent = translated[i];
          nodes[i].setAttribute('data-clt', '1');
        }
      }
    });
  }

  var ICON =
    '<svg viewBox="0 0 24 24"><path d="M5 8h14M5 8c0 4.5 3 8 7 9"/>' +
    '<path d="M12 4v1"/><path d="M9 20l3-9 3 9"/><path d="M9.5 15h5"/></svg>';
  var CHECK =
    '<svg class="clt-check" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>';

  function ensureUi() {
    if (!document.getElementById(BTN_ID)) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = BTN_ID;
      btn.title = 'Translate update log';
      btn.setAttribute('aria-label', 'Translate update log');
      btn.innerHTML = ICON;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        togglePop();
      });
      document.body.appendChild(btn);
    }
    if (!document.getElementById(POP_ID)) {
      var pop = document.createElement('div');
      pop.id = POP_ID;
      pop.setAttribute('role', 'menu');
      rebuildPop(pop);
      document.body.appendChild(pop);
    }
    syncFabVisibility();
  }

  function rebuildPop(pop) {
    pop = pop || document.getElementById(POP_ID);
    if (!pop) return;
    var html = '<div class="clt-head">Translate to</div>';
    for (var i = 0; i < LANGS.length; i++) {
      var L = LANGS[i];
      var on = L.code === targetLang ? ' on' : '';
      html += '<button type="button" class="clt-item' + on + '" data-lang="' + L.code + '" role="menuitem">' +
        '<span class="clt-native">' + L.native +
        '<div class="clt-sub">' + L.label + (L.code === 'en' ? ' · Original' : '') + '</div></span>' +
        CHECK +
        '</button>';
    }
    pop.innerHTML = html;
    pop.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('.clt-item') : null;
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      chooseLang(b.getAttribute('data-lang'));
    };
  }

  function paintFab() {
    var btn = document.getElementById(BTN_ID);
    if (!btn) return;
    btn.classList.toggle('clt-on', targetLang !== 'en');
    btn.classList.toggle('clt-busy', busy);
  }

  function syncFabVisibility() {
    var btn = document.getElementById(BTN_ID);
    if (!btn) return;
    var open = isChangelogOpen();
    btn.classList.toggle('clt-show', open);
    if (!open) closePop();
    paintFab();
  }

  function togglePop() {
    if (!isChangelogOpen()) return;
    var pop = document.getElementById(POP_ID);
    if (!pop) return;
    if (pop.classList.contains('open')) closePop();
    else {
      rebuildPop(pop);
      pop.classList.add('open');
    }
  }

  function closePop() {
    var pop = document.getElementById(POP_ID);
    if (pop) pop.classList.remove('open');
  }

  function chooseLang(code) {
    if (!code || busy) return;
    targetLang = code;
    savePref();
    closePop();
    paintFab();
    busy = true;
    paintFab();
    applyTranslation(code).then(function () {
      busy = false;
      paintFab();
    }).catch(function () {
      busy = false;
      paintFab();
    });
  }

  function onListMutated() {
    if (!isChangelogOpen()) return;
    if (targetLang === 'en') {
      rememberOriginals(itemNodes());
      return;
    }
    if (busy) return;
    busy = true;
    paintFab();
    applyTranslation(targetLang).then(function () {
      busy = false;
      paintFab();
    }).catch(function () {
      busy = false;
      paintFab();
    });
  }

  function startListObserver() {
    if (observer) return;
    var list = document.querySelector(LIST_SEL);
    if (!list || !window.MutationObserver) return;
    observer = new MutationObserver(function () {
      clearTimeout(startListObserver._t);
      startListObserver._t = setTimeout(onListMutated, 120);
    });
    observer.observe(list, { childList: true, subtree: true });
  }

  function stopListObserver() {
    if (observer) { observer.disconnect(); observer = null; }
    clearTimeout(startListObserver._t);
  }

  /** Only re-render when changelog is actually open — never on plugin load alone */
  function forceEnglishRenderIfOpen() {
    if (!isChangelogOpen()) return;
    patchLogItems();
    try {
      if (typeof window.uiRenderChangelog === 'function') window.uiRenderChangelog();
    } catch (e) {}
  }

  function onDocClick(e) {
    var pop = document.getElementById(POP_ID);
    var btn = document.getElementById(BTN_ID);
    if (!pop || !pop.classList.contains('open')) return;
    if (pop.contains && pop.contains(e.target)) return;
    if (btn && (e.target === btn || btn.contains(e.target))) return;
    closePop();
  }

  function onKey(e) {
    if (e.key === 'Escape') closePop();
  }

  function onViewChange() {
    syncFabVisibility();
    if (isChangelogOpen()) {
      forceEnglishRenderIfOpen();
      startListObserver();
      setTimeout(function () {
        if (targetLang !== 'en' && isChangelogOpen()) onListMutated();
      }, 80);
    } else {
      closePop();
    }
  }

  function watchView() {
    var view = document.querySelector(ROOT_SEL);
    if (!view || viewObserver || !window.MutationObserver) return;
    viewObserver = new MutationObserver(function () {
      onViewChange();
    });
    viewObserver.observe(view, { attributes: true, attributeFilter: ['class'] });
  }

  return {
    id: 'changelog-translate',
    name: 'Changelog Translate',
    version: '1.0.1',
    description: 'Keeps Update Log text in English and adds a bottom-right translate button. Language choice applies to all entries and is remembered.',
    permissions: ['appearance', 'dom', 'ui', 'storage'],
    activate: function (api) {
      loadPref();
      sheet = api.ui.injectCSS(cssText());
      patchLogItems();
      ensureUi();
      watchView();

      document.addEventListener('click', onDocClick, true);
      document.addEventListener('keydown', onKey, true);

      /* only touch the list if the changelog page is already open */
      if (isChangelogOpen()) {
        onViewChange();
      } else {
        syncFabVisibility();
      }
    },
    deactivate: function () {
      document.removeEventListener('click', onDocClick, true);
      document.removeEventListener('keydown', onKey, true);
      stopListObserver();
      if (viewObserver) { viewObserver.disconnect(); viewObserver = null; }
      unpatchLogItems();
      restoreEnglish();
      closePop();
      var btn = document.getElementById(BTN_ID);
      var pop = document.getElementById(POP_ID);
      if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
      if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
      /* re-render only if changelog is open, so host language comes back */
      if (isChangelogOpen()) {
        try {
          if (typeof window.uiRenderChangelog === 'function') window.uiRenderChangelog();
        } catch (e) {}
      }
      try { if (sheet && sheet.remove) sheet.remove(); } catch (e) {}
    }
  };
})();
return plugin;