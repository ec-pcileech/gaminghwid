/**
 * STARLINE plugin: PS5 Menu
 *
 * A PlayStation 5 home-screen interface that sits on top of the store:
 *   HOME      full-bleed art of the focused game, clock + status top-left, profile cluster top-right,
 *             L1 / R1 category tabs, the focus-grow tile row, platform label and the button-hint bar.
 *   PROFILE   PS5 profile sheet (avatar, level, stats, shortcuts, log out).
 *   CONTROLS  OPTIONS sheet with PS5-style controls: toggle, slider, segmented control, combo box, progress bar, buttons.
 *   LOGIN     PS5-style sign-in screen (needs the one-line login hook in ui.txt, like the other login plugins).
 *
 * Navigation (all of it works with mouse, keyboard and gamepad):
 *   Left / Right = move focus        Q / E (LB / RB) = previous / next tab
 *   Enter or Space (X)  = PLAY (opens the game page)           D (Square) = DETAILS
 *   T or Backspace (Triangle) = TOP MENU / profile              O or Tab (Options) = quick settings
 *   Esc (Circle) = close a sheet     Ctrl+Shift+P = switch between the PS5 menu and the classic UI
 * Everything is data-driven: games, art, descriptions, prices and ownership come from games.txt and the app.
 */
const plugin = (function () {
  var ID = 'ps5-menu', LOGIN_ID = 'login-ps5', KEY = 'starline.loginjs.v1', DATA = 'starline.logincard.v1';
  var DEF = { enabled: true, tile: 'medium', ring: 'none', dim: 12, motion: true, loginStyle: true };
  var BLUE = '#0070d1';

  /* ───────── shared helpers ───────── */
  function isVideo(u) { return /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(String(u || '')); }
  function okUrl(u) { u = String(u || ''); return /^https?:\/\//i.test(u) || /^data:image\//i.test(u) ? u : ''; }
  function U(css) { return css.replace(/~(-?\d*\.?\d+)/g, 'calc($1 * var(--u))'); }   // ~28 -> 28 design pixels (1313x743 reference)

  var SVG = {
    wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2.5 9a15 15 0 0 1 19 0"/><path d="M5.5 12.5a10.5 10.5 0 0 1 13 0"/><path d="M8.7 16a6 6 0 0 1 6.6 0"/><circle cx="12" cy="19.3" r="1.2" fill="currentColor"/></svg>',
    pad: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.2 6h11.6c1.6 0 2.7 1 3.1 2.6l1.4 6.4c.3 1.7-.5 3-2.1 3-.9 0-1.5-.4-2.2-1.2L16.6 14H7.4l-1.4 2.8c-.7.8-1.3 1.2-2.2 1.2-1.6 0-2.4-1.3-2.1-3L3 8.6C3.5 7 4.600 6 6.200 6z" opacity=".95"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 22a2.600 2.600 0 0 0 2.500-2h-5A2.600 2.600 0 0 0 12 22zm7-6v-5c0-3.100-1.600-5.600-4.500-6.300V4a2.500 2.500 0 0 0-5 0v.7C6.600 5.400 5 7.900 5 11v5l-2 2v1h18v-1z"/></svg>',
    friends: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2" opacity=".75"/><rect x="3" y="13" width="8" height="8" rx="2" opacity=".75"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill="#f5b72f"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 3h10v5a5 5 0 0 1-10 0zM5 4h2v3a3 3 0 0 1-2-3zm14 0h-2v3a3 3 0 0 0 2-3zM11 13h2v4h3v3H8v-3h3z"/></svg>',
    tri: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 7l4.300 7.300H7.700z"/></svg>',
    sq: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200"><circle cx="12" cy="12" r="10"/><rect x="8" y="8" width="8" height="8" rx=".5"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/></svg>',
    circ: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4.300"/></svg>',
    opt: '<svg viewBox="0 0 24 24"><rect x="8" y="3" width="8" height="18" rx="4" fill="currentColor"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    logo: '<svg viewBox="0 0 64 64" fill="currentColor"><path d="M32 6l7 19 19 7-19 7-7 19-7-19-19-7 19-7z"/></svg>'
  };

  /* ═══════════════════════ DASHBOARD SIDE ═══════════════════════ */
  var root = null, styleEl = null, timers = [], offs = [], mo = null, raf = 0, classic = false;
  var S = { tabs: [], tab: 0, list: [], idx: 0, panel: '', pf: 0, dwell: 0, sig: '', pad: {}, bgOn: 0 };
  var cfg = {}, apiRef = null;

  function G() { return window.GAMES || {}; }
  function allCodes() {
    var o = (window.ORDER && window.ORDER.length) ? window.ORDER : (window.HERO_ORDER && window.HERO_ORDER.length ? window.HERO_ORDER : Object.keys(G()));
    return o.filter(function (c) { return G()[c]; });
  }
  function call(fn, a, d) { try { return typeof window[fn] === 'function' ? window[fn](a) : d; } catch (e) { return d; } }
  function owned(c) { try { return typeof hasLic === 'function' ? !!hasLic(c) : false; } catch (e) { return false; } }
  function disc(c) { try { return typeof discOf === 'function' ? discOf(c) : 0; } catch (e) { return 0; } }
  function free(c) { try { return typeof isFreeGame === 'function' ? !!isFreeGame(c) : false; } catch (e) { return false; } }
  function price(c) { try { return typeof fmtPrice === 'function' ? fmtPrice(c) : ''; } catch (e) { return ''; } }
  function art(c) {
    var g = G()[c] || {}, cv = (g.covers || []).filter(function (u) { return u && !isVideo(u); });
    return okUrl(g.poster) || okUrl(cv[0]) || okUrl(g.img) || '';
  }
  function tileImg(c) { var g = G()[c] || {}; return okUrl(g.img) || art(c); }
  function user() { return window.USER || {}; }
  function ownedCount() { return allCodes().filter(owned).length; }
  function wishCount() { return (window.WISHLIST && window.WISHLIST.length) || 0; }
  function saleCount() { return allCodes().filter(function (c) { return disc(c) > 0; }).length; }

  function buildTabs() {
    var codes = allCodes(), freq = {}, tabs = [{ k: 'all', l: 'ALL' }];
    if (codes.some(owned)) tabs.push({ k: 'owned', l: 'OWNED' });
    if (codes.some(function (c) { return disc(c) > 0; })) tabs.push({ k: 'sale', l: 'ON SALE' });
    codes.forEach(function (c) { (G()[c].gen || []).forEach(function (x) { x = String(x).trim(); if (x) freq[x] = (freq[x] || 0) + 1; }); });
    Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 8).forEach(function (x) { tabs.push({ k: 'g:' + x, l: x.toUpperCase() }); });
    return tabs;
  }
  function filterList() {
    var t = S.tabs[S.tab] || S.tabs[0], codes = allCodes();
    S.list = codes.filter(function (c) {
      if (!t || t.k === 'all') return true;
      if (t.k === 'owned') return owned(c);
      if (t.k === 'sale') return disc(c) > 0;
      return (G()[c].gen || []).map(function (x) { return String(x).trim(); }).indexOf(t.k.slice(2)) >= 0;
    });
    if (S.idx >= S.list.length) S.idx = Math.max(0, S.list.length - 1);
  }

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clock() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  function css() {
    var tile = { small: 124, medium: 143, large: 164 }[cfg.tile] || 143, big = Math.round(tile * 1.2);
    var ring = { none: 'none', white: '0 0 0 ~3 #fff,0 0 ~26 rgba(255,255,255,.45)', blue: '0 0 0 ~3 ' + BLUE + ',0 0 ~26 rgba(0,112,209,.6)', gold: '0 0 0 ~3 #f5b72f,0 0 ~26 rgba(245,183,47,.5)' }[cfg.ring] || 'none';
    return U([
      '#ps5{position:fixed;inset:0;z-index:90;overflow:hidden;background:#0a0d12;color:#fff;font-family:"Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;--u:min(calc(100vw / 1313),calc(100vh / 743));user-select:none;-webkit-user-select:none;opacity:0;pointer-events:none;transition:opacity .35s ease}',
      '#ps5.on{opacity:1;pointer-events:auto}#ps5 *{box-sizing:border-box}#ps5 button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}',
      '.p5-bg{position:absolute;inset:0}.p5-bg img{position:absolute;inset:-2%;width:104%;height:104%;object-fit:cover;opacity:0;transition:opacity .9s ease}.p5-bg img.on{opacity:1}',
      '.p5-bg.mo img.on{animation:p5zoom 26s ease-out both}@keyframes p5zoom{to{transform:scale(1.07)}}',
      '.p5-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(8,12,18,.84),rgba(8,12,18,.32) 52%,transparent 76%),linear-gradient(0deg,rgba(6,9,14,.8),transparent 40%),linear-gradient(180deg,rgba(6,9,14,.55),transparent 22%)}',
      /* top-left / center / right status */
      '.p5-time{position:absolute;left:~30;top:~35;display:flex;align-items:center;gap:~13;font-size:~15;font-weight:600;letter-spacing:.02em}.p5-time svg{width:~16;height:~16;opacity:.95}',
      '.p5-pads{position:absolute;left:~636;top:~34;display:flex;gap:~9}.p5-pad{position:relative;width:~19;height:~19;opacity:.92}.p5-pad svg{width:100%;height:100%}.p5-pad i{position:absolute;right:~-3;bottom:~-5;font-size:~8;font-weight:700;line-height:1;font-style:normal}',
      '.p5-right{position:absolute;right:~21;top:~24;display:flex;align-items:center;gap:~20}',
      '.p5-ic{display:flex;align-items:center;gap:~5;font-size:~11;font-weight:700}.p5-ic svg{width:~16;height:~16}',
      '.p5-user{display:flex;align-items:center;gap:~9;cursor:pointer;padding:~3 ~6 ~3 ~3;border-radius:~24;transition:background .2s}.p5-user:hover,.p5-user.fx{background:rgba(255,255,255,.14)}',
      '.p5-av{position:relative;width:~34;height:~34;border-radius:50%;background:linear-gradient(145deg,#4a5670,#202636);display:grid;place-items:center;font-weight:700;font-size:~15;overflow:visible}',
      '.p5-av img{width:100%;height:100%;border-radius:50%;object-fit:cover}.p5-av b{position:absolute;right:~-1;bottom:~-1;width:~9;height:~9;border-radius:50%;background:#27c2b5;border:~1.5 solid #12161d}',
      '.p5-uname{font-size:~14;font-weight:700;line-height:1.1;max-width:~190;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.p5-lvl{display:flex;align-items:center;gap:~3;font-size:~10.5;font-weight:700;margin-top:~2;opacity:.9}.p5-lvl svg{width:~9;height:~9}',
      /* tabs */
      '.p5-key{position:absolute;top:~110;width:~22;height:~14;border:~1.5 solid rgba(255,255,255,.5);border-radius:~4;font-size:~8;font-weight:800;display:grid;place-items:center;opacity:.75;cursor:pointer}',
      '.p5-tabs{position:absolute;left:~128;top:~105;width:~446;height:~24;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,#000 84%,transparent);mask-image:linear-gradient(90deg,#000 84%,transparent)}',
      '.p5-tabs>div{display:flex;transition:transform .35s cubic-bezier(.2,.8,.2,1)}',
      '.p5-tab{flex:none;height:~24;padding:0 ~9;margin-right:~7;border-radius:~12;border:~2 solid transparent;font-size:~13;font-weight:700;letter-spacing:.07em;line-height:~20;white-space:nowrap;opacity:.92;transition:border-color .2s,opacity .2s}',
      '.p5-tab.on{border-color:#fff;opacity:1}.p5-tab:hover{opacity:1}',
      /* tile row */
      '.p5-row{position:absolute;left:0;top:~468;height:~172;display:flex;align-items:flex-start;gap:~16;transition:transform .45s cubic-bezier(.2,.8,.2,1);will-change:transform}',
      '.p5-tile{position:relative;flex:none;width:~' + tile + ';height:~' + tile + ';margin-top:~' + Math.round((big - tile) * 0.72) + ';border-radius:~4;overflow:hidden;background:#1a2030;cursor:pointer;transition:width .35s cubic-bezier(.2,.8,.2,1),height .35s cubic-bezier(.2,.8,.2,1),margin .35s cubic-bezier(.2,.8,.2,1),box-shadow .25s}',
      '.p5-tile img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}',
      '.p5-tile.f{width:~' + big + ';height:~' + big + ';margin-top:0;margin-right:~2;box-shadow:' + ring + '}',
      '.p5-tile .d{position:absolute;right:~8;bottom:~8;width:~15;height:~15;border-radius:50%;background:rgba(255,255,255,.9);box-shadow:inset 0 0 0 ~4.5 rgba(20,24,32,.6);opacity:.55}.p5-tile.f .d{opacity:1}',
      '.p5-tile .t{position:absolute;inset:auto 0 0 0;padding:~18 ~8 ~7;font-size:~11;font-weight:700;background:linear-gradient(0deg,rgba(0,0,0,.8),transparent);opacity:0}.p5-tile.noimg .t{opacity:1}',
      '.p5-plat{position:absolute;left:~128;top:~657;font-size:~13;font-weight:800;font-style:italic;letter-spacing:.05em;opacity:.55}',
      /* focused game info */
      '.p5-info{position:absolute;left:~128;top:~262;width:~460;opacity:0;transform:translateY(~10);transition:opacity .5s ease,transform .5s ease;pointer-events:none}.p5-info.on{opacity:1;transform:none}',
      '.p5-info h2{margin:0 0 ~8;font-size:~38;line-height:1.05;font-weight:700;letter-spacing:-.01em;text-shadow:0 ~2 ~18 rgba(0,0,0,.5)}',
      '.p5-chips{display:flex;gap:~8;margin-bottom:~10}.p5-chip{padding:~3 ~10;border-radius:~12;font-size:~11.5;font-weight:700;background:rgba(255,255,255,.16)}.p5-chip.g{background:#fff;color:#0a0d12}.p5-chip.s{background:#27c2b5;color:#04201d}',
      '.p5-info p{margin:0;font-size:~14.5;line-height:1.5;color:rgba(255,255,255,.82);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
      /* hints */
      '.p5-hints{position:absolute;right:~64;bottom:~21;display:flex;gap:~22;align-items:center}',
      '.p5-hint{display:flex;align-items:center;gap:~7;font-size:~11;font-weight:700;letter-spacing:.09em;opacity:.95;border-radius:~14;padding:~3 ~5;transition:background .2s}.p5-hint:hover{background:rgba(255,255,255,.14)}.p5-hint svg{width:~18;height:~18}',
      /* sheets */
      '.p5-scrim{position:absolute;inset:0;background:rgba(5,8,12,.55);opacity:0;pointer-events:none;transition:opacity .3s}.p5-scrim.on{opacity:1;pointer-events:auto}',
      '.p5-sheet{position:absolute;background:rgba(24,28,38,.9);-webkit-backdrop-filter:blur(~26px);backdrop-filter:blur(~26px);box-shadow:0 ~24 ~70 rgba(0,0,0,.6);opacity:0;pointer-events:none;transition:opacity .3s ease,transform .38s cubic-bezier(.2,.8,.2,1)}',
      '.p5-sheet.on{opacity:1;pointer-events:auto;transform:none}',
      '.p5-prof{top:0;right:0;bottom:0;width:~440;padding:~70 ~44 ~40;transform:translateX(~60);border-radius:~24 0 0 ~24}',
      '.p5-opt{left:50%;top:50%;width:~640;padding:~34 ~40 ~30;border-radius:~22;transform:translate(-50%,-47%)}.p5-opt.on{transform:translate(-50%,-50%)}',
      '.p5-sheet h3{margin:0 0 ~18;font-size:~21;font-weight:700}',
      '.p5-big{display:flex;flex-direction:column;align-items:center;text-align:center;margin-bottom:~22}',
      '.p5-big .av{position:relative;width:~104;height:~104;border-radius:50%;background:linear-gradient(145deg,#4a5670,#202636);display:grid;place-items:center;font-size:~44;font-weight:700;box-shadow:0 0 0 ~3 #fff,0 0 ~40 rgba(120,160,255,.35)}.p5-big .av img{width:100%;height:100%;border-radius:50%;object-fit:cover}',
      '.p5-big .av b{position:absolute;right:~4;bottom:~4;width:~16;height:~16;border-radius:50%;background:#27c2b5;border:~3 solid #20242f}',
      '.p5-big .nm{margin-top:~14;font-size:~24;font-weight:700}.p5-big .lv{display:flex;align-items:center;gap:~6;margin-top:~6;font-size:~13;font-weight:700;opacity:.9}.p5-big .lv svg{width:~14;height:~14}',
      '.p5-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:~10;margin-bottom:~18}.p5-stat{padding:~12 ~8;border-radius:~14;background:rgba(255,255,255,.08);text-align:center}.p5-stat b{display:block;font-size:~22}.p5-stat span{font-size:~10.5;font-weight:700;letter-spacing:.08em;opacity:.7}',
      '.p5-btn{display:flex;align-items:center;justify-content:center;width:100%;height:~46;margin-bottom:~10;border-radius:~23;font-size:~14;font-weight:700;background:rgba(255,255,255,.12);transition:background .15s,color .15s,transform .15s}',
      '.p5-btn:hover,.p5-btn.fx{background:#fff;color:#0a0d12;transform:scale(1.02)}.p5-btn.pri{background:' + BLUE + '}.p5-btn.pri:hover,.p5-btn.pri.fx{background:#fff}',
      '.p5-row2{display:flex;gap:~10}.p5-row2 .p5-btn{flex:1}',
      /* controls */
      '.p5-ctl{display:flex;align-items:center;justify-content:space-between;gap:~20;min-height:~54;padding:0 ~16;margin-bottom:~6;border-radius:~14;font-size:~14.5;font-weight:600;transition:background .15s,box-shadow .15s}',
      '.p5-ctl:hover,.p5-ctl.fx{background:rgba(255,255,255,.12);box-shadow:0 0 0 ~2 #fff inset}',
      '.p5-ctl small{display:block;font-size:~11.5;font-weight:500;opacity:.6;margin-top:~2}',
      '.p5-sw{position:relative;flex:none;width:~48;height:~26;border-radius:~13;background:rgba(255,255,255,.28);transition:background .2s}.p5-sw::after{content:"";position:absolute;left:~3;top:~3;width:~20;height:~20;border-radius:50%;background:#fff;transition:transform .2s}.p5-sw.on{background:' + BLUE + '}.p5-sw.on::after{transform:translateX(~22)}',
      '.p5-sl{flex:none;width:~220;display:flex;align-items:center;gap:~12}.p5-sl em{font-style:normal;width:~34;text-align:right;font-size:~13;opacity:.8}.p5-trk{position:relative;flex:1;height:~4;border-radius:~2;background:rgba(255,255,255,.28)}.p5-trk i{position:absolute;left:0;top:0;bottom:0;border-radius:~2;background:#fff}.p5-trk b{position:absolute;top:50%;width:~18;height:~18;margin:~-9 0 0 ~-9;border-radius:50%;background:#fff;box-shadow:0 0 ~12 rgba(255,255,255,.55)}',
      '.p5-seg{flex:none;display:flex;gap:~4;padding:~3;border-radius:~16;background:rgba(255,255,255,.1)}.p5-seg button{padding:~5 ~14;border-radius:~13;font-size:~12.5;font-weight:700;opacity:.8}.p5-seg button.on{background:#fff;color:#0a0d12;opacity:1}',
      '.p5-sel{flex:none;position:relative}.p5-sel>button{display:flex;align-items:center;gap:~8;padding:~7 ~14;border-radius:~16;background:rgba(255,255,255,.12);font-size:~13;font-weight:700}.p5-sel svg{width:~12;height:~12}',
      '.p5-sel ul{position:absolute;right:0;top:~38;min-width:~170;margin:0;padding:~6;list-style:none;border-radius:~14;background:rgba(36,41,54,.97);box-shadow:0 ~14 ~40 rgba(0,0,0,.6);display:none;z-index:3}.p5-sel.open ul{display:block}',
      '.p5-sel li{padding:~9 ~12;border-radius:~9;font-size:~13;font-weight:600;cursor:pointer}.p5-sel li:hover,.p5-sel li.on{background:#fff;color:#0a0d12}',
      '.p5-pg{flex:none;width:~220}.p5-pg .tr{height:~6;border-radius:~3;background:rgba(255,255,255,.22);overflow:hidden}.p5-pg .tr i{display:block;height:100%;background:linear-gradient(90deg,#27c2b5,#fff);border-radius:~3}.p5-pg span{display:block;margin-top:~5;font-size:~11.5;opacity:.75;text-align:right}',
      '@media (prefers-reduced-motion:reduce){#ps5 *{animation:none !important;transition:none !important}}'
    ].join('\n'));
  }

  function mount() {
    if (root) return;
    styleEl = document.createElement('style'); styleEl.id = 'ps5-css'; document.head.appendChild(styleEl);
    root = el('div'); root.id = 'ps5';
    root.innerHTML =
      '<div class="p5-bg"><img alt=""><img alt=""></div><div class="p5-shade" id="p5Dim"></div>' +
      '<div class="p5-time"><span id="p5Clock"></span>' + SVG.wifi + '</div>' +
      '<div class="p5-pads"><div class="p5-pad">' + SVG.pad + '<i>1</i></div><div class="p5-pad">' + SVG.pad + '<i>2</i></div></div>' +
      '<div class="p5-right"><div class="p5-ic">' + SVG.bell + '<span id="p5Sale"></span></div><div class="p5-ic">' + SVG.friends + '<span id="p5Wish"></span></div><div class="p5-ic" id="p5Plus">' + SVG.plus + '</div>' +
      '<div class="p5-user" id="p5User" data-act="profile"><div class="p5-av" id="p5Av"></div><div><div class="p5-uname" id="p5Name"></div><div class="p5-lvl">' + SVG.trophy + '<span id="p5Lvl"></span></div></div></div></div>' +
      '<div class="p5-key" style="left:' + 'calc(88 * var(--u))' + '" data-act="prevtab">L1</div><div class="p5-tabs"><div id="p5Tabs"></div></div><div class="p5-key" style="left:calc(580 * var(--u))" data-act="nexttab">R1</div>' +
      '<div class="p5-info" id="p5Info"></div><div class="p5-row" id="p5Row"></div><div class="p5-plat">PC</div>' +
      '<div class="p5-hints"><button class="p5-hint" data-act="options">' + SVG.opt + '<span>OPTIONS</span></button><button class="p5-hint" data-act="profile">' + SVG.tri + '<span>TOP MENU</span></button>' +
      '<button class="p5-hint" data-act="details">' + SVG.sq + '<span>DETAILS</span></button><button class="p5-hint" data-act="play">' + SVG.x + '<span>PLAY</span></button></div>' +
      '<div class="p5-scrim" id="p5Scrim" data-act="close"></div><div class="p5-sheet p5-prof" id="p5Prof"></div><div class="p5-sheet p5-opt" id="p5Opt"></div>';
    document.body.appendChild(root);
    root.addEventListener('click', onClick);
    root.addEventListener('mouseover', onOver);
    root.addEventListener('wheel', function (e) { if (S.panel) return; move((e.deltaY || e.deltaX) > 0 ? 1 : -1); e.preventDefault(); }, { passive: false });
  }

  function applyCss() { if (styleEl) styleEl.textContent = css(); var b = root.querySelector('.p5-bg'); b.classList.toggle('mo', !!cfg.motion); document.getElementById('p5Dim').style.boxShadow = 'inset 0 0 0 100vmax rgba(0,0,0,' + (Math.max(0, Math.min(70, Number(cfg.dim) || 0)) / 100) + ')'; layout(); }

  function renderStatus() {
    document.getElementById('p5Clock').textContent = clock();
    document.getElementById('p5Sale').textContent = saleCount();
    document.getElementById('p5Wish').textContent = wishCount();
    document.getElementById('p5Plus').style.opacity = ownedCount() ? 1 : .35;
    var u = user(), nm = String(u.name || 'STARLINE User');
    document.getElementById('p5Name').textContent = nm;
    document.getElementById('p5Lvl').textContent = ownedCount();
    document.getElementById('p5Av').innerHTML = (okUrl(u.avatar) ? '<img alt="" src="' + esc(okUrl(u.avatar)) + '">' : esc(nm.charAt(0).toUpperCase())) + '<b></b>';
  }

  function renderTabs() {
    document.getElementById('p5Tabs').innerHTML = S.tabs.map(function (t, i) { return '<button class="p5-tab' + (i === S.tab ? ' on' : '') + '" data-tab="' + i + '">' + esc(t.l) + '</button>'; }).join('');
    var act = document.querySelector('#p5Tabs .p5-tab.on');
    var off = act ? Math.max(0, act.offsetLeft - 120) : 0;      // keep the active tab in view
    document.getElementById('p5Tabs').style.transform = 'translateX(' + (-off) + 'px)';
  }

  function renderRow() {
    var row = document.getElementById('p5Row');
    row.innerHTML = S.list.map(function (c, i) {
      var im = tileImg(c);
      return '<div class="p5-tile' + (im ? '' : ' noimg') + '" data-i="' + i + '">' + (im ? '<img alt="" src="' + esc(im) + '">' : '') + (owned(c) ? '<i class="d"></i>' : '') + '<div class="t">' + esc(G()[c].title || c) + '</div></div>';
    }).join('');
    Array.prototype.forEach.call(row.querySelectorAll('img'), function (im) { im.onerror = function () { im.parentNode.classList.add('noimg'); im.remove(); }; });
    layout();
  }

  /* places the row so the focused tile sits at x = 128 (reference design) */
  function layout() {
    if (!root) return;
    var row = document.getElementById('p5Row'); if (!row) return;
    var tile = { small: 124, medium: 143, large: 164 }[cfg.tile] || 143;
    Array.prototype.forEach.call(row.children, function (t, i) { t.classList.toggle('f', i === S.idx); });
    row.style.transform = 'translateX(calc(' + (128 - S.idx * (tile + 16)) + ' * var(--u)))';
  }

  function setBg(code) {
    var u = art(code), imgs = root.querySelectorAll('.p5-bg img');
    if (!u) return;
    var next = imgs[S.bgOn ^ 1], cur = imgs[S.bgOn];
    if (cur.getAttribute('data-src') === u) return;
    var pre = new Image();
    pre.onload = function () { next.src = u; next.setAttribute('data-src', u); next.classList.add('on'); cur.classList.remove('on'); S.bgOn ^= 1; };
    pre.src = u;
  }

  function renderInfo() {
    var box = document.getElementById('p5Info'), c = S.list[S.idx];
    box.classList.remove('on'); clearTimeout(S.dwell);
    if (!c) { box.innerHTML = ''; return; }
    var g = G()[c], chips = '';
    if (owned(c)) chips += '<span class="p5-chip g">INSTALLED</span>'; else if (free(c)) chips += '<span class="p5-chip g">FREE</span>'; else chips += '<span class="p5-chip g">' + esc(price(c)) + '</span>';
    if (disc(c) > 0 && !owned(c)) chips += '<span class="p5-chip s">-' + disc(c) + '%</span>';
    (g.gen || []).slice(0, 2).forEach(function (x) { chips += '<span class="p5-chip">' + esc(x) + '</span>'; });
    box.innerHTML = '<h2>' + esc(g.title || c) + '</h2><div class="p5-chips">' + chips + '</div>' + (g.desc ? '<p>' + esc(g.desc) + '</p>' : '');
    S.dwell = setTimeout(function () { box.classList.add('on'); }, 700);
  }

  function focus(i) {
    if (!S.list.length) return;
    i = Math.max(0, Math.min(S.list.length - 1, i));
    var changed = i !== S.idx; S.idx = i;
    layout();
    if (changed || !root.getAttribute('data-ready')) { setBg(S.list[S.idx]); renderInfo(); }
  }
  function move(d) { focus(S.idx + d); }
  function setTab(i) {
    i = (i + S.tabs.length) % S.tabs.length; S.tab = i; S.idx = 0;
    filterList(); renderTabs(); renderRow(); setBg(S.list[0]); renderInfo();
  }

  function rebuild(force) {
    var sig = allCodes().join(',') + '|' + ownedCount() + '|' + saleCount();
    if (!force && sig === S.sig) return;
    S.sig = sig;
    var keep = (S.tabs[S.tab] || {}).k;
    S.tabs = buildTabs();
    S.tab = Math.max(0, S.tabs.map(function (t) { return t.k; }).indexOf(keep));
    filterList(); renderTabs(); renderRow(); renderStatus();
    if (S.list.length) { setBg(S.list[S.idx]); renderInfo(); }
    root.setAttribute('data-ready', '1');
  }

  /* ───────── sheets ───────── */
  function profileSheet() {
    var u = user(), nm = String(u.name || 'STARLINE User'), lv = ownedCount();
    var pct = Math.round(100 * lv / Math.max(1, allCodes().length));
    return '<div class="p5-big"><div class="av">' + (okUrl(u.avatar) ? '<img alt="" src="' + esc(okUrl(u.avatar)) + '">' : esc(nm.charAt(0).toUpperCase())) + '<b></b></div><div class="nm">' + esc(nm) + '</div><div class="lv">' + SVG.trophy + 'Level ' + lv + '</div></div>' +
      '<div class="p5-stats"><div class="p5-stat"><b>' + lv + '</b><span>OWNED</span></div><div class="p5-stat"><b>' + wishCount() + '</b><span>WISHLIST</span></div><div class="p5-stat"><b>' + saleCount() + '</b><span>ON SALE</span></div></div>' +
      '<button class="p5-btn pri" data-f data-act="fullprofile">View full profile</button>' +
      '<button class="p5-btn" data-f data-act="avatar">Change avatar</button>' +
      '<button class="p5-btn" data-f data-act="classic">Switch to classic UI</button>' +
      '<button class="p5-btn" data-f data-act="logout">Log out</button>' +
      '<button class="p5-btn" data-f data-act="close">Close</button>';
  }
  var RINGS = [['none', 'None'], ['white', 'White'], ['blue', 'PlayStation Blue'], ['gold', 'Gold']];
  function optSheet() {
    var tot = allCodes().length, own = ownedCount(), pct = Math.round(100 * own / Math.max(1, tot));
    var ringName = (RINGS.filter(function (r) { return r[0] === cfg.ring; })[0] || RINGS[0])[1];
    return '<h3>Quick settings</h3>' +
      '<div class="p5-ctl" data-f data-act="motion"><div>Background motion<small>Slow zoom on the game art</small></div><div class="p5-sw' + (cfg.motion ? ' on' : '') + '"></div></div>' +
      '<div class="p5-ctl" data-f data-slider="dim"><div>Background dimming<small>Use \u2190 \u2192 to adjust</small></div><div class="p5-sl"><div class="p5-trk"><i style="width:' + (cfg.dim / 70 * 100) + '%"></i><b style="left:' + (cfg.dim / 70 * 100) + '%"></b></div><em>' + Math.round(cfg.dim) + '%</em></div></div>' +
      '<div class="p5-ctl" data-f data-seg="tile"><div>Tile size</div><div class="p5-seg">' + ['small', 'medium', 'large'].map(function (k) { return '<button data-tile="' + k + '" class="' + (cfg.tile === k ? 'on' : '') + '">' + k.charAt(0).toUpperCase() + k.slice(1) + '</button>'; }).join('') + '</div></div>' +
      '<div class="p5-ctl" data-f data-act="ringmenu"><div>Focus highlight</div><div class="p5-sel' + (S.ringOpen ? ' open' : '') + '"><button>' + esc(ringName) + SVG.chev + '</button><ul>' + RINGS.map(function (r) { return '<li data-ring="' + r[0] + '" class="' + (cfg.ring === r[0] ? 'on' : '') + '">' + r[1] + '</li>'; }).join('') + '</ul></div></div>' +
      '<div class="p5-ctl"><div>Library<small>' + own + ' of ' + tot + ' games owned</small></div><div class="p5-pg"><div class="tr"><i style="width:' + pct + '%"></i></div><span>' + pct + '%</span></div></div>' +
      '<div class="p5-row2" style="margin-top:' + 'calc(14 * var(--u))' + '"><button class="p5-btn" data-f data-act="classic">Classic UI</button><button class="p5-btn pri" data-f data-act="close">Done</button></div>';
  }
  function openPanel(name) {
    closePanel(true);
    S.panel = name; S.pf = 0; S.ringOpen = false;
    var sheet = document.getElementById(name === 'prof' ? 'p5Prof' : 'p5Opt');
    sheet.innerHTML = name === 'prof' ? profileSheet() : optSheet();
    document.getElementById('p5Scrim').classList.add('on'); sheet.classList.add('on');
    pfocus(0);
  }
  function refreshOpt() { if (S.panel !== 'opt') return; var keep = S.pf; document.getElementById('p5Opt').innerHTML = optSheet(); pfocus(keep); }
  function closePanel(silent) {
    S.panel = ''; S.ringOpen = false;
    ['p5Prof', 'p5Opt'].forEach(function (id) { var s = document.getElementById(id); if (s) s.classList.remove('on'); });
    var sc = document.getElementById('p5Scrim'); if (sc) sc.classList.remove('on');
  }
  function pitems() { var s = document.getElementById(S.panel === 'prof' ? 'p5Prof' : 'p5Opt'); return s ? Array.prototype.slice.call(s.querySelectorAll('[data-f]')) : []; }
  function pfocus(i) {
    var it = pitems(); if (!it.length) return;
    S.pf = Math.max(0, Math.min(it.length - 1, i));
    it.forEach(function (e, k) { e.classList.toggle('fx', k === S.pf); });
  }
  function setCfg(k, v) {
    cfg[k] = v;
    try { apiRef.setConfig('settings.' + k, v); } catch (e) {}
    applyCss();
  }

  /* ───────── actions ───────── */
  function act(a, t) {
    var c = S.list[S.idx];
    switch (a) {
      case 'prevtab': setTab(S.tab - 1); break;
      case 'nexttab': setTab(S.tab + 1); break;
      case 'play': case 'details': if (c && typeof window.openDetail === 'function') window.openDetail(c); break;
      case 'profile': S.panel === 'prof' ? closePanel() : openPanel('prof'); break;
      case 'options': S.panel === 'opt' ? closePanel() : openPanel('opt'); break;
      case 'close': closePanel(); break;
      case 'classic': closePanel(); toggleClassic(true); break;
      case 'fullprofile': closePanel(); if (typeof window.showProfile === 'function') window.showProfile(); break;
      case 'avatar': closePanel(); if (typeof window.showProfile === 'function') window.showProfile(); setTimeout(function () { if (typeof window.pickAvatar === 'function') window.pickAvatar(); }, 250); break;
      case 'logout': closePanel(); if (typeof window.doLogout === 'function') window.doLogout(); break;
      case 'motion': setCfg('motion', !cfg.motion); refreshOpt(); break;
      case 'ringmenu': S.ringOpen = !S.ringOpen; refreshOpt(); break;
    }
  }
  function onClick(e) {
    var t = e.target;
    var tile = t.closest && t.closest('.p5-tile');
    if (tile) { var i = +tile.getAttribute('data-i'); if (i === S.idx) act('play'); else focus(i); return; }
    var tab = t.closest('.p5-tab'); if (tab) { setTab(+tab.getAttribute('data-tab')); return; }
    var li = t.closest('li[data-ring]'); if (li) { setCfg('ring', li.getAttribute('data-ring')); S.ringOpen = false; refreshOpt(); return; }
    var sg = t.closest('[data-tile]'); if (sg) { setCfg('tile', sg.getAttribute('data-tile')); renderRow(); refreshOpt(); return; }
    var sl = t.closest('[data-slider]'); if (sl && t.closest('.p5-trk')) { var r = t.closest('.p5-trk').getBoundingClientRect(); setCfg('dim', Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 70)); refreshOpt(); return; }
    var a = t.closest('[data-act]'); if (a) act(a.getAttribute('data-act'), a);
  }
  function onOver(e) {
    if (S.panel) { var f = e.target.closest && e.target.closest('[data-f]'); if (f) { var k = pitems().indexOf(f); if (k >= 0 && k !== S.pf) pfocus(k); } return; }
    var tile = e.target.closest && e.target.closest('.p5-tile'); if (tile) { var i = +tile.getAttribute('data-i'); if (i !== S.idx) focus(i); }
  }
  function panelKey(k) {
    var it = pitems(), cur = it[S.pf];
    if (k === 'ArrowDown') pfocus(S.pf + 1); else if (k === 'ArrowUp') pfocus(S.pf - 1);
    else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      var d = k === 'ArrowRight' ? 1 : -1;
      if (cur && cur.getAttribute('data-slider')) { setCfg('dim', Math.max(0, Math.min(70, Math.round(cfg.dim) + d * 5))); refreshOpt(); }
      else if (cur && cur.getAttribute('data-seg')) { var ks = ['small', 'medium', 'large']; var n = Math.max(0, Math.min(2, ks.indexOf(cfg.tile) + d)); setCfg('tile', ks[n]); renderRow(); refreshOpt(); }
      else if (cur && cur.getAttribute('data-act') === 'ringmenu') { var ids = RINGS.map(function (r) { return r[0]; }); setCfg('ring', ids[(ids.indexOf(cfg.ring) + d + ids.length) % ids.length]); refreshOpt(); }
    } else if (k === 'Enter' || k === ' ') { if (cur) cur.click(); }
  }
  function onKey(e) {
    if (e.ctrlKey && e.shiftKey && (e.key === 'P' || e.key === 'p')) { toggleClassic(); e.preventDefault(); return; }
    if (!root || !root.classList.contains('on')) return;
    var tg = e.target; if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
    if (document.documentElement.classList.contains('store-detail-open')) return;
    var k = e.key;
    if (S.panel) {
      if (k === 'Escape' || k === 'Backspace') closePanel(); else if (/^Arrow| |Enter/.test(k)) panelKey(k); else return;
      e.preventDefault(); return;
    }
    var map = { ArrowLeft: function () { move(-1); }, ArrowRight: function () { move(1); }, q: function () { act('prevtab'); }, Q: function () { act('prevtab'); }, e: function () { act('nexttab'); }, E: function () { act('nexttab'); },
      Enter: function () { act('play'); }, ' ': function () { act('play'); }, d: function () { act('details'); }, D: function () { act('details'); }, t: function () { act('profile'); }, T: function () { act('profile'); }, Backspace: function () { act('profile'); },
      o: function () { act('options'); }, O: function () { act('options'); }, Tab: function () { act('options'); }, Home: function () { focus(0); }, End: function () { focus(S.list.length - 1); } };
    if (map[k]) { map[k](); e.preventDefault(); }
  }

  /* gamepad (standard mapping): d-pad / stick, LB RB, X(0) play, Square(2) details, Triangle(3) top menu, Circle(1) back, Options(9) */
  function padLoop() {
    raf = requestAnimationFrame(padLoop);
    if (!root || !root.classList.contains('on') || document.documentElement.classList.contains('store-detail-open')) return;
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], p = null;
    for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { p = pads[i]; break; }
    if (!p) return;
    var now = Date.now(), b = p.buttons, ax = p.axes || [];
    function down(n) { return b[n] && b[n].pressed; }
    function edge(name, v, rep) { var s = S.pad[name] || { v: false, t: 0 }; var fire = v && (!s.v || (rep && now - s.t > 190)); if (fire) s.t = now; s.v = v; S.pad[name] = s; return fire; }
    var L = down(14) || ax[0] < -.55, R = down(15) || ax[0] > .55, Up = down(12) || ax[1] < -.55, Dn = down(13) || ax[1] > .55;
    if (S.panel) {
      if (edge('u', Up, true)) panelKey('ArrowUp'); if (edge('d', Dn, true)) panelKey('ArrowDown'); if (edge('l', L, true)) panelKey('ArrowLeft'); if (edge('r', R, true)) panelKey('ArrowRight');
      if (edge('x', down(0))) panelKey('Enter'); if (edge('c', down(1))) closePanel(); return;
    }
    if (edge('l', L, true)) move(-1); if (edge('r', R, true)) move(1);
    if (edge('lb', down(4))) act('prevtab'); if (edge('rb', down(5))) act('nexttab');
    if (edge('x', down(0))) act('play'); if (edge('sq', down(2))) act('details'); if (edge('tr', down(3))) act('profile'); if (edge('op', down(9))) act('options');
  }

  /* ───────── visibility: show only on the store page, hide in classic mode ───────── */
  function storeVisible() { var s = document.getElementById('storePage'); return !!s && !s.hidden; }
  function sync() {
    if (!root) return;
    var on = cfg.enabled && !classic && storeVisible();
    if (on && !root.classList.contains('on')) { rebuild(true); root.classList.add('on'); }
    if (!on && root.classList.contains('on')) { root.classList.remove('on'); closePanel(); }
    if (on) { renderStatus(); rebuild(false); }
    document.documentElement.classList.toggle('ps5-on', on);
  }
  function toggleClassic(force) {
    classic = force === true ? true : !classic;
    if (apiRef) apiRef.toast(classic ? 'Classic UI (Ctrl+Shift+P to return to the PS5 menu)' : 'PS5 menu');
    sync();
  }

  /* ═══════════════════════ LOGIN SIDE (serialised, self-contained) ═══════════════════════ */
  function loginMain(LOGIN_DATA, CFG) {
    'use strict';
    var doc = document, body = doc.body, card = doc.querySelector('.right');
    if (!body || !card || body.getAttribute('data-login-style')) return;
    body.setAttribute('data-login-style', CFG.id);
    var stage = card.parentNode;
    function el(t, c, h) { var e = doc.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
    function ok(u) { u = String(u || ''); return /^https?:\/\//i.test(u) || /^data:image\//i.test(u) ? u : ''; }
    var snap = null; try { snap = JSON.parse(localStorage.getItem(CFG.dataKey) || 'null'); } catch (e) {}
    var arts = ((snap && snap.games) || []).map(function (g) { return ok(g.poster); }).filter(Boolean).slice(0, 8);
    if (!arts.length) { var d = LOGIN_DATA || {}; arts = (d.order || []).slice(0, 8).map(function (c) { var e = d.games[c], cv = (e.covers || [])[0] || e.img; return ok(cv); }).filter(Boolean); }
    stage.style.position = 'relative'; stage.style.overflow = 'hidden';
    var bg = el('div', 'pl-bg'), imgs = [];
    arts.forEach(function (u) { var im = new Image(); im.alt = ''; im.src = u; imgs.push(im); bg.appendChild(im); });
    stage.insertBefore(el('div', 'pl-shade'), stage.firstChild); stage.insertBefore(bg, stage.firstChild);
    var cur = 0; function go(n) { if (!imgs.length) return; cur = (n + imgs.length) % imgs.length; imgs.forEach(function (im, i) { im.classList.toggle('on', i === cur); }); }
    go(0); if (imgs.length > 1) (function loop() { setTimeout(function () { if (!bg.isConnected) return; go(cur + 1); loop(); }, 9000); })();
    var tm = el('div', 'pl-time', '<span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2.5 9a15 15 0 0 1 19 0"/><path d="M5.5 12.5a10.5 10.5 0 0 1 13 0"/><path d="M8.7 16a6 6 0 0 1 6.600 0"/><circle cx="12" cy="19.300" r="1.200" fill="currentColor"/></svg>');
    function tick() { if (!tm.isConnected) return; var d = new Date(); tm.firstChild.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); setTimeout(tick, 15000); }
    var hints = el('div', 'pl-hints');
    hints.innerHTML = '<button type="button" data-t="s"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/></svg><span>SIGN IN</span></button><button type="button" data-t="u"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 7l4.300 7.300H7.700z"/></svg><span>CREATE ACCOUNT</span></button>';
    hints.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var t = doc.getElementById(b.getAttribute('data-t') === 's' ? 'mbtn' : 'accSwBtn'); if (t) t.click(); });
    stage.appendChild(tm); stage.appendChild(hints);
    tick();
    var st = doc.createElement('style'); st.id = 'slSplitCss';
    var S = 'body[data-login-style] ';
    st.textContent = [
      '.lg-stage{background:#0a0d12 !important}',
      '.pl-bg,.pl-shade{position:absolute;inset:0}.pl-bg img{position:absolute;inset:-3%;width:106%;height:106%;object-fit:cover;opacity:0;filter:blur(7px) saturate(1.05);transition:opacity 1.6s ease}.pl-bg img.on{opacity:1;animation:plz 26s ease-out both}@keyframes plz{to{transform:scale(1.07)}}',
      '.pl-shade{z-index:1;background:radial-gradient(ellipse at center,rgba(8,12,18,.35),rgba(6,9,14,.88) 80%),linear-gradient(180deg,rgba(6,9,14,.5),transparent 25%,rgba(6,9,14,.7))}',
      '.pl-time{position:absolute;z-index:2;left:30px;top:30px;display:flex;align-items:center;gap:13px;font:600 15px "Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;color:#fff}.pl-time svg{width:16px;height:16px}',
      '.pl-hints{position:absolute;z-index:2;right:44px;bottom:26px;display:flex;gap:22px}.pl-hints button{display:flex;align-items:center;gap:7px;padding:4px 8px;border-radius:14px;border:0;background:none;color:#fff;font:700 11px "Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;letter-spacing:.09em;cursor:pointer}.pl-hints button:hover{background:rgba(255,255,255,.15)}.pl-hints svg{width:18px;height:18px}',
      S + '.lg-deco,' + S + '.right::before{display:none}',
      S + '.right{z-index:2;width:400px;padding:0;border:0 !important;border-radius:0 !important;background:none !important;box-shadow:none !important;backdrop-filter:none;clip-path:none;overflow:visible;color:#fff;--lg-fg:#fff;--lg-fg2:rgba(255,255,255,.78);--lg-fg3:rgba(255,255,255,.55);--lg-field:rgba(255,255,255,.12);--lg-field-hi:rgba(255,255,255,.2);--lg-btn-line:rgba(255,255,255,.3)}',
      S + '.lg-logo{align-self:center;display:grid;place-items:center;width:112px;height:112px;margin-bottom:18px;border-radius:50%;color:#fff;background:linear-gradient(145deg,#4a5670,#202636);box-shadow:0 0 0 3px #fff,0 0 46px rgba(120,160,255,.4)}',
      S + '.lg-logo svg{width:54px;height:54px;color:#fff}',
      S + '.lg-title{font:700 26px "Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;letter-spacing:.02em;margin:0 0 4px;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.5)}',
      S + '.right .form-title{display:block;text-align:center;margin:0 0 3px;font-size:14px;font-weight:600;color:rgba(255,255,255,.85)}',
      S + '.form-hint{font-size:12.5px;color:rgba(255,255,255,.6);margin-bottom:20px}',
      S + '.right .key-input{height:50px;border-radius:25px;font-size:15px;font-weight:600;color:#fff;background:rgba(255,255,255,.12);border:2px solid transparent;box-shadow:none;backdrop-filter:blur(10px)}',
      S + '.right .key-input::placeholder{color:rgba(255,255,255,.5)}',
      S + '.right .key-input:focus{background:rgba(255,255,255,.2);border-color:#fff;box-shadow:0 0 0 5px rgba(255,255,255,.16)}',
      S + '.right .bg-switch span{background:rgba(255,255,255,.28);border-radius:13px}' + S + '.right .bg-switch span::after{background:#fff}' + S + '.right .bg-switch input:checked + span{background:#0070d1}',
      S + '.right .rem-row{font-size:13px;font-weight:600;color:rgba(255,255,255,.85)}',
      S + '.right .act-btn{height:50px;border:0;border-radius:25px;color:#0a0d12 !important;background:#fff;font-weight:700;font-size:15px;box-shadow:0 8px 30px rgba(0,0,0,.4);transition:transform .15s}',
      S + '.right .act-btn:hover:not(:disabled){transform:scale(1.03);background:#fff}' + S + '.right .act-btn.loading{width:50px}' + S + '.right .act-btn .sp{border-color:rgba(10,13,18,.25);border-top-color:#0a0d12}',
      S + '.foot-btn{border-radius:50%;background:rgba(255,255,255,.14);border:0;color:#fff}' + S + '.foot-btn.grow{border-radius:22px}' + S + '.foot-btn:hover{background:#fff;color:#0a0d12}',
      S + '.lg-switch{color:rgba(255,255,255,.6)}' + S + '.lg-switch button{color:#fff;font-weight:700}',
      '@media (prefers-reduced-motion:reduce){.pl-bg img{animation:none}}'
    ].join('\n');
    (doc.head || doc.documentElement).appendChild(st);
  }

  /* dashboard side snapshot for the login backdrop */
  function snapshot() {
    var codes = allCodes(), out = [];
    codes.forEach(function (c) { if (out.length < 8 && art(c)) out.push({ code: c, title: String(G()[c].title || c).slice(0, 120), poster: art(c) }); });
    if (out.length) { try { localStorage.setItem(DATA, JSON.stringify({ t: Date.now(), games: out })); } catch (e) {} }
  }
  function installLogin() {
    var all = {}; try { all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
    Object.keys(all).forEach(function (k) { if (k.indexOf('login-') === 0) delete all[k]; });
    all[LOGIN_ID] = '(' + loginMain.toString() + ')(LOGIN_DATA,' + JSON.stringify({ id: LOGIN_ID, dataKey: DATA }) + ');';
    localStorage.setItem(KEY, JSON.stringify(all));
  }
  function uninstallLogin() {
    try { var all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; delete all[LOGIN_ID]; if (Object.keys(all).length) localStorage.setItem(KEY, JSON.stringify(all)); else localStorage.removeItem(KEY); } catch (e) {}
  }

  function load(api) { Object.keys(DEF).forEach(function (k) { var v = api.getConfig('settings.' + k, DEF[k]); cfg[k] = typeof DEF[k] === 'boolean' ? !!v : v; }); cfg.dim = Number(cfg.dim) || 0; }

  function start(api) {
    apiRef = api; load(api);
    mount(); applyCss();
    document.addEventListener('keydown', onKey, true);
    raf = requestAnimationFrame(padLoop);
    var sp = document.getElementById('storePage');
    if (sp && window.MutationObserver) { mo = new MutationObserver(sync); mo.observe(sp, { attributes: true, attributeFilter: ['hidden'] }); }
    timers.push(setInterval(sync, 1000));
    window.addEventListener('resize', layout);
    sync();
  }
  function stop() {
    document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', layout);
    if (raf) cancelAnimationFrame(raf); raf = 0; if (mo) { mo.disconnect(); mo = null; }
    timers.forEach(clearInterval); timers = []; clearTimeout(S.dwell);
    if (root) { root.remove(); root = null; } if (styleEl) { styleEl.remove(); styleEl = null; }
    document.documentElement.classList.remove('ps5-on'); classic = false;
  }

  return {
    id: ID, name: 'PS5 Menu', version: '1.0.0',
    description: 'PlayStation 5 home screen for the store (tabs, focus-grow tile row, hint bar), profile sheet, quick-settings controls and a PS5-style login page.',
    permissions: ['storage', 'ui'],
    activate: function (api) {
      start(api);
      try { snapshot(); if (cfg.loginStyle) installLogin(); else uninstallLogin(); } catch (e) {}
      api.addSettings({
        title: 'PS5 Menu',
        fields: [
          { key: 'enabled', type: 'switch', label: 'Use the PS5 menu (off = classic UI)', default: DEF.enabled },
          { key: 'tile', type: 'select', label: 'Tile size', default: DEF.tile, options: [{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }] },
          { key: 'ring', type: 'select', label: 'Focus highlight', default: DEF.ring, options: RINGS.map(function (r) { return { value: r[0], label: r[1] }; }) },
          { key: 'dim', type: 'number', label: 'Background dimming (%)', default: DEF.dim, min: 0, max: 70 },
          { key: 'motion', type: 'switch', label: 'Slow zoom on background art', default: DEF.motion },
          { key: 'loginStyle', type: 'switch', label: 'PS5-style login page', default: DEF.loginStyle }
        ]
      });
      api.on('settings-changed', function () {
        load(api); applyCss(); renderRow(); sync();
        try { snapshot(); if (cfg.loginStyle) installLogin(); else uninstallLogin(); } catch (e) {}
      });
      api.setInterval(function () { try { snapshot(); } catch (e) {} }, 600000);
    },
    deactivate: function () { stop(); uninstallLogin(); }
  };
})();
return plugin;
