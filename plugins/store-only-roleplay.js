/**
 * STARLINE plugin: Only Roleplay Store
 *
 * Rebuilds the store as the "Only Roleplay" Tebex landing page (as in the Behance screenshots), driven by your games:
 *   announcement bar -> nav pills + online counter -> full-bleed hero (solid + OUTLINED title, white / outlined pills)
 *   -> FEATURED: four hover-expanding tier cards (vertical title -> big horizontal title, corner flares, price, + button)
 *   -> art strip with white title box -> ALL GAMES price ladder (rising columns, popular + best-value highlights, BUY pills)
 *   -> LIBRARY grid -> "how it works" white banner (01 / 02 / 03) -> support card -> footer.
 *   LOGIN: the same hero look (announcement bar, brand, huge solid + outlined headline, pill form).
 * Palette: #0D0D0E, Sunset Bloom #EC4494 -> #ECA044, Rhino #3D466A, Snow White. Fonts: Big Shoulders Display + Manrope
 * (loaded from Google Fonts when online, otherwise Bahnschrift Condensed / Arial Narrow / Impact).
 * The overlay shows on the store page only; the detail page, profile, admin and dialogs stay in the app (restyled by the
 * palette). Ctrl+Shift+P switches between this store and the classic one. Login needs the ui.txt login hook.
 */
