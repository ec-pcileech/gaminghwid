/**
 * STARLINE plugin: Detail Announcement Translate
 *
 * Adds a translate button to the bottom-right of each game detail
 * announcement card. Click to translate the body text into the APP's
 * current language via Google Translate (unofficial free endpoint).
 * Click again to restore the original text.
 */
const plugin = (function () {
  var BTN_CLASS = 'gat-btn';
  var DONE_CLASS = 'gat-done';
  var LOAD_CLASS = 'gat-loading';
  var CACHE = Object.create(null);   /* originalText + '|' + lang -> translated */

  /* APP lang code -> Google Translate target code */
  var LANG_MAP = {
    en: 'en',
    zh: 'zh-CN',
    'zh-cn': 'zh-CN',
    'zh-tw': 'zh-TW',
    tw: 'zh-TW',
    ru: 'ru',
    de: 'de',
    ja: 'ja',
    es: 'es',
    tr: 'tr',
    pt: 'pt',
    fr: 'fr',
    ko: 'ko',
    it: 'it',
    pl: 'pl',
    uk: 'uk',
    vi: 'vi',
    th: 'th',
    ar: 'ar',
    id: 'id',
    nl: 'nl',
    sv: 'sv',
    cs: 'cs',
    ro: 'ro',
    hu: 'hu'
  };

  var ICON_TRANSLATE =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M5 8h14M5 8c0 4.5 3 8 7 9"/><path d="M12 4v1"/><path d="M9 20l3-9 3 9"/><path d="M9.5 15h5"/>' +
    '</svg>';

  var ICON_RESTORE =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>' +
    '</svg>';

  var ICON_SPIN =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' +
    '<path d="M12 3a9 9 0 1 1-6.36 2.64" opacity=".45"/><path d="M12 3a9 9 0 0 1 8.5 6"/>' +
    '</svg>';

  function currentLang() {
    try {
      if (typeof uiState !== 'undefined' && uiState && uiState.lang) return String(uiState.lang).toLowerCase();
    } catch (e) {}
    try {
      if (typeof UI_CFG !== 'undefined' && UI_CFG && UI_CFG.lang) return String(UI_CFG.lang).toLowerCase();
    } catch (e) {}
    return 'en';
  }

  function googleLang(code) {
    var c = String(code || 'en').toLowerCase();
    if (LANG_MAP[c]) return LANG_MAP[c];
    /* custom langs like x-xx → try first two letters */
    var m = /^x-([a-z]{2})/.exec(c);
    if (m && LANG_MAP[m[1]]) return LANG_MAP[m[1]];
    if (c.length >= 2 && LANG_MAP[c.slice(0, 2)]) return LANG_MAP[c.slice(0, 2)];
    return 'en';
  }

  function cssText() {
    return [
      /* sit in the bottom-right of each announcement card */
      '.ann-al--detail .animated-list__item{position:relative}',
      '.ann-al--detail .animated-list__item .' + BTN_CLASS + '{',
      '  position:absolute;right:10px;bottom:8px;z-index:5;',
      '  width:28px;height:28px;border-radius:50%;padding:0;border:1px solid var(--border-2,rgba(255,255,255,.14));',
      '  display:grid;place-items:center;cursor:pointer;',
      '  background:rgba(var(--bg-rgb,10,10,12),.55);color:var(--text-2,rgba(255,255,255,.72));',
      '  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);',
      '  box-shadow:0 2px 8px rgba(0,0,0,.18);',
      '  transition:background .18s ease,color .18s ease,border-color .18s ease,transform .18s ease,opacity .18s ease;',
      '  opacity:.72}',
      '.ann-al--detail .animated-list__item:hover .' + BTN_CLASS + '{opacity:1}',
      '.ann-al--detail .animated-list__item .' + BTN_CLASS + ':hover{',
      '  color:var(--text,#fff);border-color:var(--accent,#3b82f6);',
      '  background:color-mix(in srgb,var(--accent,#3b82f6) 18%,rgba(var(--bg-rgb,10,10,12),.7));',
      '  transform:scale(1.08)}',
      '.ann-al--detail .animated-list__item .' + BTN_CLASS + ':active{transform:scale(.94)}',
      '.ann-al--detail .animated-list__item .' + BTN_CLASS + '.' + DONE_CLASS + '{',
      '  color:var(--accent,#3b82f6);border-color:color-mix(in srgb,var(--accent,#3b82f6) 55%,transparent);',
      '  opacity:1}',
      '.ann-al--detail .animated-list__item .' + BTN_CLASS + '.' + LOAD_CLASS + '{',
      '  pointer-events:none;opacity:.85}',
      '.ann-al--detail .animated-list__item .' + BTN_CLASS + '.' + LOAD_CLASS + ' svg{',
      '  animation:gatSpin .7s linear infinite}',
      '@keyframes gatSpin{to{transform:rotate(360deg)}}',
      /* leave a little room so text does not sit under the button */
      '.ann-al--detail .animated-list__description{padding-right:36px;padding-bottom:6px}',
      '@media (prefers-reduced-motion:reduce){',
      '  .ann-al--detail .animated-list__item .' + BTN_CLASS + '.' + LOAD_CLASS + ' svg{animation:none}}'
    ].join('\n');
  }

  function parseGoogleResult(json) {
    /* Response shape: [[["translated","original",null,null,10]],null,"en",...] */
    if (!json || !json[0]) return '';
    var out = '';
    for (var i = 0; i < json[0].length; i++) {
      if (json[0][i] && typeof json[0][i][0] === 'string') out += json[0][i][0];
    }
    return out;
  }

  function translateText(text, tl) {
    var key = text + '\u0001' + tl;
    if (CACHE[key]) return Promise.resolve(CACHE[key]);

    var url = 'https://translate.googleapis.com/translate_a/single'
      + '?client=gtx&sl=auto&tl=' + encodeURIComponent(tl)
      + '&dt=t&q=' + encodeURIComponent(text);

    return fetch(url, { method: 'GET', credentials: 'omit', cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var t = parseGoogleResult(data);
        if (!t) throw new Error('empty');
        CACHE[key] = t;
        return t;
      });
  }

  function findDescription(item) {
    return item.querySelector('.animated-list__description')
        || item.querySelector('[class*="description"]');
  }

  function setBtn(btn, state) {
    btn.classList.remove(DONE_CLASS, LOAD_CLASS);
    if (state === 'loading') {
      btn.classList.add(LOAD_CLASS);
      btn.innerHTML = ICON_SPIN;
      btn.title = 'Translating…';
      btn.setAttribute('aria-label', 'Translating');
    } else if (state === 'done') {
      btn.classList.add(DONE_CLASS);
      btn.innerHTML = ICON_RESTORE;
      btn.title = 'Show original';
      btn.setAttribute('aria-label', 'Show original');
    } else {
      btn.innerHTML = ICON_TRANSLATE;
      btn.title = 'Translate';
      btn.setAttribute('aria-label', 'Translate');
    }
  }

  function onTranslateClick(e) {
    e.preventDefault();
    e.stopPropagation();   /* do not dismiss the announcement card */

    var btn = e.currentTarget;
    var item = btn._gatItem;
    if (!item || btn.classList.contains(LOAD_CLASS)) return;

    var desc = findDescription(item);
    if (!desc) return;

    /* already showing translation → restore original */
    if (btn.classList.contains(DONE_CLASS) && btn._gatOriginal != null) {
      desc.textContent = btn._gatOriginal;
      btn._gatOriginal = null;
      setBtn(btn, 'idle');
      return;
    }

    var original = desc.textContent || '';
    if (!original.trim()) return;

    var tl = googleLang(currentLang());
    setBtn(btn, 'loading');

    translateText(original, tl).then(function (translated) {
      /* item may have been dismissed while fetching */
      if (!btn.isConnected || !desc.isConnected) return;
      btn._gatOriginal = original;
      desc.textContent = translated;
      setBtn(btn, 'done');
    }).catch(function () {
      if (!btn.isConnected) return;
      setBtn(btn, 'idle');
      btn.title = 'Translation failed — try again';
    });
  }

  function injectButton(item) {
    if (!item || item.querySelector('.' + BTN_CLASS)) return;
    /* only detail-page announcement list */
    var host = item.closest('#detailAnn, .ann-al--detail');
    if (!host) return;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = BTN_CLASS;
    btn._gatItem = item;
    setBtn(btn, 'idle');
    btn.addEventListener('click', onTranslateClick);
    item.appendChild(btn);
  }

  function scan(root) {
    var scope = root || document;
    var items = scope.querySelectorAll
      ? scope.querySelectorAll('#detailAnn .animated-list__item, .ann-al--detail .animated-list__item')
      : [];
    for (var i = 0; i < items.length; i++) injectButton(items[i]);
  }

  var observer = null;
  var debounce = null;

  function scheduleScan() {
    if (debounce) return;
    debounce = setTimeout(function () {
      debounce = null;
      scan();
    }, 80);
  }

  function startObserver() {
    if (observer || !window.MutationObserver) return;
    var box = document.getElementById('detailAnn') || document.body;
    observer = new MutationObserver(scheduleScan);
    observer.observe(box, { childList: true, subtree: true });
  }

  function stopObserver() {
    if (observer) { observer.disconnect(); observer = null; }
    if (debounce) { clearTimeout(debounce); debounce = null; }
  }

  return {
    id: 'detail-ann-translate',
    name: 'Detail Announcement Translate',
    version: '1.0.0',
    description: 'Adds a translate button on the bottom-right of each game detail announcement. Translates the body into the APP language via Google Translate; click again to restore the original.',
    permissions: ['appearance', 'dom', 'ui'],
    activate: function (api) {
      var sheet = api.ui.injectCSS(cssText());

      scan();
      startObserver();

      /* re-scan when language changes (labels / target language) */
      var onLang = function () { scheduleScan(); };
      try {
        if (typeof window.onUiLangChanged === 'function') {
          var prev = window.onUiLangChanged;
          window.onUiLangChanged = function () {
            var r;
            try { r = prev.apply(this, arguments); } catch (e) {}
            onLang();
            return r;
          };
        }
      } catch (e) {}

      /* detail page open / game switch often rebuilds #detailAnn */
      document.addEventListener('click', function (e) {
        var t = e.target && e.target.closest;
        if (!t) return;
        if (e.target.closest('.card, #detailAnnBtn, .detail-ann-pill')) {
          setTimeout(scheduleScan, 200);
          setTimeout(scheduleScan, 600);
        }
      }, true);

      api.on && api.on('deactivate', function () {
        try { sheet && sheet.remove && sheet.remove(); } catch (e) {}
      });
    },
    deactivate: function () {
      stopObserver();
      Array.prototype.forEach.call(document.querySelectorAll('.' + BTN_CLASS), function (b) {
        if (b.parentNode) b.parentNode.removeChild(b);
      });
    }
  };
})();
return plugin;