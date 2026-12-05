/**
 * STARLINE plugin: Sunset Bloom (Only Roleplay style)
 *
 * Store + login restyle after the "Only Roleplay" Tebex landing page:
 *   palette  near-black #0D0D0E, Sunset Bloom gradient #EC4494 -> #ECA044, Rhino #3D466A, Snow White
 *   type     Big Shoulders Display (condensed, uppercase) for headings and prices, Manrope for text
 *   STORE    purple-tinted hero with a solid + OUTLINED title, white / outlined pill buttons, outlined nav pills with a
 *            gradient active pill, white-pill filters, tall "tier" cards (vertical title, coloured corner flare,
 *            [price] and a round + button that grows into a gradient pill on hover), and matching list rows
 *   LOGIN    art backdrop with purple haze, big solid + outlined headline, pill inputs, glowing gradient button
 *   EXTRA    a green-dot "N GAMES ONLINE" pill in the top bar
 * The login page needs the one-line login hook in ui.txt (same as the other login plugins; this one replaces them).
 * Fonts load from Google Fonts when online and fall back to Bahnschrift Condensed / Arial Narrow / Impact offline.
 */
const plugin = (function () {
  var ID = 'sunset-bloom', LOGIN_ID = 'login-sunset-bloom', KEY = 'starline.loginjs.v1', DATA = 'starline.logincard.v1';
  var DEF = { cards: true, list: true, hero: true, nav: true, glow: true, fonts: true, online: true, loginStyle: true };
  var FONT_URL = 'https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;800;900&family=Manrope:wght@400;500;700&display=swap';

  function isVideo(u) { return /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(String(u || '')); }
  function okUrl(u) { u = String(u || ''); return /^https?:\/\//i.test(u) || /^data:image\//i.test(u) ? u : ''; }

  /* ═════════ STORE CSS ═════════ */
  function buildCss(c) {
    var o = [], add = function (s) { o.push(s); };
    var GRAD = 'linear-gradient(90deg,#ec4494,#eca044)', GLOW = c.glow ? ',0 0 26px rgba(236,68,148,.45)' : '';
    var D = 'var(--font-display)';
    add('html,html[data-theme="dark"],html[data-theme="light"]{color-scheme:dark;' +
      '--accent:#ec4494;--accent-2:#f2706c;--accent-3:#eca044;--accent-glow:rgba(236,68,148,.5);--accent-soft:rgba(236,68,148,.14);--ok:#34d399;--warn:#eca044;--err:#ff5a6a;' +
      '--radius-sm:10px;--radius:14px;--radius-lg:22px;--radius-xl:28px;--radius-full:999px;' +
      '--bg:#0d0d0e;--bg-2:#121214;--bg-rgb:13,13,14;--surface:rgba(255,255,255,.05);--surface-2:rgba(255,255,255,.08);--surface-3:rgba(255,255,255,.12);--surface-solid:#141416;' +
      '--text:#fff;--text-2:rgba(255,255,255,.74);--text-3:rgba(255,255,255,.46);--border:rgba(255,255,255,.1);--border-2:rgba(255,255,255,.24);--overlay:rgba(8,8,10,.8);' +
      '--font:"Manrope","Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;--font-display:"Big Shoulders Display","Bahnschrift Condensed","Arial Narrow",Impact,sans-serif;' +
      '--sb-grad:' + GRAD + ';' +
      '--lq-mesh:radial-gradient(44% 40% at 8% 6%,rgba(124,92,255,.28),transparent 70%),radial-gradient(40% 36% at 96% 92%,rgba(52,211,92,.18),transparent 70%),radial-gradient(40% 36% at 2% 96%,rgba(236,160,68,.2),transparent 70%)}');
    add('body{background:var(--bg);font-family:var(--font)}');
    add('::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#ec4494,#eca044);border-radius:8px}::-webkit-scrollbar-track{background:transparent}');
    add('::selection{background:#ec4494;color:#fff}');
    if (c.glow) add('.bgfx{background-image:radial-gradient(420px 420px at 100% 94%,rgba(52,211,92,.32),transparent 62%),radial-gradient(520px 520px at -4% 6%,rgba(124,92,255,.34),transparent 62%),radial-gradient(380px 380px at 0% 98%,rgba(236,160,68,.26),transparent 62%)}');

    /* buttons, inputs, headings (global) */
    add('.btn,.btn-secondary,.btn-ghost,.foot-btn{border-radius:999px;font-family:var(--font-display);font-weight:800;letter-spacing:.04em;text-transform:uppercase;font-size:14px}');
    add('.btn-secondary,.btn-ghost{background:transparent !important;border:1px solid rgba(255,255,255,.3) !important;color:#fff}.btn-secondary:hover,.btn-ghost:hover{background:rgba(255,255,255,.1) !important;border-color:#fff !important}');
    add('.btn-primary,.act-btn{border:0 !important;border-radius:999px;color:#fff !important;background:' + GRAD + ' !important;box-shadow:0 8px 26px rgba(236,68,148,.32)}.btn-primary:hover,.act-btn:hover:not(:disabled){filter:brightness(1.1);box-shadow:0 10px 34px rgba(236,68,148,.5)}');
    add('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),textarea,.ui-input,.key-input{border-radius:999px;background:rgba(255,255,255,.06) !important;border:1px solid rgba(255,255,255,.2);color:#fff}');
    add('textarea{border-radius:18px}input:focus,textarea:focus,.key-input:focus{border-color:#ec4494 !important;box-shadow:0 0 0 3px rgba(236,68,148,.22) !important;outline:0}');
    add('.bg-switch input:checked + span{background:' + GRAD + '}');
    add('.modal,.req-modal,.cm-card,.ct-card,.renew-card,.faq,.ui-card,.ui-pop,.ctx-menu,.genre-pop,.lang-pop,.wh-pop{border-radius:24px !important;border:1px solid rgba(255,255,255,.12) !important;background:#141416 !important}');
    add('h1,h2,h3,.sec-title,.detail-hero-title,.card-title,.hero-title{font-family:var(--font-display)}');
    add('.sec-title,.detail-hero-title{font-weight:900;text-transform:uppercase;letter-spacing:.01em}');
    add('progress,.upd-bar,.sb-task-bar{border-radius:999px}.progress-fill,.upd-bar i,.sb-task-bar i,progress::-webkit-progress-value{background:' + GRAD + ' !important;border-radius:999px}');

    /* nav pills + topbar */
    if (c.nav) {
      add('.sidebar{background:transparent !important;border-color:rgba(255,255,255,.08) !important}');
      add('.sb-item{border:1px solid rgba(255,255,255,.18);border-radius:999px;font-family:var(--font-display);font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--text-2);background:transparent;transition:background .2s,color .2s,border-color .2s,box-shadow .2s}');
      add('.sb-item:hover{color:#fff;border-color:#fff;background:rgba(255,255,255,.08)}');
      add('.sb-item.active,.sb-item.on{color:#fff;border-color:transparent;background:' + GRAD + ' !important;box-shadow:0 6px 22px rgba(236,68,148,.35)}');
      add('.topbar{background:transparent !important;border-color:transparent !important;box-shadow:none}');
      add('.sb-online{display:inline-flex;align-items:center;gap:7px;margin-left:auto;margin-right:14px;font-family:var(--font-display);font-weight:800;letter-spacing:.04em;color:#fff;font-size:15px}.sb-online i{width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 10px #34d399}.sb-online span{font-size:12px;color:var(--text-3)}');
    }

    /* filter pills */
    add('.sec-filter,.genre-wrap{gap:8px}');
    add('.sec-filter button,.genre-btn{padding:7px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:transparent;color:var(--text-2);font-family:var(--font-display);font-weight:800;font-size:14px;letter-spacing:.05em;text-transform:uppercase;box-shadow:none;transition:background .2s,color .2s,border-color .2s}');
    add('.sec-filter button:hover,.genre-btn:hover{color:#fff;border-color:#fff}');
    add('.sec-filter button.active{background:#fff;color:#0d0d0e;border-color:#fff}');

    /* hero */
    if (c.hero) {
      add('.hero{border-radius:28px;overflow:hidden}');
      add('.hero-overlay{background:linear-gradient(180deg,rgba(124,92,255,.38) 0%,rgba(80,40,120,.18) 38%,rgba(13,13,14,.94) 100%),linear-gradient(90deg,rgba(13,13,14,.7),transparent 60%) !important}');
      add('.hero-panel img,.hero-panel .slide img{filter:saturate(1.15) contrast(1.05)}');
      add('.hero-tag{display:inline-flex;gap:8px;padding:5px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.1);font-family:var(--font-display);font-weight:800;letter-spacing:.08em;text-transform:uppercase;font-size:12px;color:#fff;backdrop-filter:blur(8px)}');
      add('.hero-title{font-weight:900;text-transform:uppercase;line-height:.92;letter-spacing:0;font-size:clamp(44px,7.4vw,104px);color:#fff;text-shadow:0 6px 40px rgba(0,0,0,.35)}');
      add('.hero-title .sb-o{color:transparent;-webkit-text-stroke:2px #fff;text-shadow:none}');
      add('.hero-meta{font-family:var(--font);font-size:15px;color:rgba(255,255,255,.82)}');
      add('.hero-actions .btn-primary{color:#0d0d0e !important;background:#fff !important;box-shadow:0 8px 30px rgba(255,255,255,.18)}.hero-actions .btn-primary:hover{box-shadow:0 10px 40px rgba(255,255,255,.34);filter:none}');
      add('.hero-actions .btn-primary svg{stroke:#0d0d0e}');
      add('.hero-badge .price-new{font-family:var(--font-display);font-weight:900;font-size:34px;color:#fff;-webkit-text-fill-color:#fff;background:none !important}.hero-badge .discount{border-radius:999px;background:#fff;color:#0d0d0e;font-weight:800;padding:4px 12px}');
      add('.hero-ctrl{border-radius:50%;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3);backdrop-filter:blur(8px)}');
      add('.hero-dot{border-radius:999px;background:rgba(255,255,255,.4)}.hero-dot.on,.hero-dot.active{background:' + GRAD + ';box-shadow:0 0 12px rgba(236,68,148,.6)}');
    }

    /* grid: tall tier cards */
    if (c.cards) {
      add('.grid:not(.list):not(.cols-n){grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}.grid:not(.list){gap:18px}');
      add('.grid:not(.list) .card{--fl:#ec4494;aspect-ratio:3 / 4.1;border-radius:24px;border:1px solid rgba(255,255,255,.1);background:#121214;box-shadow:0 14px 40px rgba(0,0,0,.45);isolation:isolate;backdrop-filter:none}');
      add('.grid:not(.list) .card:nth-child(4n+2){--fl:#ffffff}.grid:not(.list) .card:nth-child(4n+3){--fl:#eca044}.grid:not(.list) .card:nth-child(4n+4){--fl:#7c5cff}');
      add('.grid:not(.list) .card:hover{transform:translateY(-6px);border-color:rgba(255,255,255,.3);box-shadow:0 22px 56px rgba(0,0,0,.6)' + GLOW + '}');
      add('.grid:not(.list) .card .card-img{position:absolute;inset:0;aspect-ratio:auto;border-radius:inherit}');
      add('.grid:not(.list) .card .card-img::after{background:linear-gradient(to top,rgba(13,13,14,.96) 0%,rgba(13,13,14,.7) 26%,rgba(13,13,14,.1) 58%,rgba(13,13,14,.35)) !important}');
      /* coloured corner flare (top-right + bottom-right) */
      add('.grid:not(.list) .card::before,.grid:not(.list) .card::after{content:"";position:absolute;z-index:4;width:44%;height:30%;right:0;pointer-events:none;mix-blend-mode:screen;opacity:.9;transition:opacity .3s}');
      add('.grid:not(.list) .card::before{top:0;background:linear-gradient(225deg,var(--fl) 0,transparent 34%);clip-path:polygon(100% 0,100% 100%,0 0)}');
      add('.grid:not(.list) .card::after{bottom:28%;background:linear-gradient(315deg,var(--fl) 0,transparent 28%);clip-path:polygon(100% 0,100% 100%,0 100%);opacity:.55}');
      add('.grid:not(.list) .card:hover::before{opacity:1}');
      add('.grid:not(.list) .card .card-badges{top:14px;left:14px;gap:6px;z-index:5}');
      add('.grid:not(.list) .card .card-badge,.grid:not(.list) .card .card-status{padding:4px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.1);backdrop-filter:blur(8px);color:#fff;font-family:var(--font-display);font-weight:800;font-size:11.5px;letter-spacing:.07em;text-transform:uppercase}');
      add('.grid:not(.list) .card .card-badge.owned{background:#fff;color:#0d0d0e;border-color:#fff}');
      add('.grid:not(.list) .card .card-wish{top:14px;right:14px;z-index:5;border-radius:50%;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3);opacity:0;transition:opacity .2s}');
      add('.grid:not(.list) .card:hover .card-wish,.grid:not(.list) .card .card-wish.active{opacity:1}');
      add('.grid:not(.list) .card .card-sublen{top:52px;right:14px;bottom:auto;left:auto;border-radius:999px;background:rgba(0,0,0,.55);font-family:var(--font-display);font-weight:800;letter-spacing:.04em}');
      /* body: vertical tier-style title, sub line, price + round button */
      add('.grid:not(.list) .card .card-body{position:absolute;inset:0;z-index:3;padding:0;display:block;pointer-events:none}');
      add('.grid:not(.list) .card .card-title{position:absolute;left:16px;bottom:88px;max-height:calc(100% - 150px);writing-mode:vertical-rl;transform:rotate(180deg);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0;font-family:var(--font-display);font-weight:900;font-size:clamp(30px,23cqw,58px);line-height:.95;letter-spacing:.01em;text-transform:uppercase;color:#fff;text-shadow:0 4px 30px rgba(0,0,0,.45)}');
      add('.grid:not(.list) .card .card-sub{position:absolute;left:18px;right:18px;bottom:70px;margin:0;font-size:11.5px;font-weight:500;color:rgba(255,255,255,.72);display:flex;gap:6px;white-space:nowrap;overflow:hidden}');
      add('.grid:not(.list) .card .card-foot{position:absolute;left:18px;right:16px;bottom:16px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:12px;border-top:1px solid rgba(255,255,255,.14);pointer-events:auto}');
      add('.grid:not(.list) .card .card-price{align-items:center;gap:8px}');
      add('.grid:not(.list) .card .card-price .new{background:none !important;-webkit-text-fill-color:#fff;color:#fff;font-family:var(--font-display);font-weight:900;font-size:25px;letter-spacing:.01em}');
      add('.grid:not(.list) .card .card-price .new.free,.grid:not(.list) .card .card-price .new[style]{-webkit-text-fill-color:#34d399;color:#34d399}');
      add('.grid:not(.list) .card .card-price .disc{padding:3px 10px;border-radius:999px;background:#fff;color:#0d0d0e;font-family:var(--font-display);font-weight:900;font-size:12px}');
      add('.grid:not(.list) .card .card-price .old{display:none}');
      add('.grid:not(.list) .card .card-cta{flex:none;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;padding:0;gap:0;border-radius:999px;font-size:0;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.08);box-shadow:none;transform:none;transition:background .2s,border-color .2s,box-shadow .2s}');
      add('.grid:not(.list) .card .card-cta svg{display:none}');
      add('.grid:not(.list) .card .card-cta::before{content:"+";font-size:24px;font-weight:400;line-height:1;color:#fff;font-family:var(--font)}.grid:not(.list) .card .card-cta.owned::before{content:"\\25B6";font-size:13px}');
      add('.grid:not(.list) .card:hover .card-cta{width:auto;padding:0 18px;border-color:transparent;background:' + GRAD + ';box-shadow:0 6px 22px rgba(236,68,148,.5);font-size:13px;font-family:var(--font-display);font-weight:900;letter-spacing:.05em;text-transform:uppercase;color:#fff}');
      add('.grid:not(.list) .card:hover .card-cta::before{display:none}');
    }

    /* list rows */
    if (c.list) {
      add('.grid.list{gap:10px}');
      add('.grid.list .card{padding:10px 18px 10px 10px;gap:16px;border-radius:22px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);box-shadow:none}');
      add('.grid.list .card:hover{transform:none;background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.28)}');
      add('.grid.list .card .card-img{flex:0 0 112px;width:112px;min-width:112px;aspect-ratio:16 / 10;border-radius:14px}.grid.list .card .card-img::after{display:none}');
      add('.grid.list .card .card-badges{display:none}');
      add('.grid.list .card .card-title{font-family:var(--font-display);font-weight:900;font-size:26px;text-transform:uppercase;letter-spacing:.01em}');
      add('.grid.list .card .card-sub{font-size:12px;color:var(--text-3)}');
      add('.grid.list .card .card-foot{display:flex;align-items:center;gap:12px}');
      add('.grid.list .card .card-price .new{background:none !important;-webkit-text-fill-color:#fff;color:#fff;font-family:var(--font-display);font-weight:900;font-size:24px}');
      add('.grid.list .card .card-price .new.free,.grid.list .card .card-price .new[style]{-webkit-text-fill-color:#34d399;color:#34d399}');
      add('.grid.list .card .card-price .disc{padding:3px 10px;border-radius:999px;background:#fff;color:#0d0d0e;font-weight:900}');
      add('.grid.list .card .card-cta{border-radius:999px;padding:8px 20px;font-family:var(--font-display);font-weight:900;font-size:13px;letter-spacing:.05em;text-transform:uppercase;color:#fff;border:0;background:' + GRAD + ';box-shadow:0 6px 20px rgba(236,68,148,.35)}');
      add('.grid.list .card .card-foot .card-sublen{position:static;flex:none;margin:0;padding:4px 12px;white-space:nowrap;font-size:12px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2)}');
    }
    add('@media (prefers-reduced-motion:reduce){.grid .card,.grid .card *{transition:none !important}}');
    return o.join('\n');
  }

  /* ═════════ dashboard-side behaviour ═════════ */
  var cssHandle = null, fontLink = null, heroMo = null, gridMo = null, gridEl = null, cfg = {}, timers = [], listMode = false;

  function loadFonts(on) {
    if (fontLink) { fontLink.remove(); fontLink = null; }
    if (!on) return;
    fontLink = document.createElement('link'); fontLink.rel = 'stylesheet'; fontLink.href = FONT_URL; fontLink.id = 'sb-fonts';
    document.head.appendChild(fontLink);
  }
  /* hero title: first word solid, the rest outlined ("DEIN" + outlined "UPGRADE") */
  function splitHero() {
    Array.prototype.forEach.call(document.querySelectorAll('.hero-title'), function (t) {
      var txt = t.textContent, key = 'sb:' + txt;
      if (t.getAttribute('data-sb') === key || t.querySelector('.sb-o')) return;
      var parts = txt.trim().split(/\s+/);
      if (parts.length < 2) { t.setAttribute('data-sb', key); return; }
      t.textContent = '';
      t.appendChild(document.createTextNode(parts[0] + ' '));
      var o = document.createElement('span'); o.className = 'sb-o'; o.textContent = parts.slice(1).join(' ');
      t.appendChild(o); t.setAttribute('data-sb', 'sb:' + txt);
    });
  }
  function unsplitHero() {
    Array.prototype.forEach.call(document.querySelectorAll('.hero-title[data-sb]'), function (t) { t.textContent = t.textContent; t.removeAttribute('data-sb'); });
  }
  function watchHero() {
    if (heroMo || !window.MutationObserver) return;
    var h = document.getElementById('hero'); if (!h) return;
    heroMo = new MutationObserver(function () { if (cfg.hero) splitHero(); });
    heroMo.observe(h, { childList: true, subtree: true, characterData: true });
    if (cfg.hero) splitHero();
  }
  /* list mode: subscription-time chip moves from the thumbnail into the price area, and back in grid mode */
  function placeChips() {
    if (!gridEl) return;
    var toFoot = cfg.list && gridEl.classList.contains('list');
    Array.prototype.forEach.call(gridEl.querySelectorAll('.card'), function (card) {
      var chip = card.querySelector('.card-sublen'); if (!chip) return;
      if (toFoot) { var f = card.querySelector('.card-foot'); if (!f || chip.parentNode === f) return; chip.setAttribute('data-sb-moved', '1'); f.insertBefore(chip, f.querySelector('.card-cta')); }
      else if (chip.hasAttribute('data-sb-moved')) { var im = card.querySelector('.card-img'); if (!im) return; chip.removeAttribute('data-sb-moved'); im.appendChild(chip); }
    });
  }
  function watchGrid() {
    if (gridMo || !window.MutationObserver) return;
    gridEl = document.getElementById('grid'); if (!gridEl) return;
    gridMo = new MutationObserver(placeChips); gridMo.observe(gridEl, { childList: true, attributes: true, attributeFilter: ['class'] });
  }
  function gameCount() { return window.GAMES ? Object.keys(window.GAMES).length : 0; }
  function online() {
    var old = document.querySelector('.sb-online');
    if (!cfg.online || !cfg.nav) { if (old) old.remove(); return; }
    var bar = document.querySelector('.topbar'); if (!bar) return;
    if (!old) { old = document.createElement('div'); old.className = 'sb-online'; old.innerHTML = '<i></i><b></b><span>GAMES ONLINE</span>'; bar.appendChild(old); }
    old.querySelector('b').textContent = gameCount();
  }

  function apply() {
    cssHandle && cssHandle.update(buildCss(cfg));
    loadFonts(cfg.fonts);
    watchHero(); watchGrid(); placeChips(); online();
    if (cfg.hero) splitHero(); else unsplitHero();
  }

  /* ═════════ LOGIN SIDE (serialised, self-contained) ═════════ */
  function loginMain(LOGIN_DATA, CFG) {
    'use strict';
    var doc = document, body = doc.body, card = doc.querySelector('.right');
    if (!body || !card || body.getAttribute('data-login-style')) return;
    body.setAttribute('data-login-style', CFG.id);
    var stage = card.parentNode;
    function el(t, c, h) { var e = doc.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
    function ok(u) { u = String(u || ''); return /^https?:\/\//i.test(u) || /^data:image\//i.test(u) ? u : ''; }
    if (CFG.fonts && !doc.getElementById('sb-fonts')) { var lk = el('link'); lk.rel = 'stylesheet'; lk.id = 'sb-fonts'; lk.href = CFG.fontUrl; (doc.head || doc.documentElement).appendChild(lk); }
    var snap = null; try { snap = JSON.parse(localStorage.getItem(CFG.dataKey) || 'null'); } catch (e) {}
    var arts = ((snap && snap.games) || []).map(function (g) { return ok(g.poster); }).filter(Boolean).slice(0, 8);
    if (!arts.length) { var d = LOGIN_DATA || {}; arts = (d.order || []).slice(0, 8).map(function (c) { var e = d.games[c]; return ok((e.covers || [])[0] || e.img); }).filter(Boolean); }
    stage.style.position = 'relative'; stage.style.overflow = 'hidden';
    var bg = el('div', 'sb-bg'), imgs = [];
    arts.forEach(function (u) { var im = new Image(); im.alt = ''; im.src = u; imgs.push(im); bg.appendChild(im); });
    var cur = 0; function go(n) { if (!imgs.length) return; cur = (n + imgs.length) % imgs.length; imgs.forEach(function (im, i) { im.classList.toggle('on', i === cur); }); }
    go(0); if (imgs.length > 1) (function loop() { setTimeout(function () { if (!bg.isConnected) return; go(cur + 1); loop(); }, 8000); })();
    stage.insertBefore(el('div', 'sb-haze'), stage.firstChild); stage.insertBefore(bg, stage.firstChild);
    ['g1', 'g2', 'g3'].forEach(function (c) { stage.insertBefore(el('i', 'sb-blob ' + c), stage.firstChild); });
    var head = el('div', 'sb-head', '<span class="s">' + CFG.l1 + '</span><span class="o">' + CFG.l2 + '</span>');
    card.insertBefore(head, card.firstChild);
    var st = doc.createElement('style'); st.id = 'slSplitCss';
    var S = 'body[data-login-style] ';
    st.textContent = [
      ':root{--sb-grad:linear-gradient(90deg,#ec4494,#eca044);--sb-d:"Big Shoulders Display","Bahnschrift Condensed","Arial Narrow",Impact,sans-serif}',
      '.lg-stage{background:#0d0d0e !important}',
      '.sb-bg,.sb-haze{position:absolute;inset:0}.sb-bg img{position:absolute;inset:-2%;width:104%;height:104%;object-fit:cover;opacity:0;filter:saturate(1.2) contrast(1.05);transition:opacity 1.4s ease}.sb-bg img.on{opacity:1;animation:sbz 24s ease-out both}@keyframes sbz{to{transform:scale(1.06)}}',
      '.sb-haze{z-index:1;background:linear-gradient(180deg,rgba(124,92,255,.5),rgba(110,50,140,.34) 38%,rgba(13,13,14,.96) 100%),radial-gradient(ellipse at 50% 38%,transparent 30%,rgba(13,13,14,.5))}',
      '.sb-blob{position:absolute;z-index:1;border-radius:50%;filter:blur(60px);pointer-events:none}.sb-blob.g1{right:-90px;bottom:-60px;width:300px;height:300px;background:rgba(52,211,92,.45)}.sb-blob.g2{left:-110px;top:-40px;width:340px;height:340px;background:rgba(124,92,255,.5)}.sb-blob.g3{left:-70px;bottom:-90px;width:260px;height:260px;background:rgba(236,160,68,.4)}',
      S + '.lg-deco,' + S + '.right::before,' + S + '.lg-title{display:none}',
      S + '.right{z-index:3;width:500px;padding:0;border:0 !important;border-radius:0 !important;background:none !important;box-shadow:none !important;backdrop-filter:none;clip-path:none;overflow:visible;color:#fff;--lg-fg:#fff;--lg-fg2:rgba(255,255,255,.8);--lg-fg3:rgba(255,255,255,.55);--lg-field:rgba(255,255,255,.08);--lg-field-hi:rgba(255,255,255,.14);--lg-btn-line:rgba(255,255,255,.28)}',
      '.sb-head{text-align:center;font:900 76px/.9 var(--sb-d);text-transform:uppercase;margin:0 0 14px;text-shadow:0 8px 40px rgba(0,0,0,.4)}.sb-head .s,.sb-head .o{display:block}.sb-head .o{color:transparent;-webkit-text-stroke:2.5px #fff;text-shadow:none}',
      S + '.lg-logo{align-self:center;display:grid;place-items:center;width:58px;height:58px;margin-bottom:12px;border-radius:20px;color:#fff;background:var(--sb-grad);box-shadow:0 10px 34px rgba(236,68,148,.45)}',
      S + '.lg-logo svg{width:30px;height:30px;color:#fff}',
      S + '.right .form-title{display:none}',
      S + '.form-hint{font-family:"Manrope","Segoe UI",system-ui,sans-serif;font-size:14px;color:rgba(255,255,255,.8);margin-bottom:18px}',
      S + '.right .key-input{height:52px;border-radius:999px;font-size:15px;font-weight:600;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(10px);box-shadow:none}',
      S + '.right .key-input::placeholder{color:rgba(255,255,255,.5)}',
      S + '.right .key-input:focus{border-color:#ec4494;background:rgba(255,255,255,.13);box-shadow:0 0 0 4px rgba(236,68,148,.25)}',
      S + '.right .bg-switch input:checked + span{background:var(--sb-grad)}',
      S + '.right .act-btn{height:54px;border:0;border-radius:999px;color:#fff !important;background:var(--sb-grad);font:900 17px var(--sb-d);letter-spacing:.06em;text-transform:uppercase;box-shadow:0 10px 34px rgba(236,68,148,.5);transition:transform .15s,box-shadow .2s}',
      S + '.right .act-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 14px 44px rgba(236,68,148,.7)}' + S + '.right .act-btn.loading{width:54px}',
      S + '.foot-btn{border-radius:999px;background:transparent;border:1px solid rgba(255,255,255,.3);color:#fff}' + S + '.foot-btn:hover{background:#fff;color:#0d0d0e}',
      S + '.lg-switch{color:rgba(255,255,255,.65)}' + S + '.lg-switch button{color:#fff;font-weight:800}',
      '@media (prefers-reduced-motion:reduce){.sb-bg img{animation:none}}'
    ].join('\n');
    (doc.head || doc.documentElement).appendChild(st);
    if (typeof window.lgFit === 'function') window.lgFit();
  }
  function snapshot() {
    var G = window.GAMES; if (!G) return;
    var order = (window.ORDER && window.ORDER.length) ? window.ORDER : Object.keys(G), out = [];
    order.forEach(function (c) {
      var g = G[c]; if (!g || out.length >= 8) return;
      var cv = (g.covers || []).filter(function (u) { return u && !isVideo(u); }), p = okUrl(g.poster) || okUrl(cv[0]) || okUrl(g.img);
      if (p) out.push({ code: c, title: String(g.title || c).slice(0, 120), poster: p });
    });
    if (out.length) { try { localStorage.setItem(DATA, JSON.stringify({ t: Date.now(), games: out })); } catch (e) {} }
  }
  function installLogin() {
    var all = {}; try { all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
    Object.keys(all).forEach(function (k) { if (k.indexOf('login-') === 0) delete all[k]; });
    all[LOGIN_ID] = '(' + loginMain.toString() + ')(LOGIN_DATA,' + JSON.stringify({ id: LOGIN_ID, dataKey: DATA, fonts: !!cfg.fonts, fontUrl: FONT_URL, l1: 'YOUR GAME.', l2: 'UNLOCKED.' }) + ');';
    localStorage.setItem(KEY, JSON.stringify(all));
  }
  function uninstallLogin() {
    try { var all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; delete all[LOGIN_ID]; if (Object.keys(all).length) localStorage.setItem(KEY, JSON.stringify(all)); else localStorage.removeItem(KEY); } catch (e) {}
  }

  return {
    id: ID, name: 'Sunset Bloom (Only Roleplay style)', version: '1.0.0',
    description: 'Only Roleplay-style store and login: near-black with a pink-to-orange sunset gradient, condensed display type, outlined hero title, pill buttons and tall tier-style cards.',
    permissions: ['appearance', 'storage', 'ui'],
    activate: function (api) {
      function load() { Object.keys(DEF).forEach(function (k) { cfg[k] = !!api.getConfig('settings.' + k, DEF[k]); }); }
      load();
      cssHandle = api.ui.injectCSS(buildCss(cfg));
      apply();
      timers.push(setInterval(function () { online(); if (cfg.hero) splitHero(); }, 2000));   // the app re-renders the top bar / hero now and then
      try { snapshot(); if (cfg.loginStyle) installLogin(); else uninstallLogin(); } catch (e) {}
      api.addSettings({
        title: 'Sunset Bloom',
        fields: [
          { key: 'cards', type: 'switch', label: 'Tall tier-style game cards', default: DEF.cards },
          { key: 'list', type: 'switch', label: 'Restyle the list layout', default: DEF.list },
          { key: 'hero', type: 'switch', label: 'Hero banner: outlined title and pill buttons', default: DEF.hero },
          { key: 'nav', type: 'switch', label: 'Nav pills and top bar', default: DEF.nav },
          { key: 'online', type: 'switch', label: 'Games-online pill in the top bar', default: DEF.online },
          { key: 'glow', type: 'switch', label: 'Glow and colour blobs', default: DEF.glow },
          { key: 'fonts', type: 'switch', label: 'Load Big Shoulders Display + Manrope (needs internet)', default: DEF.fonts },
          { key: 'loginStyle', type: 'switch', label: 'Sunset Bloom login page', default: DEF.loginStyle }
        ]
      });
      api.on('settings-changed', function () { load(); apply(); try { snapshot(); if (cfg.loginStyle) installLogin(); else uninstallLogin(); } catch (e) {} });
      api.setInterval(function () { try { snapshot(); } catch (e) {} }, 600000);
    },
    deactivate: function () {
      timers.forEach(clearInterval); timers = [];
      if (heroMo) { heroMo.disconnect(); heroMo = null; } if (gridMo) { gridMo.disconnect(); gridMo = null; }
      cfg.list = false; placeChips(); unsplitHero(); loadFonts(false);
      var o = document.querySelector('.sb-online'); if (o) o.remove();
      cssHandle = null; gridEl = null; uninstallLogin();
    }
  };
})();
return plugin;
