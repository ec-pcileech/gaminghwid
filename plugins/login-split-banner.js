/**
 * STARLINE plugin: Login Split Banner
 *
 * Restyles the login page as a split card (sign-in form on the left, rotating
 * featured-game banner on the right), modelled on the "Untitled UI" reference.
 *
 * How it works
 *  - Plugins only run inside the dashboard, never on the login page. So this
 *    plugin (dashboard side) snapshots the featured games from games.txt
 *    (title, icon, cover, Description, feat, genres) into localStorage and
 *    stores a small login-page script next to it.
 *  - The login page runs that script through a one-line hook (see the ui.txt
 *    patch: key "starline.loginjs.v1"), which restructures the card and builds
 *    the banner. If the plugin is disabled or removed, the keys are deleted and
 *    the stock login page comes back.
 *  - Banner = games with `featured = true` (same list as the store hero banner;
 *    falls back to all games when none is marked). Headline = game title,
 *    paragraph = the game's Description from games.txt.
 */
const plugin = (function () {
  var PLUGIN_ID = 'login-split-banner';
  var LOGINJS_KEY = 'starline.loginjs.v1';   // { [pluginId]: "<js source>" } executed by the login page
  var DATA_KEY = 'starline.logincard.v1';    // { t, games:[...] } snapshot written by this plugin
  var MAX_SLIDES = 8;                        // max games shown in the banner
  var ROTATE_MS = 6500;                      // time per slide

  /* ═════════════ DASHBOARD SIDE (runs in the plugin host) ═════════════ */

  function isVideo(u) { return /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(String(u || '')); }
  function str(v, max) { return String(v == null ? '' : v).slice(0, max || 400); }
  function strList(a, n) {
    return (Array.isArray(a) ? a : []).map(function (x) { return str(x, 80); }).filter(Boolean).slice(0, n);
  }

  /* Reads the dashboard's GAMES / HERO_ORDER globals and builds the banner data */
  function buildSnapshot() {
    var games = window.GAMES;
    if (!games || typeof games !== 'object') return null;
    var order = (window.HERO_ORDER && window.HERO_ORDER.length) ? window.HERO_ORDER
              : (window.ORDER && window.ORDER.length) ? window.ORDER : Object.keys(games);
    var out = [];
    order.forEach(function (code) {
      var g = games[code];
      if (!g || out.length >= MAX_SLIDES) return;
      var covers = (g.covers || []).filter(function (u) { return u && !isVideo(u); });
      var poster = g.poster || covers[0] || g.img || '';
      if (!poster && !g.img) return;
      out.push({
        code: str(code, 60),
        title: str(g.title || g.short || code, 120),
        icon: str(g.img, 600),
        poster: str(poster, 600),
        desc: str(g.desc, 600),               // games.txt Description / desc
        dev: str(g.pub || g.dev, 80),
        feat: strList(g.feat, 3),
        gen: strList(g.gen, 2)
      });
    });
    return out;
  }

  function saveSnapshot(api) {
    try {
      var list = buildSnapshot();
      if (!list || !list.length) return false;
      var next = JSON.stringify({ games: list });
      var prev = localStorage.getItem(DATA_KEY);
      if (prev) { try { prev = JSON.stringify({ games: JSON.parse(prev).games }); } catch (e) { prev = ''; } }
      if (prev !== next) localStorage.setItem(DATA_KEY, JSON.stringify({ t: Date.now(), games: list }));
      return true;
    } catch (e) { api.warn && api.warn('snapshot failed', e); return false; }
  }

  function installLoginScript() {
    var all = {};
    try { all = JSON.parse(localStorage.getItem(LOGINJS_KEY) || '{}') || {}; } catch (e) { all = {}; }
    var cfg = { id: PLUGIN_ID, dataKey: DATA_KEY, max: MAX_SLIDES, rotateMs: ROTATE_MS };
    // The hook calls new Function('LOGIN_DATA', source), so LOGIN_DATA is in scope
    all[PLUGIN_ID] = '(' + loginMain.toString() + ')(LOGIN_DATA,' + JSON.stringify(cfg) + ');';
    localStorage.setItem(LOGINJS_KEY, JSON.stringify(all));
  }

  function uninstallLoginScript() {
    try {
      var all = JSON.parse(localStorage.getItem(LOGINJS_KEY) || '{}') || {};
      delete all[PLUGIN_ID];
      if (Object.keys(all).length) localStorage.setItem(LOGINJS_KEY, JSON.stringify(all));
      else localStorage.removeItem(LOGINJS_KEY);
      localStorage.removeItem(DATA_KEY);
    } catch (e) {}
  }

  /* ═════════════ LOGIN PAGE SIDE (serialised with toString, so it must be self-contained) ═════════════ */

  function loginMain(LOGIN_DATA, CFG) {
    'use strict';
    var doc = document, ROOT = doc.documentElement;
    var card = doc.querySelector('.right');
    if (!card || !doc.body || doc.getElementById('slSplitCss')) return;

    /* ---------- strings ---------- */
    var I18N = {
      en: { featured: 'Featured', or: 'or', prev: 'Previous', next: 'Next' },
      zh: { featured: '精选', or: '或', prev: '上一个', next: '下一个' },
      ru: { featured: 'Рекомендуем', or: 'или', prev: 'Назад', next: 'Далее' },
      de: { featured: 'Empfohlen', or: 'oder', prev: 'Zurück', next: 'Weiter' },
      ja: { featured: '注目', or: 'または', prev: '前へ', next: '次へ' },
      es: { featured: 'Destacado', or: 'o', prev: 'Anterior', next: 'Siguiente' },
      tr: { featured: 'Öne çıkan', or: 'veya', prev: 'Önceki', next: 'Sonraki' },
      pt: { featured: 'Destaque', or: 'ou', prev: 'Anterior', next: 'Próximo' }
    };
    function T() {
      var l = String(ROOT.getAttribute('lang') || 'en').toLowerCase();
      return I18N[l] || I18N[l.slice(0, 2)] || I18N.en;
    }

    /* ---------- data ---------- */
    function isVideo(u) { return /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(String(u || '')); }
    function safeUrl(u) {
      u = String(u || '');
      return (/^https?:\/\//i.test(u) || /^data:image\//i.test(u)) ? u : '';
    }
    function fromLoginData() {            // fallback when the dashboard has not written a snapshot yet
      var d = LOGIN_DATA || {}, order = d.order || [], g = d.games || {};
      var list = order.filter(function (c) { return g[c] && g[c].featured; });
      if (!list.length) list = order;
      return list.map(function (c) {
        var e = g[c], covers = (e.covers || []).filter(function (u) { return u && !isVideo(u); });
        return { code: c, title: e.title || e.short || c, icon: e.img || '', poster: covers[0] || e.img || '', desc: '', dev: '', feat: [], gen: [] };
      });
    }
    var snap = null;
    try { snap = JSON.parse(localStorage.getItem(CFG.dataKey) || 'null'); } catch (e) {}
    var slides = (snap && snap.games && snap.games.length) ? snap.games : fromLoginData();
    slides = slides.filter(function (g) { return g && (safeUrl(g.poster) || safeUrl(g.icon)); }).slice(0, CFG.max);
    if (!slides.length) slides = [{ title: 'STARLINE', icon: '', poster: '', desc: '', dev: '', feat: [], gen: [] }];

    /* ---------- helpers ---------- */
    function el(tag, cls, text) {
      var e = doc.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    }
    function svg(markup) { var s = el('span', 'sl-ico'); s.innerHTML = markup; return s; }
    var ICO = {
      prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>',
      next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
      check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" stroke-width="1.6"/><path d="m8 12.4 2.7 2.7L16 9.6"/></svg>',
      link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8h13l-3-3"/><path d="M17 16H4l3 3"/></svg>'
    };

    /* ---------- CSS ---------- */
    var css = [
      /* card */
      'body.sl-split .right{width:1000px;height:600px;min-height:0;padding:0;flex-direction:row;align-items:stretch;overflow:hidden;border-radius:28px}',
      'body.sl-split .right>.lg-deco,body.sl-split .right>.lg-logo,body.sl-split .right>.lg-title{display:none}',
      /* left panel */
      '.sl-left{flex:0 0 440px;min-width:0;display:flex;flex-direction:column;padding:24px 44px 28px;position:relative}',
      '.sl-top{display:flex;align-items:center;justify-content:space-between;min-height:34px}',
      '.sl-brand{display:flex;align-items:center;gap:9px;font-size:17px;font-weight:700;letter-spacing:-.2px;color:var(--lg-fg)}',
      '.sl-brand svg{width:26px;height:26px;fill:none;color:var(--lg-fg)}',
      '.sl-main{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;padding-bottom:16px}',
      'body.sl-split .right .form-title{display:block;text-align:left;margin:0 0 6px;font-size:30px;font-weight:700;letter-spacing:-.5px;color:var(--lg-fg)}',
      'body.sl-split .right .form-hint{text-align:left;margin:0 0 24px;min-height:0;font-size:14px;color:var(--lg-fg2)}',
      'body.sl-split .right .field{margin-bottom:12px}',
      'body.sl-split .right .field.lg-form-top{margin-top:0}',
      'body.sl-split .right .key-input{height:44px;padding:0 44px 0 14px;border-radius:10px;font-size:14px;text-align:left;background:var(--lg-field);border:1px solid var(--lg-btn-line);box-shadow:none}',
      'body.sl-split .right .key-input:hover{background:var(--lg-field-hi)}',
      'body.sl-split .right .key-input:focus{background:var(--lg-field-hi);border-color:var(--accent,#3b82f6);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent,#3b82f6) 22%,transparent)}',
      'body.sl-split .right .key-input.is-err{border-color:var(--err,#ef4444);box-shadow:0 0 0 3px rgba(239,68,68,.16)}',
      'body.sl-split .right .key-input.is-ok{border-color:var(--ok,#10b981);box-shadow:0 0 0 3px rgba(16,185,129,.16)}',
      'body.sl-split .right .paste-btn{width:30px;height:30px;right:7px}',
      /* remember-me: switch on the left, label on the right */
      'body.sl-split .right .rem-row{flex-direction:row-reverse;justify-content:flex-end;gap:10px;margin:2px 0 18px;font-size:13px;color:var(--lg-fg2)}',
      'body.sl-split .right .bg-switch{width:36px;height:20px}',
      'body.sl-split .right .bg-switch span::after{left:2px;top:2px;width:14px;height:14px}',
      'body.sl-split .right .bg-switch input:checked + span{background:var(--accent,#3b82f6)}',
      'body.sl-split .right .bg-switch input:checked + span::after{transform:translateX(16px);background:#fff}',
      /* primary / secondary buttons */
      'body.sl-split .right .act-btn{height:44px;margin:0;border-radius:10px;font-size:14px;color:#fff;border:none;background:var(--accent,#3b82f6);box-shadow:0 1px 2px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.18)}',
      'body.sl-split .right:has(#accUser:not(:placeholder-shown)):has(#accPass:not(:placeholder-shown)) .act-btn{color:#fff;border:none}',
      'body.sl-split .right .act-btn:hover:not(:disabled){background:var(--accent,#3b82f6);color:#fff;filter:brightness(1.08)}',
      'body.sl-split .right .act-btn.loading{width:44px;border-radius:50%}',
      'body.sl-split .right .act-btn .sp{width:22px;height:22px;border:3px solid rgba(255,255,255,.35);border-top-color:#fff}',
      '.sl-or{display:flex;align-items:center;gap:14px;margin:14px 0;font-size:12.5px;color:var(--lg-fg3)}',
      '.sl-or::before,.sl-or::after{content:"";flex:1;height:1px;background:var(--lg-btn-line)}',
      '.sl-alt{width:100%;height:44px;border-radius:10px;font-size:14px;font-weight:600;color:color-mix(in srgb,var(--accent,#3b82f6) 78%,var(--lg-fg));background:color-mix(in srgb,var(--accent,#3b82f6) 11%,transparent);transition:background .2s ease,transform .2s ease}',
      '.sl-alt:hover{background:color-mix(in srgb,var(--accent,#3b82f6) 18%,transparent)}',
      '.sl-alt:active{transform:scale(.99)}',
      /* settings / changelog / close become small icon buttons in the top-right corner */
      '.sl-top .foot-row{margin:0;gap:4px}',
      '.sl-top .foot-btn,.sl-top .foot-btn.icon{width:34px;height:34px;padding:0;border-radius:10px;border:none;background:transparent;box-shadow:none;color:var(--lg-fg3)}',
      '.sl-top .foot-btn:hover{background:var(--lg-field-hi);color:var(--lg-fg);border:none}',
      '.sl-top .foot-btn svg{width:18px;height:18px}',
      '.sl-top .foot-btn span{display:none}',
      '.sl-top .foot-btn.grow{flex:none}',
      '.sl-bottom{display:none}',
      /* banner */
      '.sl-banner{position:relative;flex:1;min-width:0;margin:12px 12px 12px 0;border-radius:22px;overflow:hidden;isolation:isolate;color:#fff;background:linear-gradient(150deg,#1d4ed8,#0b1b4d);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}',
      '.sl-slide{position:absolute;z-index:0;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:30px 34px 96px;opacity:0;visibility:hidden;transition:opacity .7s ease,visibility 0s linear .7s}',
      '.sl-slide.on{opacity:1;visibility:visible;transition:opacity .7s ease}',
      '.sl-bg{position:absolute;inset:0;z-index:-1;overflow:hidden;background:linear-gradient(150deg,#2f6bff,#0b1b4d)}',
      '.sl-bg img{position:absolute;inset:-8%;width:116%;height:116%;object-fit:cover;filter:blur(20px) saturate(1.25) brightness(.78)}',
      '.sl-bg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--accent,#3b82f6) 38%,transparent),rgba(6,10,30,.62))}',
      '.sl-bg.miss img{display:none}',
      '.sl-slide.on .sl-bg img{animation:slZoom 12s ease-out both}',
      /* glass squares */
      '.sl-glass{position:absolute;z-index:1;border-radius:14px;pointer-events:none;background:linear-gradient(135deg,rgba(255,255,255,.30),rgba(255,255,255,.08));border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);animation:slFloat 9s ease-in-out infinite}',
      '.sl-glass.g1{left:-16px;top:40px;width:70px;height:70px;animation-delay:-2s}',
      '.sl-glass.g2{right:-18px;top:92px;width:92px;height:92px;animation-delay:-5s}',
      '.sl-glass.g3{left:-22px;top:56%;width:58px;height:58px;animation-delay:-7s}',
      '.sl-glass.g4{right:-14px;bottom:150px;width:52px;height:52px;animation-delay:-3s}',
      /* game card */
      '.sl-pop{width:286px;padding:14px;border-radius:18px;color:#16181f;background:rgba(255,255,255,.93);box-shadow:0 18px 50px rgba(5,10,40,.35),inset 0 1px 0 #fff;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}',
      '.sl-pair{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:11px}',
      '.sl-tile{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;overflow:hidden;background:#15161c;color:#fff}',
      '.sl-tile svg{width:22px;height:22px;fill:none}',
      '.sl-tile img{width:100%;height:100%;object-fit:cover;display:block}',
      '.sl-tile.b{background:#e8ecf7}',
      '.sl-link{width:18px;height:18px;color:#9aa1b5;display:grid;place-items:center}',
      '.sl-ico{display:block}',
      '.sl-link svg,.sl-ico svg{width:100%;height:100%;display:block}',
      '.sl-cover{width:100%;aspect-ratio:2/1;border-radius:11px;object-fit:cover;display:block;background:#dfe4f3}',
      '.sl-feats{list-style:none;margin:11px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}',
      '.sl-feats li{display:flex;align-items:center;gap:8px;font-size:12px;line-height:1.3;color:#4a5064}',
      '.sl-feats .sl-ico{flex:none;width:15px;height:15px;color:#3b4a78}',
      '.sl-feats li span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.sl-chips{display:flex;gap:8px;margin-top:11px}',
      '.sl-chip{flex:1;min-width:0;padding:7px 10px;border-radius:9px;text-align:center;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:#eef1f8;color:#2b3350}',
      '.sl-chip.p{background:var(--accent,#3b82f6);color:#fff}',
      /* text below the card */
      '.sl-copy{display:flex;flex-direction:column;align-items:center;text-align:center;max-width:420px}',
      '.sl-pill{padding:3px 10px;border-radius:999px;font-size:10.5px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.4);box-shadow:0 1px 6px rgba(0,0,0,.12)}',
      '.sl-copy h3{margin:10px 0 6px;font-size:25px;line-height:1.2;font-weight:700;letter-spacing:-.4px;text-shadow:0 2px 14px rgba(5,10,40,.35)}',
      '.sl-copy p{margin:0;font-size:13.5px;line-height:1.55;color:rgba(255,255,255,.86);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 1px 8px rgba(5,10,40,.3)}',
      '.sl-slide.on .sl-pop{animation:slRise .75s cubic-bezier(.2,.8,.2,1) both}',
      '.sl-slide.on .sl-copy{animation:slRise .75s .12s cubic-bezier(.2,.8,.2,1) both}',
      /* controls */
      '.sl-ctrl{position:absolute;z-index:3;left:34px;right:34px;bottom:26px;display:flex;align-items:center;justify-content:space-between}',
      '.sl-nav{width:34px;height:34px;display:grid;place-items:center;border-radius:50%;color:#fff;opacity:.85;transition:background .2s ease,opacity .2s ease}',
      '.sl-nav:hover{opacity:1;background:rgba(255,255,255,.18)}',
      '.sl-nav .sl-ico{width:20px;height:20px}',
      '.sl-dots{display:flex;gap:8px;align-items:center}',
      '.sl-dot{position:relative;width:34px;height:5px;border-radius:999px;overflow:hidden;background:rgba(255,255,255,.34);transition:background .2s ease,width .3s ease}',
      '.sl-dot:hover{background:rgba(255,255,255,.5)}',
      '.sl-dot i{position:absolute;inset:0;background:#fff;transform:scaleX(0);transform-origin:left}',
      '.sl-dot.on{width:52px}',
      '.sl-dot.on i{animation:slFill var(--sl-ms,6500ms) linear forwards}',
      '.sl-banner.paused .sl-dot.on i{animation-play-state:paused}',
      '.sl-banner.single .sl-ctrl{display:none}',
      '@keyframes slFill{to{transform:scaleX(1)}}',
      '@keyframes slZoom{from{transform:scale(1)}to{transform:scale(1.08)}}',
      '@keyframes slRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}',
      '@keyframes slFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}',
      '@media (prefers-reduced-motion:reduce){.sl-banner *{animation:none!important}.sl-dot.on i{transform:scaleX(1)}}'
    ].join('\n');
    var style = el('style'); style.id = 'slSplitCss'; style.textContent = css;
    (doc.head || ROOT).appendChild(style);

    /* ---------- restructure the existing card (all original ids / handlers stay intact) ---------- */
    var left = el('div', 'sl-left'), top = el('div', 'sl-top'), main = el('div', 'sl-main'), bottom = el('div', 'sl-bottom');
    var kids = Array.prototype.slice.call(card.children);   // snapshot before the new panel is added
    card.appendChild(left);          // attach first: moved nodes must stay in the document so getElementById keeps working
    left.appendChild(top); left.appendChild(main); left.appendChild(bottom);
    var brand = el('div', 'sl-brand');
    var logoSvg = card.querySelector('.lg-logo svg');
    if (logoSvg) brand.appendChild(logoSvg.cloneNode(true));
    var titleEl = card.querySelector('.lg-title');
    brand.appendChild(el('span', '', (titleEl && titleEl.textContent.trim()) || 'STARLINE'));
    top.appendChild(brand);

    kids.forEach(function (k) {
      var c = k.classList;
      if (c.contains('lg-deco') || c.contains('lg-logo') || c.contains('lg-title')) return;   // hidden by CSS
      if (c.contains('foot-row')) { top.appendChild(k); return; }
      if (c.contains('lg-switch')) { bottom.appendChild(k); return; }
      main.appendChild(k);
    });
    // tooltips for the icon-only footer buttons
    Array.prototype.forEach.call(top.querySelectorAll('.foot-btn'), function (b) {
      if (!b.title) { var s = b.querySelector('span'); if (s && s.textContent.trim()) b.title = s.textContent.trim(); }
    });

    // "or" divider + secondary button that mirrors the original sign-up / log-in switch
    var sw = doc.getElementById('accSwBtn'), mbtn = doc.getElementById('mbtn');
    var or = el('div', 'sl-or', T().or);
    var alt = el('button', 'sl-alt'); alt.type = 'button';
    alt.addEventListener('click', function () { if (sw) sw.click(); });
    function syncAlt() { if (sw) alt.textContent = sw.textContent; }
    syncAlt();
    if (sw && window.MutationObserver) new MutationObserver(syncAlt).observe(sw, { childList: true, characterData: true, subtree: true });
    if (mbtn && mbtn.parentNode === main) mbtn.after(or, alt);
    else { main.appendChild(or); main.appendChild(alt); }

    /* ---------- banner ---------- */
    var banner = el('div', 'sl-banner');
    banner.style.setProperty('--sl-ms', CFG.rotateMs + 'ms');
    if (slides.length < 2) banner.classList.add('single');
    var slideEls = [], dots = [], cur = -1;

    function buildSlide(g, idx) {
      var s = el('div', 'sl-slide'); s.setAttribute('aria-hidden', 'true');
      var url = safeUrl(g.poster) || safeUrl(g.icon);

      var bg = el('div', 'sl-bg');
      if (url) {
        var im = new Image(); im.alt = ''; im.draggable = false; im.referrerPolicy = 'no-referrer';
        im.onerror = function () { bg.classList.add('miss'); };
        im.src = url; bg.appendChild(im);
      } else bg.classList.add('miss');
      s.appendChild(bg);

      var pop = el('div', 'sl-pop');
      var pair = el('div', 'sl-pair');
      var a = el('span', 'sl-tile a'); if (logoSvg) a.appendChild(logoSvg.cloneNode(true));
      pair.appendChild(a);
      var lk = el('span', 'sl-link'); lk.innerHTML = ICO.link; pair.appendChild(lk);
      var b = el('span', 'sl-tile b');
      if (safeUrl(g.icon)) { var ic = new Image(); ic.alt = ''; ic.draggable = false; ic.referrerPolicy = 'no-referrer'; ic.onerror = function () { b.style.display = 'none'; lk.style.display = 'none'; }; ic.src = safeUrl(g.icon); b.appendChild(ic); }
      else { b.style.display = 'none'; lk.style.display = 'none'; }
      pair.appendChild(b);
      pop.appendChild(pair);

      if (safeUrl(g.poster)) {
        var cv = new Image(); cv.className = 'sl-cover'; cv.alt = ''; cv.draggable = false; cv.referrerPolicy = 'no-referrer';
        cv.onerror = function () { cv.style.display = 'none'; };
        cv.src = safeUrl(g.poster); pop.appendChild(cv);
      }
      if (g.feat && g.feat.length) {
        var ul = el('ul', 'sl-feats');
        g.feat.forEach(function (f) { var li = el('li'); li.appendChild(svg(ICO.check)); li.appendChild(el('span', '', f)); ul.appendChild(li); });
        pop.appendChild(ul);
      }
      var chipTexts = [g.dev, g.gen && g.gen[0]].filter(Boolean);
      if (chipTexts.length) {
        var chips = el('div', 'sl-chips');
        chipTexts.forEach(function (t, i) { chips.appendChild(el('span', 'sl-chip' + (i === chipTexts.length - 1 ? ' p' : ''), t)); });
        pop.appendChild(chips);
      }
      s.appendChild(pop);

      var copy = el('div', 'sl-copy');
      var pill = el('span', 'sl-pill', T().featured); pill.setAttribute('data-sl-pill', '1');
      copy.appendChild(pill);
      copy.appendChild(el('h3', '', g.title || ''));
      if (g.desc) copy.appendChild(el('p', '', g.desc));        // games.txt Description
      s.appendChild(copy);
      return s;
    }

    ['g1', 'g2', 'g3', 'g4'].forEach(function (c) { banner.appendChild(el('i', 'sl-glass ' + c)); });
    slides.forEach(function (g, i) { var s = buildSlide(g, i); slideEls.push(s); banner.appendChild(s); });

    var ctrl = el('div', 'sl-ctrl');
    var prev = el('button', 'sl-nav'); prev.type = 'button'; prev.appendChild(svg(ICO.prev)); prev.setAttribute('data-sl-nav', 'prev');
    var next = el('button', 'sl-nav'); next.type = 'button'; next.appendChild(svg(ICO.next)); next.setAttribute('data-sl-nav', 'next');
    var dotBox = el('div', 'sl-dots');
    slides.forEach(function (g, i) {
      var d = el('button', 'sl-dot'); d.type = 'button'; d.appendChild(el('i'));
      d.addEventListener('click', function () { go(i, true); });
      d.firstChild.addEventListener('animationend', function () { if (d.classList.contains('on')) go(cur + 1); });
      dots.push(d); dotBox.appendChild(d);
    });
    prev.addEventListener('click', function () { go(cur - 1, true); });
    next.addEventListener('click', function () { go(cur + 1, true); });
    ctrl.appendChild(prev); ctrl.appendChild(dotBox); ctrl.appendChild(next);
    banner.appendChild(ctrl);

    banner.addEventListener('mouseenter', function () { banner.classList.add('paused'); });
    banner.addEventListener('mouseleave', function () { banner.classList.remove('paused'); });

    function go(n) {
      n = (n + slides.length) % slides.length;
      if (n === cur) return;
      slideEls.forEach(function (s, k) { var on = k === n; s.classList.toggle('on', on); s.setAttribute('aria-hidden', on ? 'false' : 'true'); });
      dots.forEach(function (d) { d.classList.remove('on'); });
      void banner.offsetWidth;                 // restart the progress animation
      dots[n].classList.add('on');
      cur = n;
    }

    function relabel() {
      var t = T();
      or.textContent = t.or;
      prev.title = t.prev; prev.setAttribute('aria-label', t.prev);
      next.title = t.next; next.setAttribute('aria-label', t.next);
      Array.prototype.forEach.call(banner.querySelectorAll('[data-sl-pill]'), function (p) { p.textContent = t.featured; });
    }
    relabel();
    if (window.MutationObserver) new MutationObserver(relabel).observe(ROOT, { attributes: true, attributeFilter: ['lang'] });

    /* ---------- mount ---------- */
    card.appendChild(banner);
    doc.body.classList.add('sl-split');
    go(0);
    if (typeof window.lgFit === 'function') window.lgFit();   // the page scales the card to the window
  }

  /* ═════════════ plugin object ═════════════ */
  return {
    id: PLUGIN_ID,
    name: 'Login Split Banner',
    version: '1.0.0',
    description: 'Split-card login page with a rotating featured-game banner. Game titles, covers and descriptions come from games.txt.',
    permissions: [],
    activate: function (api) {
      try { installLoginScript(); } catch (e) { api.warn && api.warn('could not store the login script', e); return; }
      saveSnapshot(api);
      // games.txt can be refreshed while the app is open, so re-snapshot now and then
      api.setTimeout(function () { saveSnapshot(api); }, 4000);
      api.setInterval(function () { saveSnapshot(api); }, 10 * 60 * 1000);
    },
    deactivate: function () { uninstallLoginScript(); }
  };
})();
return plugin;