const plugin = (function () {
  var ID = 'only-roleplay', LOGIN_ID = 'login-only-roleplay', KEY = 'starline.loginjs.v1', DATA = 'starline.logincard.v1';
  var DEF = { enabled: true, rotate: true, fonts: true, ladder: true, steps: true, loginStyle: true };
  var FONT_URL = 'https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;800;900&family=Manrope:wght@400;500;700&display=swap';
  var GRAD = 'linear-gradient(90deg,#ec4494,#eca044)';
  var FLARES = ['#ec4494', '#ffffff', '#eca044', '#7c5cff'];

  function isVideo(u) { return /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(String(u || '')); }
  function okUrl(u) { u = String(u || ''); return /^https?:\/\//i.test(u) || /^data:image\//i.test(u) ? u : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function U(css) { return css.replace(/~(-?\d*\.?\d+)(px)?/g, 'calc($1 * var(--u))'); }   // ~100 = 100 design px at 1586 wide

  /* ═════════ app data helpers (all guarded: the app globals may be missing) ═════════ */
  function G() { return window.GAMES || {}; }
  function codes() {
    var o = (window.ORDER && window.ORDER.length) ? window.ORDER : Object.keys(G());
    return o.filter(function (c) { return G()[c]; });
  }
  function featured() {
    var f = (window.HERO_ORDER && window.HERO_ORDER.length) ? window.HERO_ORDER.filter(function (c) { return G()[c]; }) : [];
    return f.length ? f : codes().slice(0, 6);
  }
  function owned(c) { try { return typeof hasLic === 'function' ? !!hasLic(c) : false; } catch (e) { return false; } }
  function disc(c) { try { return typeof discOf === 'function' ? discOf(c) : 0; } catch (e) { return 0; } }
  function free(c) { try { return typeof isFreeGame === 'function' ? !!isFreeGame(c) : false; } catch (e) { return false; } }
  function priceTxt(c) { try { return typeof fmtPrice === 'function' ? fmtPrice(c) : ''; } catch (e) { return ''; } }
  function priceNum(c) {
    try { if (typeof priceFor === 'function') { var n = Number(priceFor(c)); if (isFinite(n)) return n; } } catch (e) {}
    var m = String(priceTxt(c)).replace(/[^0-9.]/g, ''); return m ? parseFloat(m) : 0;
  }
  function art(c) {
    var g = G()[c] || {}, cv = (g.covers || []).filter(function (u) { return u && !isVideo(u); });
    return okUrl(g.poster) || okUrl(cv[0]) || okUrl(g.img) || '';
  }
  function title(c) { var g = G()[c] || {}; return String(g.title || g.short || c); }
  function pub(c) { var g = G()[c] || {}; return String(g.pub || g.dev || ''); }
  function genres(c) { return ((G()[c] || {}).gen || []).map(function (x) { return String(x).trim(); }).filter(Boolean); }
  function user() { return window.USER || {}; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function pt(c) { return owned(c) ? 'OWNED' : free(c) ? 'FREE' : esc(priceTxt(c)); }

  /* ═════════ global palette CSS (applies to the whole app: detail page, profile, dialogs ...) ═════════ */
  function globalCss(c) {
    var o = [];
    o.push('html,html[data-theme="dark"],html[data-theme="light"]{color-scheme:dark;--accent:#ec4494;--accent-2:#f2706c;--accent-3:#eca044;--accent-glow:rgba(236,68,148,.5);--accent-soft:rgba(236,68,148,.14);--ok:#34d399;--warn:#eca044;--err:#ff5a6a;' +
      '--radius-sm:10px;--radius:14px;--radius-lg:22px;--radius-xl:28px;--radius-full:999px;--bg:#0d0d0e;--bg-2:#121214;--bg-rgb:13,13,14;--surface:rgba(255,255,255,.05);--surface-2:rgba(255,255,255,.08);--surface-3:rgba(255,255,255,.12);--surface-solid:#141416;' +
      '--text:#fff;--text-2:rgba(255,255,255,.74);--text-3:rgba(255,255,255,.46);--border:rgba(255,255,255,.1);--border-2:rgba(255,255,255,.24);--overlay:rgba(8,8,10,.8);' +
      '--font:"Manrope","Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;--font-display:"Big Shoulders Display","Bahnschrift Condensed","Arial Narrow",Impact,sans-serif}');
    o.push('body{background:#0d0d0e;font-family:var(--font)}::selection{background:#ec4494;color:#fff}');
    o.push('::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#ec4494,#eca044);border-radius:8px}::-webkit-scrollbar-track{background:transparent}');
    o.push('.btn,.btn-secondary,.btn-ghost,.foot-btn{border-radius:999px;font-family:var(--font-display);font-weight:800;letter-spacing:.04em;text-transform:uppercase}');
    o.push('.btn-secondary,.btn-ghost{background:transparent !important;border:1px solid rgba(255,255,255,.3) !important}.btn-secondary:hover{background:rgba(255,255,255,.1) !important;border-color:#fff !important}');
    o.push('.btn-primary,.act-btn{border:0 !important;border-radius:999px;color:#fff !important;background:' + GRAD + ' !important;box-shadow:0 8px 26px rgba(236,68,148,.32)}.btn-primary:hover{filter:brightness(1.1)}');
    o.push('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),.ui-input,.key-input{border-radius:999px;background:rgba(255,255,255,.06) !important;border:1px solid rgba(255,255,255,.2);color:#fff}input:focus,.key-input:focus{border-color:#ec4494 !important;box-shadow:0 0 0 3px rgba(236,68,148,.22) !important}');
    o.push('.bg-switch input:checked + span{background:' + GRAD + '}.progress-fill,.upd-bar i{background:' + GRAD + ' !important}');
    o.push('.modal,.req-modal,.cm-card,.ct-card,.renew-card,.faq,.ui-card,.ui-pop,.ctx-menu,.genre-pop,.lang-pop{border-radius:24px !important;border:1px solid rgba(255,255,255,.12) !important;background:#141416 !important}');
    o.push('.sec-title,.detail-hero-title,.hero-title{font-family:var(--font-display);text-transform:uppercase;font-weight:900}');
    return o.join('\n');
  }

  /* ═════════ overlay CSS ═════════ */
  function overlayCss() {
    var D = 'var(--font-display)';
    return U([
      '#or{position:fixed;inset:0;z-index:90;overflow-y:auto;overflow-x:hidden;background:#0d0d0e;color:#fff;font-family:"Manrope","Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;--u:calc(min(100vw,1780px) / 1586);--d:' + D.replace('var(--font-display)', '"Big Shoulders Display","Bahnschrift Condensed","Arial Narrow",Impact,sans-serif') + ';display:none}',
      '#or.on{display:block}#or *{box-sizing:border-box}#or button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}',
      '#or::-webkit-scrollbar{width:8px}#or::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#ec4494,#eca044);border-radius:8px}',
      '#or .d{font-family:var(--d);text-transform:uppercase}',
      /* announcement + nav */
      '.or-ann{position:relative;height:~50;display:flex;align-items:center;justify-content:center;background:linear-gradient(90deg,#b38bd9,#e6a8c8 50%,#b38bd9);color:#3d466a;font:700 ~14px var(--d);letter-spacing:.1em;text-transform:uppercase;overflow:hidden;z-index:6}',
      '.or-ann svg{position:absolute;top:0;height:100%;width:~230;fill:#2e2257;opacity:.9}.or-ann svg.l{left:0}.or-ann svg.r{right:0;transform:scaleX(-1)}',
      '.or-hero{position:relative;height:~900;overflow:hidden}',
      '.or-bg{position:absolute;inset:0}.or-bg img{position:absolute;inset:-2%;width:104%;height:104%;object-fit:cover;opacity:0;transition:opacity 1s ease;filter:saturate(1.15) contrast(1.05)}.or-bg img.on{opacity:1;animation:orz 28s ease-out both}@keyframes orz{to{transform:scale(1.06)}}',
      '.or-haze{position:absolute;inset:0;background:linear-gradient(180deg,rgba(150,100,210,.5) 0%,rgba(120,70,160,.28) 34%,rgba(13,13,14,.6) 72%,#0d0d0e 100%),linear-gradient(90deg,rgba(13,13,14,.4),transparent 40%,transparent 60%,rgba(13,13,14,.4))}',
      '.or-nav{position:absolute;left:~80;right:~80;top:~46;display:flex;align-items:center;justify-content:space-between;z-index:5}',
      '.or-brand{display:flex;align-items:center;gap:~14;cursor:pointer}.or-logo{width:~50;height:~50;border-radius:50%;display:grid;place-items:center;background:' + GRAD + ';box-shadow:0 ~6 ~24 rgba(236,68,148,.5)}.or-logo svg{width:~26;height:~26;fill:#fff}',
      '.or-brand b{display:block;font:800 ~20px/1 var(--d);letter-spacing:.04em;text-transform:uppercase}.or-brand small{display:block;margin-top:~3;font-size:~11;letter-spacing:.12em;opacity:.7}.or-brand i{width:1px;height:~34;background:rgba(255,255,255,.35)}',
      '.or-pills{display:flex;gap:~12;position:absolute;left:50%;transform:translateX(-50%)}',
      '.or-pill{height:~38;padding:0 ~24;border-radius:~19;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);backdrop-filter:blur(10px);font:800 ~15px/~36px var(--d);letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.85);transition:background .2s,border-color .2s,color .2s,box-shadow .2s}',
      '.or-pill:hover{border-color:#fff;color:#fff}.or-pill.on{border-color:transparent;background:' + GRAD + ';color:#fff;box-shadow:0 ~6 ~26 rgba(236,68,148,.45)}',
      '.or-right{display:flex;align-items:center;gap:~16}.or-online{display:flex;align-items:center;gap:~8;font:800 ~20px var(--d)}.or-online i{width:~8;height:~8;border-radius:50%;background:#34d399;box-shadow:0 0 ~10px #34d399}.or-online span{font-size:~14;opacity:.65;letter-spacing:.06em}',
      '.or-ic{width:~38;height:~38;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);display:grid;place-items:center}.or-ic svg{width:~16;height:~16;fill:none;stroke:#fff;stroke-width:2}',
      '.or-hbody{position:absolute;left:0;right:0;top:~282;text-align:center;z-index:4;padding:0 ~60}',
      '.or-h1{font:900 ~150px/.9 var(--d);text-transform:uppercase;letter-spacing:0;text-shadow:0 ~10 ~50 rgba(0,0,0,.3);white-space:nowrap}.or-h1 .o{color:transparent;-webkit-text-stroke:~3px #fff;text-shadow:none}.or-h1.l2{margin-top:~6;background:linear-gradient(180deg,#fff,rgba(255,255,255,.72));-webkit-background-clip:text;background-clip:text;color:transparent}',
      '.or-sub{max-width:~620;margin:~30px auto 0;font-size:~18;line-height:1.55;color:rgba(255,255,255,.86);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.or-cta{display:flex;justify-content:center;gap:~14;margin-top:~34}',
      '.or-btn{height:~54;padding:0 ~32;border-radius:~27;font:900 ~19px/~52px var(--d);letter-spacing:.04em;text-transform:uppercase;border:1px solid rgba(255,255,255,.4);background:rgba(13,13,14,.45);backdrop-filter:blur(8px);transition:transform .15s,box-shadow .2s,background .2s}',
      '.or-btn.w{background:#fff;color:#0d0d0e;border-color:#fff;box-shadow:0 ~8 ~34 rgba(255,255,255,.2)}.or-btn:hover{transform:translateY(-2px)}.or-btn.g{background:' + GRAD + ';border-color:transparent;box-shadow:0 ~8 ~34 rgba(236,68,148,.5)}',
      '.or-dots{position:absolute;left:0;right:0;bottom:~44;display:flex;justify-content:center;gap:~8;z-index:4}.or-dots button{width:~34;height:~5;border-radius:~3;background:rgba(255,255,255,.35);transition:all .3s}.or-dots button.on{width:~54;background:' + GRAD + '}',
      /* sections */
      '.or-sec{position:relative;max-width:~1366;margin:0 auto;padding:~70 0 ~20}',
      '.or-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:~30}.or-hd h2{margin:0;position:relative;display:inline-block;font:900 ~118px/.95 var(--d);text-transform:uppercase}.or-hd p{margin:~14px 0 0;max-width:~500;font-size:~17;line-height:1.55;color:rgba(255,255,255,.62)}',
      '.or-dt{position:absolute;right:~-34;top:~-6;display:grid;grid-template-columns:repeat(2,~9);gap:~3}.or-dt b{width:~9;height:~9;border-radius:50%;background:#ec4494}.or-dt b:nth-child(2){background:#f2706c}.or-dt b:nth-child(3){background:#eca044}.or-dt b:nth-child(4){background:#ec4494;opacity:.6}',
      '.or-fil{display:flex;gap:~10;margin-top:~30}.or-fil button{height:~34;padding:0 ~22;border-radius:~17;border:1px solid rgba(255,255,255,.28);font:800 ~15px/~32px var(--d);letter-spacing:.05em;text-transform:uppercase;color:rgba(255,255,255,.8);transition:all .2s}.or-fil button:hover{border-color:#fff;color:#fff}.or-fil button.on{background:#fff;color:#0d0d0e;border-color:#fff}',
      /* tier cards */
      '.or-tiers{display:flex;gap:~17;height:~610;margin-top:~40}',
      '.or-tier{--fl:#ec4494;position:relative;flex:0 0 ~227;overflow:hidden;border-radius:~24;border:1px solid rgba(255,255,255,.12);background:#121214;cursor:pointer;transition:flex-basis .6s cubic-bezier(.2,.8,.2,1),border-color .3s,box-shadow .3s;isolation:isolate}',
      '.or-tier.on{flex-basis:~632;border-color:rgba(255,255,255,.24);box-shadow:0 ~24 ~70 rgba(0,0,0,.55)}',
      '.or-tier .bg{position:absolute;inset:0;z-index:-2}.or-tier .bg img{width:100%;height:100%;object-fit:cover;transition:transform .8s ease}.or-tier.on .bg img{transform:scale(1.05)}',
      '.or-tier .sh{position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,rgba(13,13,14,.97) 0%,rgba(13,13,14,.78) 30%,rgba(13,13,14,.08) 62%,rgba(13,13,14,.28))}',
      '.or-tier::before,.or-tier::after{content:"";position:absolute;right:0;width:~110;height:~120;pointer-events:none;mix-blend-mode:screen}.or-tier::before{top:0;background:linear-gradient(225deg,var(--fl),transparent 55%);clip-path:polygon(35% 0,100% 0,100% 65%);opacity:.95}.or-tier::after{bottom:~150;background:linear-gradient(315deg,var(--fl),transparent 55%);clip-path:polygon(100% 35%,100% 100%,35% 100%);opacity:.6}',
      '.or-chips{position:absolute;left:~18;top:~20;display:flex;gap:~8;z-index:2}.or-chip{height:~28;padding:0 ~13;border-radius:~14;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.1);backdrop-filter:blur(8px);font:800 ~13px/~26px var(--d);letter-spacing:.07em;text-transform:uppercase;white-space:nowrap}.or-chip.w{background:#fff;color:#0d0d0e;border-color:#fff}',
      '.or-tier .vt{position:absolute;left:~20;bottom:~150;max-height:~400;margin:0;writing-mode:vertical-rl;transform:rotate(180deg);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:900 var(--vs,~104px)/.9 var(--d);text-transform:uppercase;transition:opacity .35s}',
      '.or-tier .ht{position:absolute;left:~26;bottom:~176;right:~20;margin:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:900 var(--hs,~210px)/.86 var(--d);text-transform:uppercase;opacity:0;transform:translateY(~16);transition:opacity .45s .12s,transform .45s .12s}',
      '.or-tier.on .vt{opacity:0}.or-tier.on .ht{opacity:1;transform:none}',
      '.or-meta{position:absolute;left:~26;right:~26;bottom:~92;display:flex;justify-content:space-between;align-items:flex-end;gap:~16;opacity:0;transition:opacity .4s .15s}.or-tier.on .or-meta{opacity:1}',
      '.or-meta small{display:block;font-size:~14;color:rgba(255,255,255,.62)}.or-meta b{display:block;margin-top:~3;font-size:~19;font-weight:700}.or-meta .r{text-align:right}',
      '.or-foot{position:absolute;left:~22;right:~22;bottom:~24;display:flex;align-items:center;justify-content:space-between;gap:~12;padding-top:~16;border-top:1px solid rgba(255,255,255,.16)}',
      '.or-tier:not(.on) .or-meta{display:none}.or-pr{font:900 ~38px/1 var(--d);letter-spacing:.01em}.or-pr.f{color:#34d399}',
      '.or-plus{width:~44;height:~44;border-radius:50%;border:1px solid rgba(255,255,255,.45);display:grid;place-items:center;font-size:~26;font-weight:300;transition:background .2s}.or-plus:hover{background:#fff;color:#0d0d0e}.or-tier.on .or-plus{display:none}',
      '.or-acts{display:none;gap:~12}.or-tier.on .or-acts{display:flex}',
      '.or-acts .or-btn{height:~46;padding:0 ~26;font-size:~17;line-height:~44px}',
      '.or-hint{margin-top:~26;font-size:~14;color:rgba(255,255,255,.4)}.or-pg{display:flex;gap:~10;margin-top:~20}.or-pg button{width:~38;height:~38;border-radius:50%;border:1px solid rgba(255,255,255,.3);font-size:~18}.or-pg button:hover{background:#fff;color:#0d0d0e}',
      /* art strip */
      '.or-strip{position:relative;height:~430;margin-top:~90;overflow:hidden}.or-strip img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(1.1)}.or-strip::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0d0d0e,transparent 25%,transparent 65%,#0d0d0e)}',
      '.or-sw{position:absolute;left:max(~100px,calc((100% - ~1366px) / 2));top:~130;width:~540;z-index:2}.or-sw h3{margin:0;padding:~16 ~18 ~12;background:#fff;color:#0d0d0e;font:900 ~54px/.95 var(--d);text-transform:uppercase}.or-sw p{margin:0;padding:~16 ~18 ~20;background:#0d0d0e;font-size:~15;line-height:1.55;color:rgba(255,255,255,.85)}',
      /* ladder */
      '.or-lad{position:relative;display:grid;grid-template-columns:repeat(8,1fr);gap:~14;align-items:end;margin-top:~50;padding-top:~40}',
      '.or-lad::before{content:"";position:absolute;left:0;right:0;top:~118;bottom:~64;background:repeating-linear-gradient(180deg,rgba(255,255,255,.1) 0 1px,transparent 1px ~130);pointer-events:none}',
      '.or-lc{display:flex;flex-direction:column;justify-content:flex-end;position:relative}.or-lbl{height:~22;font:800 ~14px var(--d);letter-spacing:.08em;text-transform:uppercase}.or-lbl.o{color:#eca044}.or-lbl.p{color:#ec4494}',
      '.or-col{position:relative;height:calc(var(--h) * var(--u));padding:~18 ~16;border-radius:~22;border:1px solid rgba(255,255,255,.12);background:linear-gradient(180deg,#1b1b1e,#131315);overflow:hidden;display:flex;flex-direction:column;cursor:pointer;transition:transform .25s,border-color .25s}',
      '.or-col:hover{transform:translateY(~-6);border-color:rgba(255,255,255,.35)}',
      '.or-col .bn{align-self:flex-start;height:~22;padding:0 ~10;border-radius:~11;border:1px solid rgba(255,255,255,.3);font:800 ~12px/~20px var(--d);letter-spacing:.05em;background:rgba(255,255,255,.06)}',
      '.or-col .nm{margin-top:~14;font:900 ~34px/.95 var(--d);text-transform:uppercase;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}.or-col .gn{margin-top:~6;font:700 ~12px var(--d);letter-spacing:.08em;color:rgba(255,255,255,.55);text-transform:uppercase}',
      '.or-col .pr{margin-top:auto;font:900 ~30px/1 var(--d)}.or-col .pb{margin-top:~4;font:700 ~12px var(--d);letter-spacing:.08em;color:rgba(255,255,255,.55);text-transform:uppercase}',
      '.or-col.pop{background:linear-gradient(180deg,#5a3d12,#2c1e0b);border-color:rgba(236,160,68,.6);box-shadow:0 0 ~40 rgba(236,160,68,.25)}',
      '.or-col.best{background:' + GRAD.replace('90deg', '165deg') + ';border-color:transparent;box-shadow:0 ~10 ~60 rgba(236,68,148,.45)}.or-col.best .im{position:absolute;inset:0;z-index:0;opacity:.55;mix-blend-mode:luminosity}.or-col.best .im img{width:100%;height:100%;object-fit:cover}.or-col.best>*:not(.im){position:relative;z-index:1}.or-col.best .bn{background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.5)}',
      '.or-buy{margin-top:~12;height:~40;border-radius:~20;border:1px solid rgba(255,255,255,.35);font:900 ~15px/~38px var(--d);letter-spacing:.06em;text-transform:uppercase;transition:all .2s}.or-buy:hover{background:#fff;color:#0d0d0e}.or-buy.w{background:#fff;color:#0d0d0e}.or-buy.g{background:' + GRAD + ';border-color:transparent;box-shadow:0 ~6 ~24 rgba(236,68,148,.5)}',
      '.or-sec .or-lock{position:absolute;right:0;top:~96;display:flex;gap:~8;align-items:center;height:~30;padding:0 ~14;border-radius:~15;border:1px solid rgba(255,255,255,.2);font:700 ~12px var(--d);letter-spacing:.08em;color:rgba(255,255,255,.55);text-transform:uppercase}',
      /* library grid */
      '.or-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(~210px,1fr));gap:~18;margin-top:~40}',
      '.or-gc{position:relative;aspect-ratio:4 / 5;border-radius:~20;overflow:hidden;border:1px solid rgba(255,255,255,.1);cursor:pointer;background:#121214;transition:transform .25s,border-color .25s,box-shadow .25s}.or-gc:hover{transform:translateY(~-6);border-color:rgba(255,255,255,.35);box-shadow:0 ~16 ~44 rgba(0,0,0,.5)}',
      '.or-gc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.or-gc::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(13,13,14,.95),transparent 55%)}',
      '.or-gc div{position:absolute;left:~16;right:~16;bottom:~14;z-index:2}.or-gc b{display:block;font:900 ~28px/.95 var(--d);text-transform:uppercase;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.or-gc span{display:flex;justify-content:space-between;margin-top:~6;font:800 ~17px var(--d)}.or-gc span i{font-style:normal;color:#ec4494}',
      /* steps banner */
      '.or-steps{position:relative;max-width:~1366;margin:~90px auto 0;border-radius:~28;background:#f6f6f6;color:#0d0d0e;overflow:hidden;display:grid;grid-template-columns:~470px 1fr;min-height:~310}',
      '.or-steps .l{position:relative;padding:~24 ~30}.or-steps .l img{position:absolute;right:0;bottom:0;height:100%;width:~340;object-fit:cover;-webkit-mask-image:linear-gradient(90deg,transparent,#000 45%);mask-image:linear-gradient(90deg,transparent,#000 45%)}',
      '.or-steps h3{position:relative;margin:0;font:900 ~64px/.9 var(--d);text-transform:uppercase}.or-steps .l p{position:relative;margin:~10px 0 0;font-size:~13;color:#555}.or-steps .l button{position:absolute;left:~30;bottom:~24;height:~44;padding:0 ~28;border-radius:~22;background:#0d0d0e;color:#fff;font:900 ~16px var(--d);letter-spacing:.05em;text-transform:uppercase;z-index:2}',
      '.or-st{display:grid;grid-template-columns:repeat(3,1fr);gap:~24;padding:~40 ~40 ~30 0}.or-st>div{border-top:2px solid #ddd;padding-top:~22}.or-st>div:first-child{border-top-color:#ec4494}',
      '.or-st em{display:block;font:900 ~118px/.9 var(--d);font-style:normal;color:#d9d9d9}.or-st>div:first-child em{color:#ec4494}',
      '.or-st h4{margin:~22px 0 ~10;font:900 ~30px/1 var(--d);text-transform:uppercase}.or-st p{margin:0;font-size:~14.5;line-height:1.55;color:#555}',
      /* support + footer */
      '.or-sup{position:relative;max-width:~1366;margin:~28px auto 0;height:~270;border-radius:~28;background:#141416;border:1px solid rgba(255,255,255,.08);overflow:hidden;display:flex;align-items:center;padding:0 ~44}',
      '.or-sup .im{position:absolute;right:0;top:0;bottom:0;width:~520;-webkit-mask-image:linear-gradient(270deg,#000 40%,transparent);mask-image:linear-gradient(270deg,#000 40%,transparent)}.or-sup .im img{width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.1)}.or-sup .im::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 70% 70%,rgba(236,68,148,.5),transparent 60%)}',
      '.or-sup h3{position:relative;margin:0;font:900 ~92px/.88 var(--d);text-transform:uppercase;max-width:~520}.or-sup .t{position:relative;margin-left:~50;max-width:~330}.or-sup .t p{margin:0 0 ~20;font-size:~15;line-height:1.55;color:rgba(255,255,255,.7)}',
      '.or-foot2{max-width:~1366;margin:~70px auto 0;padding:~36 0 ~44;border-top:1px solid rgba(255,255,255,.1);display:flex;align-items:center;justify-content:space-between}.or-foot2 nav{display:flex;gap:~28}.or-foot2 nav button{font:800 ~16px var(--d);letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.55)}.or-foot2 nav button:hover{color:#fff}',
      '.or-copy{max-width:~1366;margin:0 auto;padding:0 0 ~34;font-size:~13;color:rgba(255,255,255,.4)}',
      '.or-bl{position:absolute;pointer-events:none;border-radius:50%;filter:blur(~60px);z-index:0}',
      '@media (prefers-reduced-motion:reduce){#or *{animation:none !important;transition:none !important}}'
    ].join('\n'));
  }

  /* ═════════ overlay DOM ═════════ */
  var root = null, styleEl = null, cssHandle = null, fontLink = null, mo = null, timers = [], cfg = {}, apiRef = null, classic = false;
  var S = { f: 'all', page: 0, hero: 0, bgOn: 0, sig: '', open: 0 };
  var LOGO = '<svg viewBox="0 0 64 64"><path d="M32 6l7 19 19 7-19 7-7 19-7-19-19-7 19-7z"/></svg>';
  var LEAF = '<svg viewBox="0 0 230 50"><path d="M0 0C50 4 90 18 125 50 80 42 40 34 0 28z"/><path d="M0 0C30 14 62 20 96 24 62 30 30 22 0 14z" opacity=".7"/></svg>';

  function pool() {
    var all = codes(), f = featured(), rest = all.filter(function (c) { return f.indexOf(c) < 0; });
    var p = f.concat(rest);
    if (S.f === 'sale') p = p.filter(function (c) { return disc(c) > 0; });
    if (S.f === 'owned') p = p.filter(owned);
    return p;
  }
  function tierHtml(c, i, on) {
    var tt = title(c).toUpperCase(), n = tt.length;
    var vs = n <= 6 ? 104 : n <= 9 ? 82 : n <= 13 ? 62 : 48, hs = n <= 5 ? 210 : n <= 8 ? 150 : n <= 12 ? 104 : 74;
    var g = genres(c), chips = '<span class="or-chip">GAME ' + pad2(S.page * 4 + i + 1) + '</span>' + (disc(c) > 0 ? '<span class="or-chip w">-' + disc(c) + '%</span>' : owned(c) ? '<span class="or-chip w">OWNED</span>' : '');
    return '<article class="or-tier' + (on ? ' on' : '') + '" data-c="' + esc(c) + '" style="--fl:' + FLARES[i % 4] + ';--vs:calc(' + vs + ' * var(--u));--hs:calc(' + hs + ' * var(--u))">' +
      '<div class="bg">' + (art(c) ? '<img alt="" src="' + esc(art(c)) + '">' : '') + '</div><div class="sh"></div><div class="or-chips">' + chips + '</div>' +
      '<h3 class="vt">' + esc(tt) + '</h3><h3 class="ht">' + esc(tt) + '</h3>' +
      '<div class="or-meta"><div><small>' + (pub(c) ? 'Publisher' : 'Game') + '</small><b>' + esc(pub(c) || title(c)) + '</b></div><div class="r"><small>' + esc(g.slice(0, 2).join(' / ')) + '</small><small>' + (owned(c) ? 'In your library' : 'Instant activation') + '</small></div></div>' +
      '<div class="or-foot"><span class="or-pr' + (free(c) ? ' f' : '') + '">' + pt(c) + '</span><button class="or-plus" data-open>+</button><div class="or-acts"><button class="or-btn" data-open>DETAILS</button><button class="or-btn g" data-open>' + (owned(c) ? 'LAUNCH' : 'BUY NOW') + '</button></div></div></article>';
  }
  function tiersHtml() {
    var p = pool(), pages = Math.max(1, Math.ceil(p.length / 4));
    if (S.page >= pages) S.page = 0;
    var list = p.slice(S.page * 4, S.page * 4 + 4); S.open = Math.min(S.open, Math.max(0, list.length - 1));
    return '<div class="or-tiers" id="orTiers">' + (list.length ? list.map(function (c, i) { return tierHtml(c, i, i === S.open); }).join('') : '<div style="margin:auto;opacity:.5">Nothing here yet.</div>') + '</div>' +
      '<div class="or-hint">Hover a game to open it.</div>' + (pages > 1 ? '<div class="or-pg"><button data-pg="-1">&#8249;</button><button data-pg="1">&#8250;</button></div>' : '');
  }
  function ladderHtml() {
    var list = codes().slice().sort(function (a, b) { return priceNum(a) - priceNum(b); });
    if (list.length > 8) { var step = list.length / 8, pick = []; for (var k = 0; k < 8; k++) pick.push(list[Math.min(list.length - 1, Math.floor(k * step))]); list = pick; }
    var popI = -1; list.forEach(function (c, i) { if (popI < 0 && disc(c) > 0 && i < list.length - 1 && i > 0) popI = i; }); if (popI < 0 && list.length > 3) popI = 3;
    var cols = list.map(function (c, i) {
      var best = i === list.length - 1 && list.length > 1, pop = i === popI, h = 150 + i * 30 + (best ? 30 : 0), g = genres(c);
      return '<div class="or-lc" data-c="' + esc(c) + '"><div class="or-lbl ' + (best ? 'p' : 'o') + '">' + (best ? 'BEST VALUE' : pop ? 'POPULAR' : '') + '</div>' +
        '<div class="or-col' + (best ? ' best' : pop ? ' pop' : '') + '" style="--h:' + h + '" data-open>' + (best && art(c) ? '<div class="im"><img alt="" src="' + esc(art(c)) + '"></div>' : '') +
        '<span class="bn">' + (disc(c) > 0 ? '-' + disc(c) + '%' : esc((g[0] || 'GAME').toUpperCase())) + '</span><div class="nm">' + esc(title(c)) + '</div><div class="gn">' + esc(g.slice(0, 2).join(' / ')) + '</div>' +
        '<div class="pr">' + pt(c) + '</div><div class="pb">' + esc(pub(c)) + '</div></div>' +
        '<button class="or-buy' + (best ? ' g' : pop ? ' w' : '') + '" data-open>' + (owned(c) ? 'LAUNCH' : 'BUY') + '</button></div>';
    }).join('');
    return '<section class="or-sec" id="orLadder"><div class="or-hd"><div><h2>ALL GAMES<i class="or-dt"><b></b><b></b><b></b><b></b></i></h2><p>The price shown is what you pay. The higher the column, the bigger the game.</p></div></div><div class="or-lock">&#128274; Secure checkout</div><div class="or-lad">' + cols + '</div></section>';
  }
  function gridHtml() {
    return '<section class="or-sec" id="orAll"><div class="or-hd"><div><h2>LIBRARY<i class="or-dt"><b></b><b></b><b></b><b></b></i></h2><p>Every game in the store.</p></div></div><div class="or-grid">' +
      codes().slice(0, 150).map(function (c) { return '<div class="or-gc" data-c="' + esc(c) + '" data-open>' + (art(c) ? '<img alt="" loading="lazy" src="' + esc(art(c)) + '">' : '') + '<div><b>' + esc(title(c)) + '</b><span>' + pt(c) + (disc(c) > 0 ? '<i>-' + disc(c) + '%</i>' : '') + '</span></div></div>'; }).join('') + '</div></section>';
  }
  function build() {
    var f = featured(), n = codes().length, u = user(), nm = String(u.name || 'LOGIN');
    var stripArt = art(f[1] || f[0] || codes()[0]), supArt = art(f[2] || f[0] || codes()[0]), stepArt = art(f[0] || codes()[0]);
    root.innerHTML =
      '<div class="or-ann">' + LEAF.replace('<svg', '<svg class="l"') + '<span id="orAnn"></span>' + LEAF.replace('<svg', '<svg class="r"') + '</div>' +
      '<section class="or-hero" id="orTop"><div class="or-bg"><img alt=""><img alt=""></div><div class="or-haze"></div>' +
      '<div class="or-nav"><div class="or-brand" data-go="top"><span class="or-logo">' + LOGO + '</span><i></i><span><b>STARLINE</b><small>STORE</small></span></div>' +
      '<div class="or-pills"><button class="or-pill on" data-go="top">HOME</button><button class="or-pill" data-go="feat">GAMES</button><button class="or-pill" data-go="lad">DEALS</button><button class="or-pill" data-go="comm">COMMUNITY</button></div>' +
      '<div class="or-right"><div class="or-online"><i></i>' + n + '<span>GAMES</span></div><button class="or-ic" data-go="prof" title="Profile"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/></svg></button><button class="or-pill" data-go="prof" id="orUser">' + esc(nm.toUpperCase()) + '</button></div></div>' +
      '<div class="or-hbody" id="orHB"></div><div class="or-dots" id="orDots"></div></section>' +
      '<section class="or-sec" id="orFeat"><div class="or-hd"><div><h2>FEATURED<i class="or-dt"><b></b><b></b><b></b><b></b></i></h2><p>Hand-picked games. Each one opens to show its details.</p></div>' +
      '<div class="or-fil" id="orFil"><button data-f="all">ALL GAMES</button><button data-f="sale">ON SALE</button><button data-f="owned">OWNED</button></div></div><div id="orTW">' + tiersHtml() + '</div></section>' +
      '<section class="or-strip">' + (stripArt ? '<img alt="" src="' + esc(stripArt) + '">' : '') + '<div class="or-sw"><h3>EVERY GAME STARTS WITH ONE CLICK.</h3><p>Pick a game, activate your license and launch right away. Everything is active as soon as you buy.</p></div></section>' +
      (cfg.ladder ? ladderHtml() : '') + gridHtml() +
      (cfg.steps ? '<section class="or-steps"><div class="l">' + (stepArt ? '<img alt="" src="' + esc(stepArt) + '">' : '') + '<h3>HOW IT<br>WORKS</h3><p>Three steps from store to game.</p><button data-go="lad">BROWSE GAMES</button></div><div class="or-st">' +
        '<div><em>01</em><h4>PICK A GAME</h4><p>Choose a game from the store and pay securely.</p></div><div><em>02</em><h4>GET YOUR LICENSE</h4><p>Your license is added to your account right after the purchase.</p></div><div><em>03</em><h4>LAUNCH AND PLAY</h4><p>Open the game page and press launch. It is active instantly.</p></div></div></section>' : '') +
      '<section class="or-sup">' + (supArt ? '<div class="im"><img alt="" src="' + esc(supArt) + '"></div>' : '') + '<h3>QUESTIONS ABOUT A GAME?</h3><div class="t"><p>Our community helps you out, whether it is about a purchase, activation or a game.</p><button class="or-btn w" data-go="comm">OPEN COMMUNITY</button></div></section>' +
      '<footer class="or-foot2"><div class="or-brand" data-go="top"><span class="or-logo">' + LOGO + '</span><i></i><span><b>STARLINE</b><small>STORE</small></span></div><nav><button data-go="top">HOME</button><button data-go="feat">GAMES</button><button data-go="prof">PROFILE</button><button data-go="comm">COMMUNITY</button></nav></footer>' +
      '<div class="or-copy">&copy; ' + new Date().getFullYear() + ' STARLINE. Not affiliated with the game publishers.</div>' +
      '<i class="or-bl" style="right:-90px;top:760px;width:320px;height:320px;background:rgba(52,211,92,.4)"></i><i class="or-bl" style="left:-110px;top:1500px;width:300px;height:300px;background:rgba(236,160,68,.35)"></i>';
    document.getElementById('orAnn').textContent = n + ' GAMES AVAILABLE · INSTANT ACTIVATION';
    document.getElementById('orFil').querySelector('[data-f="' + S.f + '"]').classList.add('on');
    heroDots(); heroShow(S.hero, true);
    Array.prototype.forEach.call(root.querySelectorAll('img'), function (im) { im.onerror = function () { im.style.visibility = 'hidden'; }; });
  }
  function heroList() { var f = featured(); return f.length ? f : codes(); }
  function heroDots() {
    var h = heroList().slice(0, 6);
    document.getElementById('orDots').innerHTML = h.map(function (c, i) { return '<button data-h="' + i + '" class="' + (i === S.hero ? 'on' : '') + '"></button>'; }).join('');
  }
  function heroShow(i, force) {
    var list = heroList().slice(0, 6); if (!list.length) return;
    i = (i + list.length) % list.length; if (i === S.hero && !force && root.getAttribute('data-hr')) return;
    S.hero = i; root.setAttribute('data-hr', '1');
    var c = list[i], words = title(c).toUpperCase().split(/\s+/), first = words.shift(), rest = words.join(' ');
    var l2 = (pub(c) || genres(c)[0] || 'FEATURED GAME').toUpperCase();
    document.getElementById('orHB').innerHTML = '<div class="or-h1">' + esc(first) + (rest ? ' <span class="o">' + esc(rest) + '</span>' : '') + '</div><div class="or-h1 l2">' + esc(l2) + '</div>' +
      '<div class="or-sub">' + esc((G()[c] || {}).desc || '') + '</div><div class="or-cta"><button class="or-btn w" data-hopen="' + esc(c) + '">' + (owned(c) ? 'LAUNCH GAME' : 'VIEW GAME') + '</button><button class="or-btn" data-go="lad">ALL GAMES</button></div>';
    var u = art(c), imgs = root.querySelectorAll('.or-bg img'), cur = imgs[S.bgOn], nx = imgs[S.bgOn ^ 1];
    if (u && cur.getAttribute('data-src') !== u) { var pre = new Image(); pre.onload = function () { nx.src = u; nx.setAttribute('data-src', u); nx.classList.add('on'); cur.classList.remove('on'); S.bgOn ^= 1; }; pre.src = u; }
    Array.prototype.forEach.call(root.querySelectorAll('#orDots button'), function (b, k) { b.classList.toggle('on', k === i); });
  }

  function go(t) {
    var map = { top: '#orTop', feat: '#orFeat', lad: cfg.ladder ? '#orLadder' : '#orAll' };
    if (t === 'comm') { if (typeof window.showCommunity === 'function') window.showCommunity(); return; }
    if (t === 'prof') { if (typeof window.showProfile === 'function') window.showProfile(); return; }
    var el = root.querySelector(map[t]); if (el) root.scrollTo({ top: el.offsetTop - (t === 'top' ? 0 : 20), behavior: 'smooth' });
    Array.prototype.forEach.call(root.querySelectorAll('.or-pills .or-pill'), function (b) { b.classList.toggle('on', b.getAttribute('data-go') === t); });
  }
  function openGame(c) { if (c && typeof window.openDetail === 'function') window.openDetail(c); }
  function onClick(e) {
    var t = e.target, el;
    if ((el = t.closest('[data-go]'))) { go(el.getAttribute('data-go')); return; }
    if ((el = t.closest('[data-hopen]'))) { openGame(el.getAttribute('data-hopen')); return; }
    if ((el = t.closest('[data-h]'))) { heroShow(+el.getAttribute('data-h'), true); resetRotate(); return; }
    if ((el = t.closest('[data-f]'))) { S.f = el.getAttribute('data-f'); S.page = 0; S.open = 0; document.getElementById('orTW').innerHTML = tiersHtml(); Array.prototype.forEach.call(document.querySelectorAll('#orFil button'), function (b) { b.classList.toggle('on', b === el); }); return; }
    if ((el = t.closest('[data-pg]'))) { var pages = Math.max(1, Math.ceil(pool().length / 4)); S.page = (S.page + (+el.getAttribute('data-pg')) + pages) % pages; S.open = 0; document.getElementById('orTW').innerHTML = tiersHtml(); return; }
    var tier = t.closest('.or-tier');
    if (tier) { if (t.closest('[data-open]') || tier.classList.contains('on')) openGame(tier.getAttribute('data-c')); else setOpen(tier); return; }
    var oc = t.closest('[data-c]'); if (oc && t.closest('[data-open]')) openGame(oc.getAttribute('data-c'));
  }
  function setOpen(tier) {
    var all = root.querySelectorAll('.or-tier'); Array.prototype.forEach.call(all, function (x, i) { var on = x === tier; x.classList.toggle('on', on); if (on) S.open = i; });
  }
  function onOver(e) { var tier = e.target.closest && e.target.closest('.or-tier'); if (tier && !tier.classList.contains('on')) setOpen(tier); }

  function resetRotate() { timers.filter(function (t) { return t.rot; }).forEach(function (t) { clearInterval(t.id); }); timers = timers.filter(function (t) { return !t.rot; }); if (cfg.rotate) timers.push({ rot: 1, id: setInterval(function () { if (root && root.classList.contains('on')) heroShow(S.hero + 1); }, 8000) }); }

  function storeVisible() { var s = document.getElementById('storePage'); return !!s && !s.hidden; }
  function sync() {
    if (!root) return;
    var on = cfg.enabled && !classic && storeVisible();
    if (on && !root.classList.contains('on')) { rebuild(true); root.classList.add('on'); }
    if (!on && root.classList.contains('on')) root.classList.remove('on');
    if (on) rebuild(false);
    document.documentElement.classList.toggle('or-on', on);
  }
  function rebuild(force) {
    var sig = codes().join(',') + '|' + codes().filter(owned).length + '|' + (user().name || '') + '|' + cfg.ladder + cfg.steps;
    if (!force && sig === S.sig) return;
    var top = root.scrollTop; S.sig = sig; build(); root.scrollTop = top;
  }
  function toggleClassic() { classic = !classic; try { apiRef.toast(classic ? 'Classic store (Ctrl+Shift+P to return)' : 'Only Roleplay store'); } catch (e) {} sync(); }
  function onKey(e) { if (e.ctrlKey && e.shiftKey && (e.key === 'P' || e.key === 'p')) { toggleClassic(); e.preventDefault(); } }

  function loadFonts(on) {
    if (fontLink) { fontLink.remove(); fontLink = null; }
    if (!on || document.getElementById('or-fonts')) return;
    fontLink = document.createElement('link'); fontLink.rel = 'stylesheet'; fontLink.id = 'or-fonts'; fontLink.href = FONT_URL; document.head.appendChild(fontLink);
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
    if (CFG.fonts && !doc.getElementById('or-fonts')) { var lk = el('link'); lk.rel = 'stylesheet'; lk.id = 'or-fonts'; lk.href = CFG.fontUrl; (doc.head || doc.documentElement).appendChild(lk); }
    var snap = null; try { snap = JSON.parse(localStorage.getItem(CFG.dataKey) || 'null'); } catch (e) {}
    var arts = ((snap && snap.games) || []).map(function (g) { return ok(g.poster); }).filter(Boolean).slice(0, 8);
    var n = (snap && snap.n) || arts.length;
    if (!arts.length) { var d = LOGIN_DATA || {}; arts = (d.order || []).slice(0, 8).map(function (c) { var e = d.games[c]; return ok((e.covers || [])[0] || e.img); }).filter(Boolean); n = n || arts.length; }
    stage.style.position = 'relative'; stage.style.overflow = 'hidden';
    var bg = el('div', 'or-bg'), imgs = [];
    arts.forEach(function (u) { var im = new Image(); im.alt = ''; im.src = u; imgs.push(im); bg.appendChild(im); });
    var cur = 0; function go(k) { if (!imgs.length) return; cur = (k + imgs.length) % imgs.length; imgs.forEach(function (im, i) { im.classList.toggle('on', i === cur); }); }
    go(0); if (imgs.length > 1) (function loop() { setTimeout(function () { if (!bg.isConnected) return; go(cur + 1); loop(); }, 8000); })();
    stage.insertBefore(el('div', 'or-haze'), stage.firstChild); stage.insertBefore(bg, stage.firstChild);
    var leaf = '<svg viewBox="0 0 230 50"><path d="M0 0C50 4 90 18 125 50 80 42 40 34 0 28z"/></svg>';
    stage.appendChild(el('div', 'or-ann', leaf.replace('<svg', '<svg class="l"') + '<span>' + n + ' GAMES AVAILABLE \u00b7 INSTANT ACTIVATION</span>' + leaf.replace('<svg', '<svg class="r"')));
    stage.appendChild(el('div', 'or-top', '<div class="or-brand"><span class="or-logo"><svg viewBox="0 0 64 64"><path d="M32 6l7 19 19 7-19 7-7 19-7-19-19-7 19-7z"/></svg></span><i></i><span><b>STARLINE</b><small>STORE</small></span></div><div class="or-online"><i></i>' + n + ' <span>GAMES</span></div>'));
    card.insertBefore(el('div', 'or-head', '<div class="h">YOUR <span class="o">GAMES</span></div><div class="h l2">ONE LAUNCHER</div>'), card.firstChild);
    var st = doc.createElement('style'); st.id = 'slSplitCss'; var S = 'body[data-login-style] ';
    st.textContent = [
      ':root{--or-d:"Big Shoulders Display","Bahnschrift Condensed","Arial Narrow",Impact,sans-serif;--or-g:linear-gradient(90deg,#ec4494,#eca044)}',
      '.lg-stage{background:#0d0d0e !important}',
      '.or-bg,.or-haze{position:absolute;inset:0}.or-bg img{position:absolute;inset:-2%;width:104%;height:104%;object-fit:cover;opacity:0;filter:saturate(1.15) contrast(1.05);transition:opacity 1.2s ease}.or-bg img.on{opacity:1;animation:orz 26s ease-out both}@keyframes orz{to{transform:scale(1.06)}}',
      '.or-haze{z-index:1;background:linear-gradient(180deg,rgba(150,100,210,.5),rgba(120,70,160,.3) 36%,rgba(13,13,14,.78) 72%,#0d0d0e)}',
      '.or-ann{position:absolute;z-index:3;left:0;right:0;top:0;height:40px;display:flex;align-items:center;justify-content:center;background:linear-gradient(90deg,#b38bd9,#e6a8c8 50%,#b38bd9);color:#3d466a;font:700 12px var(--or-d);letter-spacing:.1em;text-transform:uppercase;overflow:hidden}.or-ann svg{position:absolute;top:0;height:100%;width:150px;fill:#2e2257}.or-ann svg.l{left:0}.or-ann svg.r{right:0;transform:scaleX(-1)}',
      '.or-top{position:absolute;z-index:3;left:44px;right:44px;top:62px;display:flex;align-items:center;justify-content:space-between;color:#fff}',
      '.or-brand{display:flex;align-items:center;gap:12px}.or-logo{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--or-g);box-shadow:0 6px 22px rgba(236,68,148,.5)}.or-logo svg{width:22px;height:22px;fill:#fff}.or-brand b{display:block;font:800 18px/1 var(--or-d);letter-spacing:.04em;text-transform:uppercase}.or-brand small{display:block;margin-top:3px;font:600 10px sans-serif;letter-spacing:.12em;opacity:.7}.or-brand i{width:1px;height:30px;background:rgba(255,255,255,.35)}',
      '.or-online{display:flex;align-items:center;gap:7px;font:800 18px var(--or-d)}.or-online i{width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 10px #34d399}.or-online span{font-size:13px;opacity:.65}',
      S + '.lg-deco,' + S + '.right::before,' + S + '.lg-title,' + S + '.lg-logo,' + S + '.form-title,' + S + '.form-hint{display:none}',
      S + '.right{z-index:3;width:440px;padding:0;margin-top:46px;border:0 !important;border-radius:0 !important;background:none !important;box-shadow:none !important;backdrop-filter:none;clip-path:none;overflow:visible;color:#fff;--lg-fg:#fff;--lg-fg2:rgba(255,255,255,.8);--lg-fg3:rgba(255,255,255,.55);--lg-field:rgba(255,255,255,.08);--lg-field-hi:rgba(255,255,255,.14);--lg-btn-line:rgba(255,255,255,.28)}',
      '.or-head{text-align:center;margin:0 0 18px;white-space:nowrap}.or-head .h{font:900 96px/.88 var(--or-d);text-transform:uppercase;text-shadow:0 8px 44px rgba(0,0,0,.35)}.or-head .o{color:transparent;-webkit-text-stroke:3px #fff;text-shadow:none}.or-head .l2{margin-top:2px;background:linear-gradient(180deg,#fff,rgba(255,255,255,.72));-webkit-background-clip:text;background-clip:text;color:transparent}',
      S + '.right .key-input{height:50px;border-radius:999px;font-size:15px;font-weight:600;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.3);backdrop-filter:blur(10px);box-shadow:none}',
      S + '.right .key-input::placeholder{color:rgba(255,255,255,.5)}',
      S + '.right .key-input:focus{border-color:#ec4494;background:rgba(255,255,255,.14);box-shadow:0 0 0 4px rgba(236,68,148,.25)}',
      S + '.right .bg-switch input:checked + span{background:var(--or-g)}',
      S + '.right .act-btn{height:52px;border:0;border-radius:999px;color:#0d0d0e !important;background:#fff;font:900 18px var(--or-d);letter-spacing:.05em;text-transform:uppercase;box-shadow:0 8px 34px rgba(255,255,255,.22);transition:transform .15s,box-shadow .2s}',
      S + '.right .act-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 12px 44px rgba(255,255,255,.34)}' + S + '.right .act-btn.loading{width:52px}' + S + '.right .act-btn .sp{border-color:rgba(13,13,14,.25);border-top-color:#0d0d0e}',
      S + '.foot-btn{border-radius:999px;background:rgba(13,13,14,.45);border:1px solid rgba(255,255,255,.3);color:#fff}' + S + '.foot-btn:hover{background:#fff;color:#0d0d0e}',
      S + '.lg-switch{color:rgba(255,255,255,.65)}' + S + '.lg-switch button{color:#fff;font-weight:800;text-decoration:underline}',
      '@media (prefers-reduced-motion:reduce){.or-bg img{animation:none}}'
    ].join('\n');
    (doc.head || doc.documentElement).appendChild(st);
    if (typeof window.lgFit === 'function') window.lgFit();
  }
  function snapshot() {
    var out = [];
    codes().forEach(function (c) { if (out.length < 8 && art(c)) out.push({ code: c, title: title(c).slice(0, 120), poster: art(c) }); });
    if (out.length) { try { localStorage.setItem(DATA, JSON.stringify({ t: Date.now(), n: codes().length, games: out })); } catch (e) {} }
  }
  function installLogin() {
    var all = {}; try { all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
    Object.keys(all).forEach(function (k) { if (k.indexOf('login-') === 0) delete all[k]; });
    all[LOGIN_ID] = '(' + loginMain.toString() + ')(LOGIN_DATA,' + JSON.stringify({ id: LOGIN_ID, dataKey: DATA, fonts: !!cfg.fonts, fontUrl: FONT_URL }) + ');';
    localStorage.setItem(KEY, JSON.stringify(all));
  }
  function uninstallLogin() {
    try { var all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; delete all[LOGIN_ID]; if (Object.keys(all).length) localStorage.setItem(KEY, JSON.stringify(all)); else localStorage.removeItem(KEY); } catch (e) {}
  }

  function load(api) { Object.keys(DEF).forEach(function (k) { cfg[k] = !!api.getConfig('settings.' + k, DEF[k]); }); }
  function applyAll() {
    loadFonts(cfg.fonts);
    if (cssHandle) cssHandle.update(globalCss(cfg));
    if (styleEl) styleEl.textContent = overlayCss();
    resetRotate(); S.sig = ''; sync();
    try { snapshot(); if (cfg.loginStyle) installLogin(); else uninstallLogin(); } catch (e) {}
  }

  return {
    id: ID, name: 'Only Roleplay Store', version: '1.0.0',
    description: 'Only Roleplay landing-page store: announcement bar, nav pills, big outlined hero, hover-expanding tier cards, price-ladder columns, steps banner, support card, footer and a matching login page.',
    permissions: ['appearance', 'storage', 'ui'],
    activate: function (api) {
      apiRef = api; load(api);
      cssHandle = api.ui.injectCSS(globalCss(cfg));
      styleEl = document.createElement('style'); styleEl.id = 'or-css'; document.head.appendChild(styleEl);
      root = document.createElement('div'); root.id = 'or'; document.body.appendChild(root);
      root.addEventListener('click', onClick); root.addEventListener('mouseover', onOver);
      document.addEventListener('keydown', onKey, true);
      var sp = document.getElementById('storePage');
      if (sp && window.MutationObserver) { mo = new MutationObserver(sync); mo.observe(sp, { attributes: true, attributeFilter: ['hidden'] }); }
      timers.push({ id: setInterval(sync, 1500) });
      applyAll();
      api.addSettings({
        title: 'Only Roleplay Store',
        fields: [
          { key: 'enabled', type: 'switch', label: 'Use the Only Roleplay store (off = classic store)', default: DEF.enabled },
          { key: 'rotate', type: 'switch', label: 'Auto-rotate the hero game', default: DEF.rotate },
          { key: 'ladder', type: 'switch', label: 'Price-ladder section', default: DEF.ladder },
          { key: 'steps', type: 'switch', label: '"How it works" banner', default: DEF.steps },
          { key: 'fonts', type: 'switch', label: 'Load Big Shoulders Display + Manrope (needs internet)', default: DEF.fonts },
          { key: 'loginStyle', type: 'switch', label: 'Only Roleplay login page', default: DEF.loginStyle }
        ]
      });
      api.on('settings-changed', function () { load(api); applyAll(); });
      api.setInterval(function () { try { snapshot(); } catch (e) {} }, 600000);
    },
    deactivate: function () {
      document.removeEventListener('keydown', onKey, true);
      timers.forEach(function (t) { clearInterval(t.id); }); timers = [];
      if (mo) { mo.disconnect(); mo = null; }
      if (root) { root.remove(); root = null; } if (styleEl) { styleEl.remove(); styleEl = null; }
      if (fontLink) { fontLink.remove(); fontLink = null; }
      cssHandle = null; uninstallLogin(); document.documentElement.classList.remove('or-on'); classic = false;
    }
  };
})();
return plugin;
