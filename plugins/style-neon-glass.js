/**
 * STARLINE plugin: Neon Glass Style
 *
 * Frosted-glass cards with a gradient neon rim, a cursor-following spotlight and glowing discount pills; list mode uses matching glass rows. Pick the neon palette in settings.
 *
 * Pure restyle: the app's own markup, click handlers, skeleton loading, card effects and wishlist keep working.
 * Card/list style plugins all restyle the same elements, so enable only ONE of them at a time.
 * In list mode the subscription-time chip is moved out of the thumbnail into the price area.
 */
const plugin = (function () {
  var DEFAULTS = { palette: 'theme', radius: 18, minWidth: 230, glow: true, spotlight: true, showSub: true, styleList: true, keepFest: false };
  var CHIP_BEFORE = '.card-cta';   // in list mode the subscription chip is inserted before this element of .card-foot

  function num(v, def, min, max) {
    v = Number(v);
    if (!isFinite(v)) v = def;
    return Math.min(max, Math.max(min, v));
  }

  /* ───────── CSS ───────── */
  function buildCss(c) {
    var css = [];
    function add(s) { css.push(s); }
    var r = num(c.radius, DEFAULTS.radius, 6, 32);
    var minW = num(c.minWidth, DEFAULTS.minWidth, 190, 400);
    var P = { theme: ['var(--accent)', 'var(--accent-2)'], violet: ['#8b5cf6', '#ec4899'], cyan: ['#22d3ee', '#3b82f6'],
              pink: ['#f43f8e', '#fb923c'], lime: ['#a3e635', '#22d3ee'] }[c.palette] || ['var(--accent)', 'var(--accent-2)'];

    add(':root{--ng-r:' + r + 'px;--ng-a:' + P[0] + ';--ng-b:' + P[1] + '}');
    add('.grid:not(.list):not(.cols-n){grid-template-columns:repeat(auto-fill,minmax(' + minW + 'px,1fr))}');
    add('.grid:not(.list){gap:20px}');

    /* shared glass shell (grid cards and list rows) */
    add('.grid .card{position:relative;isolation:isolate;border:0;background:color-mix(in srgb,var(--surface) 52%,transparent);' +
        'backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 8px 30px rgba(0,0,0,.24)}');
    add('.grid .card::before{all:unset;content:"";position:absolute;inset:0;z-index:2;border-radius:inherit;padding:1px;pointer-events:none;opacity:.7;transition:opacity .3s ease;' +
        'background:linear-gradient(135deg,color-mix(in srgb,var(--ng-a) 75%,transparent),transparent 38%,transparent 62%,color-mix(in srgb,var(--ng-b) 65%,transparent));' +
        '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}');
    add('.grid .card::after{all:unset;content:"";position:absolute;inset:0;z-index:1;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .3s ease;' +
        'background:radial-gradient(260px circle at var(--mx,50%) var(--my,50%),color-mix(in srgb,var(--ng-a) 26%,transparent),transparent 65%)}');
    add('.grid .card:hover::before{opacity:1}');
    if (c.spotlight) add('.grid .card:hover::after{opacity:1}');
    add('.grid .card .card-title{color:var(--text);font-weight:650}');
    add('.grid .card .card-sub{' + (c.showSub ? 'display:flex' : 'display:none') + ';color:var(--text-3)}');
    add('.grid .card .card-price .disc{padding:3px 9px;border-radius:999px;font-size:11px;font-weight:800;color:#fff;background:linear-gradient(135deg,var(--ng-a),var(--ng-b));box-shadow:0 0 14px color-mix(in srgb,var(--ng-a) 55%,transparent)}');
    add('.grid .card .card-price .new{background:none !important;-webkit-text-fill-color:var(--text);color:var(--text);font-family:var(--font);font-weight:700}');
    add('.grid .card .card-price .new.free,.grid .card .card-price .new[style]{-webkit-text-fill-color:var(--ng-a);color:var(--ng-a)}');
    add('.grid .card .card-cta,.grid .card:hover .card-cta{border-radius:999px;box-shadow:none;transform:none;color:var(--text);' +
        'background:color-mix(in srgb,var(--ng-a) 16%,transparent);border:1px solid color-mix(in srgb,var(--ng-a) 45%,transparent)}');
    add('.grid .card:hover .card-cta{background:linear-gradient(135deg,var(--ng-a),var(--ng-b));color:#fff;border-color:transparent;' + (c.glow ? 'box-shadow:0 0 18px color-mix(in srgb,var(--ng-a) 55%,transparent)' : 'box-shadow:none') + '}');

    /* GRID */
    add('.grid:not(.list) .card{padding:8px;border-radius:var(--ng-r)}');
    add('.grid:not(.list) .card:hover{transform:translateY(-4px);box-shadow:' + (c.glow ? '0 0 0 1px color-mix(in srgb,var(--ng-a) 45%,transparent),0 16px 44px color-mix(in srgb,var(--ng-a) 30%,transparent)' : '0 16px 40px rgba(0,0,0,.4)') + '}');
    add('.grid:not(.list) .card .card-img{aspect-ratio:16 / 10;border-radius:calc(var(--ng-r) - 8px)}');
    add('.grid:not(.list) .card .card-img::after{background:linear-gradient(to top,rgba(0,0,0,.35),transparent 45%)}');
    add('.grid:not(.list) .card .card-body{padding:12px 6px 6px;gap:9px}');
    add('.grid:not(.list) .card .card-title{font-size:14.5px}');
    add('.grid:not(.list) .card .card-cta,.grid:not(.list) .card:hover .card-cta{padding:6px 14px;font-size:12px;font-weight:600}');

    /* LIST */
    if (c.styleList) {
      add('.grid.list{gap:10px}');
      add('.grid.list .card{padding:8px 16px 8px 8px;gap:14px;border-radius:calc(var(--ng-r) - 4px)}');
      add('.grid.list .card:hover{transform:translateX(4px);box-shadow:' + (c.glow ? '0 0 0 1px color-mix(in srgb,var(--ng-a) 40%,transparent),0 10px 30px color-mix(in srgb,var(--ng-a) 24%,transparent)' : '0 10px 26px rgba(0,0,0,.3)') + '}');
      add('.grid.list .card .card-img{flex:0 0 120px;width:120px;min-width:120px;aspect-ratio:16 / 10;border-radius:calc(var(--ng-r) - 8px)}');
      add('.grid.list .card .card-img::after{display:none}');
      add('.grid.list .card .card-title{font-size:15px}');
      add('.grid.list .card .card-cta,.grid.list .card:hover .card-cta{padding:6px 14px;font-size:12px;font-weight:600}');

      add('.grid.list .card .card-foot{display:flex;align-items:center;gap:12px}');
      add('.grid.list .card .card-foot .card-sublen{position:static;flex:none;margin:0;padding:4px 10px;gap:5px;white-space:nowrap;font-size:11px;background:color-mix(in srgb,var(--text) 7%,transparent);border:1px solid var(--border);backdrop-filter:none;-webkit-backdrop-filter:none}');
      add('.grid.list .card .card-foot .card-sublen:not(.expiring):not(.expired){color:var(--text-2)}');
    }

    add('@media (prefers-reduced-motion:reduce){.grid .card,.grid .card *{transition:none !important;animation:none !important}}');
    return css.join('\n');
  }

  /* Halloween / Christmas card themes are driven by body[data-fest]; the attribute is only used by card rules,
     so (unless "keep seasonal card themes" is on) it is parked in data-gcx-fest while this plugin is active. */
  var festObserver = null;
  function neutraliseFest(on) {
    var body = document.body;
    if (!body) return;
    if (festObserver) { festObserver.disconnect(); festObserver = null; }
    if (on) {
      var park = function () {
        var f = body.getAttribute('data-fest');
        if (f) { body.setAttribute('data-gcx-fest', f); body.removeAttribute('data-fest'); }
      };
      park();
      if (window.MutationObserver) {
        festObserver = new MutationObserver(park);
        festObserver.observe(body, { attributes: true, attributeFilter: ['data-fest'] });
      }
    } else { restoreFest(); }
  }
  function restoreFest() {
    var body = document.body;
    if (!body) return;
    var f = body.getAttribute('data-gcx-fest');
    body.removeAttribute('data-gcx-fest');
    if (f && !body.getAttribute('data-fest')) body.setAttribute('data-fest', f);
  }

  /* ───────── subscription-time chip: cover (grid) <-> price area (list) ───────── */
  var gridEl = null, gridObserver = null, moveSublen = false;
  function placeSublen() {
    if (!gridEl) return;
    var toFoot = moveSublen && gridEl.classList.contains('list');
    Array.prototype.forEach.call(gridEl.querySelectorAll('.card'), function (card) {
      var chip = card.querySelector('.card-sublen');
      if (!chip) return;
      if (toFoot) {
        var foot = card.querySelector('.card-foot');
        if (!foot || chip.parentNode === foot) return;
        chip.setAttribute('data-gcx-moved', '1');
        foot.insertBefore(chip, foot.querySelector(CHIP_BEFORE));
      } else if (chip.hasAttribute('data-gcx-moved')) {
        var img = card.querySelector('.card-img');
        if (!img) return;
        chip.removeAttribute('data-gcx-moved');
        img.appendChild(chip);
      }
    });
  }
  function watchGrid() {
    if (gridObserver) return;
    gridEl = document.getElementById('grid');
    if (!gridEl || !window.MutationObserver) return;
    gridObserver = new MutationObserver(placeSublen);   // the store re-renders with innerHTML and toggles .list
    gridObserver.observe(gridEl, { childList: true, attributes: true, attributeFilter: ['class'] });
  }
  function unwatchGrid() {
    if (gridObserver) { gridObserver.disconnect(); gridObserver = null; }
    moveSublen = false;
    placeSublen();
  }

  /* ───────── cursor spotlight: feeds --mx / --my to the card under the pointer ───────── */
  var spotGrid = null, spotHandler = null, spotRaf = 0;
  function extraStart(cfg) {
    extraStop();
    if (!cfg.spotlight) return;
    spotGrid = document.getElementById('grid');
    if (!spotGrid) return;
    spotHandler = function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.card') : null;
      if (!card) return;
      var x = e.clientX, y = e.clientY;
      if (spotRaf) cancelAnimationFrame(spotRaf);
      spotRaf = requestAnimationFrame(function () {
        spotRaf = 0;
        var b = card.getBoundingClientRect();
        card.style.setProperty('--mx', (x - b.left) + 'px');
        card.style.setProperty('--my', (y - b.top) + 'px');
      });
    };
    spotGrid.addEventListener('pointermove', spotHandler, { passive: true });
  }
  function extraStop() {
    if (spotGrid && spotHandler) spotGrid.removeEventListener('pointermove', spotHandler);
    if (spotRaf) { cancelAnimationFrame(spotRaf); spotRaf = 0; }
    if (spotGrid) Array.prototype.forEach.call(spotGrid.querySelectorAll('.card'), function (c) { c.style.removeProperty('--mx'); c.style.removeProperty('--my'); });
    spotGrid = spotHandler = null;
  }

  return {
    id: 'style-neon-glass',
    name: 'Neon Glass Style',
    version: '1.0.0',
    description: 'Frosted-glass cards and rows with a neon gradient rim, cursor spotlight and glow.',
    permissions: ['appearance', 'storage', 'ui'],
    activate: function (api) {
      var cfg = {};
      function load() {
        Object.keys(DEFAULTS).forEach(function (k) {
          var v = api.getConfig('settings.' + k, DEFAULTS[k]);
          cfg[k] = (typeof DEFAULTS[k] === 'boolean') ? !!v : v;
        });
      }
      load();
      var sheet = api.ui.injectCSS(buildCss(cfg));
      function apply() {
        neutraliseFest(!cfg.keepFest);
        moveSublen = !!cfg.styleList;
        watchGrid();
        placeSublen();
        extraStart(cfg);
      }
      apply();
      api.addSettings({ title: 'Neon Glass Style', fields: [
        { key: 'palette', type: 'select', label: 'Neon palette', default: DEFAULTS.palette,
          options: [{ value: 'theme', label: 'Follow app accent' }, { value: 'violet', label: 'Violet / pink' }, { value: 'cyan', label: 'Cyan / blue' },
                    { value: 'pink', label: 'Pink / orange' }, { value: 'lime', label: 'Lime / cyan' }] },
        { key: 'radius', type: 'number', label: 'Corner radius (px)', default: DEFAULTS.radius, min: 6, max: 32 },
        { key: 'minWidth', type: 'number', label: 'Minimum card width (px)', default: DEFAULTS.minWidth, min: 190, max: 400 },
        { key: 'glow', type: 'switch', label: 'Glow on hover', default: DEFAULTS.glow },
        { key: 'spotlight', type: 'switch', label: 'Cursor spotlight', default: DEFAULTS.spotlight },
        { key: 'showSub', type: 'switch', label: 'Show developer · genre line', default: DEFAULTS.showSub },
        { key: 'styleList', type: 'switch', label: 'Restyle the list layout too', default: DEFAULTS.styleList },
        { key: 'keepFest', type: 'switch', label: 'Keep seasonal card themes (Halloween / Christmas)', default: DEFAULTS.keepFest }
      ] });
      api.on('settings-changed', function () { load(); sheet.update(buildCss(cfg)); apply(); });
    },
    deactivate: function () {
      if (festObserver) { festObserver.disconnect(); festObserver = null; }
      restoreFest();
      unwatchGrid();
      extraStop();
    }
  };
})();
return plugin;
