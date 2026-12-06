/**
 * STARLINE plugin: Detail Review Translate
 *
 * Adds a translate button to the bottom-right of each player review card
 * on the game detail page ("What players say"). Click to translate the
 * review body into the APP's current language via Google Translate;
 * click again to restore the original text.
 */
const plugin = (function () {
  var BTN_CLASS = 'grt-btn';
  var DONE_CLASS = 'grt-done';
  var LOAD_CLASS = 'grt-loading';
  var CACHE = Object.create(null);

  var LANG_MAP = {
    en: 'en',
    zh: 'zh-CN',
    'zh-cn': 'zh-CN',
    'zh-tw': 'zh-TW',
    ru: 'zh-TW',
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
    var m = /^x-([a-z]{2})/.exec(c);
    if (m && LANG_MAP[m[1]]) return LANG_MAP[m[1]];
    if (c.length >= 2 && LANG_MAP[c.slice(0, 2)]) return LANG_MAP[c.slice(0, 2)];
    return 'en';
  }

  function cssText() {
    return [
      '#revList .rev-card{position:relative}',
      '#revList .rev-card .' + BTN_CLASS + '{',
      '  position:absolute;right:10px;bottom:10px;z-index:5;',
      '  width:28px;height:28px;border-radius:50%;padding:0;',
      '  border:1px solid var(--border-2,rgba(255,255,255,.14));',
      '  display:grid;place-items:center;cursor:pointer;',
      '  background:rgba(var(--bg-rgb,10,10,12),.55);',
      '  color:var(--text-2,rgba(255,255,255,.72));',
      '  backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);',
      '  box-shadow:0 2px 8px rgba(0,0,0,.18);',
      '  transition:background .18s ease,color .18s ease,border-color .18s ease,transform .18s ease,opacity .18s ease;',
      '  opacity:.7}',
      '#revList .rev-card:hover .' + BTN_CLASS + '{opacity:1}',
      '#revList .rev-card .' + BTN_CLASS + ':hover{',
      '  color:var(--text,#fff);border-color:var(--accent,#3b82f6);',
      '  background:color-mix(in srgb,var(--accent,#3b82f6) 18%,rgba(var(--bg-rgb,10,10,12),.7));',
      '  transform:scale(1.08)}',
      '#revList .rev-card .' + BTN_CLASS + ':active{transform:scale(.94)}',
      '#revList .rev-card .' + BTN_CLASS + '.' + DONE_CLASS + '{',
      '  color:var(--accent,#3b82f6);',
      '  border-color:color-mix(in srgb,var(--accent,#3b82f6) 55%,transparent);',
      '  opacity:1}',
      '#revList .rev-card .' + BTN_CLASS + '.' + LOAD_CLASS + '{pointer-events:none;opacity:.85}',
      '#revList .rev-card .' + BTN_CLASS + '.' + LOAD_CLASS + ' svg{animation:grtSpin .7s linear infinite}',
      '@keyframes grtSpin{to{transform:rotate(360deg)}}',
      /* keep review text clear of the button */
      '#revList .rev-card .rev-text{padding-right:36px;padding-bottom:4px}',
      '@media (prefers-reduced-motion:reduce){',
      '  #revList .rev-card .' + BTN_CLASS + '.' + LOAD_CLASS + ' svg{animation:none}}'
    ].join('\n');
  }

  function parseGoogleResult(json) {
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

  /** Strip decorative quotes the host wraps around review content. */
  function unwrapQuotes(s) {
    s = String(s || '').trim();
    var pairs = [
      ['\u201C', '\u201D'], ['\u2018', '\u2019'],
      ['"', '"'], ["'", "'"],
      ['\u300C', '\u300D'], ['\u300E', '\u300F']
    ];
    for (var i = 0; i < pairs.length; i++) {
      var a = pairs[i][0], b = pairs[i][1];
      if (s.charAt(0) === a && s.charAt(s.length - 1) === b) {
        return s.slice(1, -1).trim();
      }
    }
    return s;
  }

  function wrapQuotes(s) {
    return '\u201C' + s + '\u201D';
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
    e.stopPropagation();

    var btn = e.currentTarget;
    var card = btn._grtCard;
    if (!card || btn.classList.contains(LOAD_CLASS)) return;

    var textEl = card.querySelector('.rev-text');
    if (!textEl) return;

    /* restore original */
    if (btn.classList.contains(DONE_CLASS) && btn._grtOriginal != null) {
      textEl.textContent = btn._grtOriginal;
      btn._grtOriginal = null;
      setBtn(btn, 'idle');
      return;
    }

    var displayed = textEl.textContent || '';
    var plain = unwrapQuotes(displayed);
    if (!plain) return;

    var tl = googleLang(currentLang());
    setBtn(btn, 'loading');

    translateText(plain, tl).then(function (translated) {
      if (!btn.isConnected || !textEl.isConnected) return;
      btn._grtOriginal = displayed;
      textEl.textContent = wrapQuotes(translated);
      setBtn(btn, 'done');
    }).catch(function () {
      if (!btn.isConnected) return;
      setBtn(btn, 'idle');
      btn.title = 'Translation failed — try again';
    });
  }

  function injectButton(card) {
    if (!card || card.querySelector('.' + BTN_CLASS)) return;
    if (!card.closest('#revList')) return;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = BTN_CLASS;
    btn._grtCard = card;
    setBtn(btn, 'idle');
    btn.addEventListener('click', onTranslateClick);
    card.appendChild(btn);
  }

  function scan(root) {
    var scope = root || document;
    var cards = scope.querySelectorAll
      ? scope.querySelectorAll('#revList .rev-card')
      : [];
    for (var i = 0; i < cards.length; i++) injectButton(cards[i]);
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
    var box = document.getElementById('revList') || document.getElementById('reviewsSection') || document.body;
    observer = new MutationObserver(scheduleScan);
    observer.observe(box, { childList: true, subtree: true });
  }

  function stopObserver() {
    if (observer) { observer.disconnect(); observer = null; }
    if (debounce) { clearTimeout(debounce); debounce = null; }
  }

  return {
    id: 'detail-review-translate',
    name: 'Detail Review Translate',
    version: '1.0.0',
    description: 'Adds a translate button on the bottom-right of each player review on the game detail page. Translates into the APP language via Google Translate; click again to show the original.',
    permissions: ['appearance', 'dom', 'ui'],
    activate: function (api) {
      var sheet = api.ui.injectCSS(cssText());

      scan();
      startObserver();

      /* reviews panel is lazy-loaded when the pill is clicked */
      document.addEventListener('click', function (e) {
        if (!e.target || !e.target.closest) return;
        if (e.target.closest('#detailReviewsBtn, .detail-reviews-pill, #revMoreWrap')) {
          setTimeout(scheduleScan, 250);
          setTimeout(scheduleScan, 800);
        }
      }, true);

      try {
        if (typeof window.onUiLangChanged === 'function') {
          var prev = window.onUiLangChanged;
          window.onUiLangChanged = function () {
            var r;
            try { r = prev.apply(this, arguments); } catch (e) {}
            scheduleScan();
            return r;
          };
        }
      } catch (e) {}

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