/**
 * STARLINE plugin: Find in Page (Ctrl+F)
 *
 * In-page text search bar matching the APP theme (glass surface, accent,
 * Fluent-style controls). Highlights all matches, cycles with Enter /
 * F3 / arrows, Esc to close.
 */
const plugin = (function () {
  var ROOT_ID = 'sfp-root';
  var STYLE_ID = 'sfp-style';
  var HL_CLASS = 'sfp-hl';
  var CUR_CLASS = 'sfp-hl-cur';

  var state = {
    open: false,
    query: '',
    matches: [],   /* [{node, start, end, span}] */
    index: -1,
    caseSensitive: false,
    wholeWord: false
  };

  var els = {};    /* root, input, count, prev, next, close, optCase, optWord */
  var sheet = null;

  /* ──────────── i18n (follows APP language) ──────────── */
  var I18N = {
    en: { placeholder: 'Find in page', of: '{a} of {b}', none: 'No results', case: 'Match case', word: 'Whole word', prev: 'Previous', next: 'Next', close: 'Close' },
    zh: { placeholder: '在页面中查找', of: '{a} / {b}', none: '无结果', case: '区分大小写', word: '全字匹配', prev: '上一个', next: '下一个', close: '关闭' },
    ru: { placeholder: 'Найти на странице', of: '{a} из {b}', none: 'Нет результатов', case: 'Регистр', word: 'Слово целиком', prev: 'Назад', next: 'Далее', close: 'Закрыть' },
    de: { placeholder: 'Auf Seite suchen', of: '{a} von {b}', none: 'Keine Treffer', case: 'Groß/Klein', word: 'Ganzes Wort', prev: 'Zurück', next: 'Weiter', close: 'Schließen' },
    ja: { placeholder: 'ページ内を検索', of: '{a} / {b}', none: '一致なし', case: '大文字小文字', word: '単語単位', prev: '前へ', next: '次へ', close: '閉じる' },
    es: { placeholder: 'Buscar en la página', of: '{a} de {b}', none: 'Sin resultados', case: 'Mayúsculas', word: 'Palabra completa', prev: 'Anterior', next: 'Siguiente', close: 'Cerrar' },
    tr: { placeholder: 'Sayfada bul', of: '{a} / {b}', none: 'Sonuç yok', case: 'Büyük/küçük', word: 'Tam sözcük', prev: 'Önceki', next: 'Sonraki', close: 'Kapat' },
    pt: { placeholder: 'Localizar na página', of: '{a} de {b}', none: 'Sem resultados', case: 'Maiúsculas', word: 'Palavra inteira', prev: 'Anterior', next: 'Seguinte', close: 'Fechar' }
  };

  function t(key) {
    var lang = 'en';
    try {
      if (typeof uiState !== 'undefined' && uiState && uiState.lang) lang = String(uiState.lang).toLowerCase();
      else if (typeof UI_CFG !== 'undefined' && UI_CFG && UI_CFG.lang) lang = String(UI_CFG.lang).toLowerCase();
    } catch (e) {}
    var base = lang.slice(0, 2);
    var table = I18N[lang] || I18N[base] || I18N.en;
    return table[key] || I18N.en[key] || key;
  }

  /* ──────────── CSS (theme tokens only) ──────────── */
  function cssText() {
    return [
      '#' + ROOT_ID + '{',
      '  position:fixed;top:16px;right:16px;z-index:2147483000;',
      '  display:flex;align-items:center;gap:6px;',
      '  min-width:320px;max-width:min(460px,calc(100vw - 32px));',
      '  padding:8px 10px 8px 12px;',
      '  border-radius:var(--radius-lg,16px);',
      '  background:var(--surface-2,rgba(26,26,30,.88));',
      '  border:1px solid var(--border-2,rgba(255,255,255,.12));',
      '  box-shadow:0 12px 40px rgba(0,0,0,.35),0 0 0 1px rgba(255,255,255,.04) inset;',
      '  backdrop-filter:blur(22px) saturate(1.25);-webkit-backdrop-filter:blur(22px) saturate(1.25);',
      '  color:var(--text,#fff);font:500 13px var(--font,system-ui,sans-serif);',
      '  transform:translateY(-12px);opacity:0;pointer-events:none;',
      '  transition:transform .22s cubic-bezier(.2,.75,.25,1),opacity .18s ease}',
      '#' + ROOT_ID + '.sfp-open{transform:translateY(0);opacity:1;pointer-events:auto}',
      '#' + ROOT_ID + ' .sfp-ico{flex:none;width:16px;height:16px;color:var(--text-3,rgba(255,255,255,.45));display:grid;place-items:center}',
      '#' + ROOT_ID + ' .sfp-ico svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
      '#' + ROOT_ID + ' .sfp-input{',
      '  flex:1;min-width:0;height:30px;padding:0 4px;border:0;outline:none;',
      '  background:transparent;color:var(--text,#fff);font:inherit}',
      '#' + ROOT_ID + ' .sfp-input::placeholder{color:var(--text-3,rgba(255,255,255,.4))}',
      '#' + ROOT_ID + ' .sfp-count{',
      '  flex:none;min-width:52px;text-align:center;font-size:11.5px;font-weight:600;',
      '  color:var(--text-3,rgba(255,255,255,.45));user-select:none;white-space:nowrap}',
      '#' + ROOT_ID + ' .sfp-count.sfp-none{color:var(--err,#f87171)}',
      '#' + ROOT_ID + ' .sfp-btn{',
      '  flex:none;width:28px;height:28px;border-radius:var(--radius-sm,8px);',
      '  border:1px solid transparent;background:transparent;color:var(--text-2,rgba(255,255,255,.7));',
      '  display:grid;place-items:center;cursor:pointer;padding:0;',
      '  transition:background .15s ease,color .15s ease,border-color .15s ease,transform .12s ease}',
      '#' + ROOT_ID + ' .sfp-btn svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
      '#' + ROOT_ID + ' .sfp-btn:hover{background:var(--accent-soft,rgba(59,130,246,.14));color:var(--text,#fff);border-color:var(--border,rgba(255,255,255,.1))}',
      '#' + ROOT_ID + ' .sfp-btn:active{transform:scale(.92)}',
      '#' + ROOT_ID + ' .sfp-btn:disabled{opacity:.35;pointer-events:none}',
      '#' + ROOT_ID + ' .sfp-btn.sfp-on{',
      '  background:var(--accent-soft,rgba(59,130,246,.18));color:var(--accent,#3b82f6);',
      '  border-color:color-mix(in srgb,var(--accent,#3b82f6) 40%,transparent)}',
      '#' + ROOT_ID + ' .sfp-sep{width:1px;height:18px;background:var(--border,rgba(255,255,255,.12));flex:none;margin:0 2px}',
      /* page highlights */
      '.' + HL_CLASS + '{',
      '  background:color-mix(in srgb,var(--accent,#3b82f6) 35%,#fbbf24 40%) !important;',
      '  color:inherit !important;border-radius:2px;',
      '  box-shadow:0 0 0 1px color-mix(in srgb,var(--accent,#3b82f6) 30%,transparent)}',
      '.' + HL_CLASS + '.' + CUR_CLASS + '{',
      '  background:color-mix(in srgb,var(--accent,#3b82f6) 55%,#f59e0b 50%) !important;',
      '  box-shadow:0 0 0 2px var(--accent,#3b82f6),0 0 12px color-mix(in srgb,var(--accent,#3b82f6) 45%,transparent)}',
      '@media (prefers-reduced-motion:reduce){#' + ROOT_ID + '{transition:none}}'
    ].join('\n');
  }

  /* ──────────── DOM ──────────── */
  function ensureUi() {
    if (document.getElementById(ROOT_ID)) return;

    var root = document.createElement('div');
    root.id = ROOT_ID;
    root.setAttribute('role', 'search');
    root.innerHTML =
      '<span class="sfp-ico" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      '</span>' +
      '<input class="sfp-input" type="text" autocomplete="off" spellcheck="false" />' +
      '<span class="sfp-count" aria-live="polite"></span>' +
      '<span class="sfp-sep" aria-hidden="true"></span>' +
      '<button type="button" class="sfp-btn" data-act="case" title="">Aa</button>' +
      '<button type="button" class="sfp-btn" data-act="word" title="">W</button>' +
      '<span class="sfp-sep" aria-hidden="true"></span>' +
      '<button type="button" class="sfp-btn" data-act="prev" title="">' +
        '<svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg>' +
      '</button>' +
      '<button type="button" class="sfp-btn" data-act="next" title="">' +
        '<svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg>' +
      '</button>' +
      '<button type="button" class="sfp-btn" data-act="close" title="">' +
        '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
      '</button>';

    document.body.appendChild(root);

    els.root = root;
    els.input = root.querySelector('.sfp-input');
    els.count = root.querySelector('.sfp-count');
    els.btnCase = root.querySelector('[data-act="case"]');
    els.btnWord = root.querySelector('[data-act="word"]');
    els.btnPrev = root.querySelector('[data-act="prev"]');
    els.btnNext = root.querySelector('[data-act="next"]');
    els.btnClose = root.querySelector('[data-act="close"]');

    applyI18n();

    els.input.addEventListener('input', function () {
      state.query = els.input.value;
      runSearch(true);
    });
    els.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) goPrev();
        else goNext();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    });

    els.btnCase.addEventListener('click', function () {
      state.caseSensitive = !state.caseSensitive;
      els.btnCase.classList.toggle('sfp-on', state.caseSensitive);
      runSearch(true);
    });
    els.btnWord.addEventListener('click', function () {
      state.wholeWord = !state.wholeWord;
      els.btnWord.classList.toggle('sfp-on', state.wholeWord);
      runSearch(true);
    });
    els.btnPrev.addEventListener('click', goPrev);
    els.btnNext.addEventListener('click', goNext);
    els.btnClose.addEventListener('click', close);
  }

  function applyI18n() {
    if (!els.input) return;
    els.input.placeholder = t('placeholder');
    els.btnCase.title = t('case');
    els.btnWord.title = t('word');
    els.btnPrev.title = t('prev') + ' (Shift+Enter)';
    els.btnNext.title = t('next') + ' (Enter)';
    els.btnClose.title = t('close') + ' (Esc)';
    updateCount();
  }

  function updateCount() {
    if (!els.count) return;
    var n = state.matches.length;
    if (!state.query) {
      els.count.textContent = '';
      els.count.classList.remove('sfp-none');
    } else if (!n) {
      els.count.textContent = t('none');
      els.count.classList.add('sfp-none');
    } else {
      els.count.textContent = t('of')
        .replace('{a}', String(state.index + 1))
        .replace('{b}', String(n));
      els.count.classList.remove('sfp-none');
    }
    var dis = !n;
    if (els.btnPrev) els.btnPrev.disabled = dis;
    if (els.btnNext) els.btnNext.disabled = dis;
  }

  /* ──────────── highlight engine ──────────── */
  var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|INPUT|SELECT|OPTION)$/i;

  function clearHighlights() {
    var list = document.querySelectorAll('.' + HL_CLASS);
    for (var i = list.length - 1; i >= 0; i--) {
      var span = list[i];
      var parent = span.parentNode;
      if (!parent) continue;
      while (span.firstChild) parent.insertBefore(span.firstChild, span);
      parent.removeChild(span);
      parent.normalize && parent.normalize();
    }
    state.matches = [];
    state.index = -1;
  }

  function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function buildRegex(q) {
    var body = escapeRe(q);
    if (state.wholeWord) body = '\\b' + body + '\\b';
    var flags = state.caseSensitive ? 'g' : 'gi';
    try { return new RegExp(body, flags); }
    catch (e) { return null; }
  }

  function collectTextNodes(root) {
    var out = [];
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = node.parentNode;
        if (!p || SKIP.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
        if (p.closest && (p.closest('#' + ROOT_ID) || p.closest('.' + HL_CLASS))) {
          return NodeFilter.FILTER_REJECT;
        }
        /* skip invisible */
        try {
          var st = window.getComputedStyle(p);
          if (st && (st.display === 'none' || st.visibility === 'hidden')) {
            return NodeFilter.FILTER_REJECT;
          }
        } catch (e) {}
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = walker.nextNode())) out.push(n);
    return out;
  }

  function runSearch(resetIndex) {
    clearHighlights();
    var q = (state.query || '').trim();
    if (!q) {
      updateCount();
      return;
    }

    var re = buildRegex(q);
    if (!re) {
      updateCount();
      return;
    }

    var nodes = collectTextNodes(document.body);
    var matches = [];

    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var text = node.nodeValue;
      re.lastIndex = 0;
      var m;
      var pieces = []; /* {start,end} in this node */
      while ((m = re.exec(text))) {
        if (m[0].length === 0) {
          re.lastIndex++;
          continue;
        }
        pieces.push({ start: m.index, end: m.index + m[0].length });
        if (pieces.length > 200) break; /* safety per node */
      }
      if (!pieces.length) continue;

      /* wrap from end so indices stay valid */
      for (var j = pieces.length - 1; j >= 0; j--) {
        var p = pieces[j];
        try {
          var range = document.createRange();
          range.setStart(node, p.start);
          range.setEnd(node, p.end);
          var span = document.createElement('mark');
          span.className = HL_CLASS;
          range.surroundContents(span);
          matches.unshift({ span: span });
        } catch (err) {
          /* partial element boundaries — skip */
        }
      }
    }

    state.matches = matches;
    if (!matches.length) {
      state.index = -1;
    } else if (resetIndex || state.index < 0 || state.index >= matches.length) {
      state.index = 0;
    }
    paintCurrent(true);
    updateCount();
  }

  function paintCurrent(scroll) {
    for (var i = 0; i < state.matches.length; i++) {
      var s = state.matches[i].span;
      if (!s) continue;
      if (i === state.index) s.classList.add(CUR_CLASS);
      else s.classList.remove(CUR_CLASS);
    }
    if (scroll && state.index >= 0 && state.matches[state.index]) {
      var el = state.matches[state.index].span;
      try {
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
      } catch (e) {
        try { el.scrollIntoView(true); } catch (e2) {}
      }
    }
  }

  function goNext() {
    if (!state.matches.length) return;
    state.index = (state.index + 1) % state.matches.length;
    paintCurrent(true);
    updateCount();
  }

  function goPrev() {
    if (!state.matches.length) return;
    state.index = (state.index - 1 + state.matches.length) % state.matches.length;
    paintCurrent(true);
    updateCount();
  }

  /* ──────────── open / close ──────────── */
  function open(prefill) {
    ensureUi();
    applyI18n();
    state.open = true;
    els.root.classList.add('sfp-open');
    if (typeof prefill === 'string' && prefill) {
      els.input.value = prefill;
      state.query = prefill;
      runSearch(true);
    }
    setTimeout(function () {
      els.input.focus();
      els.input.select();
    }, 30);
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    if (els.root) els.root.classList.remove('sfp-open');
    clearHighlights();
    state.query = '';
    if (els.input) els.input.value = '';
    updateCount();
  }

  function toggle() {
    if (state.open) close();
    else open();
  }

  /* ──────────── keyboard ──────────── */
  function onKeyDown(e) {
    var isF = (e.key === 'f' || e.key === 'F' || e.keyCode === 70);
    var isF3 = (e.key === 'F3' || e.keyCode === 114);
    var mod = e.ctrlKey || e.metaKey;

    /* Ctrl+F / Cmd+F */
    if (mod && !e.altKey && isF) {
      e.preventDefault();
      e.stopPropagation();
      if (state.open) {
        els.input && els.input.focus();
        els.input && els.input.select();
      } else {
        /* use current selection as initial query */
        var sel = '';
        try { sel = String(window.getSelection() || ''); } catch (err) {}
        open(sel.trim());
      }
      return;
    }

    if (!state.open) {
      /* F3 still works like browser when closed → open then next */
      if (isF3) {
        e.preventDefault();
        open();
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }

    if (isF3) {
      e.preventDefault();
      if (e.shiftKey) goPrev();
      else goNext();
    }
  }

  /* ──────────── plugin lifecycle ──────────── */
  return {
    id: 'find-in-page',
    name: 'Find in Page',
    version: '1.0.0',
    description: 'Theme-matched Ctrl+F search bar. Highlights matches on the page, supports case / whole-word options, Enter / F3 to cycle.',
    permissions: ['appearance', 'dom', 'ui'],
    activate: function (api) {
      sheet = api.ui.injectCSS(cssText());
      document.addEventListener('keydown', onKeyDown, true);

      /* refresh labels when APP language changes */
      try {
        if (typeof window.onUiLangChanged === 'function') {
          var prev = window.onUiLangChanged;
          window.onUiLangChanged = function () {
            var r;
            try { r = prev.apply(this, arguments); } catch (e) {}
            applyI18n();
            return r;
          };
        }
      } catch (e) {}
    },
    deactivate: function () {
      document.removeEventListener('keydown', onKeyDown, true);
      close();
      clearHighlights();
      var root = document.getElementById(ROOT_ID);
      if (root && root.parentNode) root.parentNode.removeChild(root);
      els = {};
      try { if (sheet && sheet.remove) sheet.remove(); } catch (e) {}
    }
  };
})();
return plugin;