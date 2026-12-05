/**
 * STARLINE plugin: Poster Wall Style
 *
 * Minimal poster wall: cover-only tiles with tight gaps; title, price and the action button fade in on hover while the discount stays pinned to the corner. List mode becomes a dense, divider-separated table.
 *
 * Pure restyle: the app's own markup, click handlers, skeleton loading, card effects and wishlist keep working.
 * Card/list style plugins all restyle the same elements, so enable only ONE of them at a time.
 * In list mode the subscription-time chip is moved out of the thumbnail into the price area.
 */
const plugin = (function () {
  var DEFAULTS = { shape: 'tall', minWidth: 170, gap: 10, radius: 10, hoverZoom: true, showSub: false, styleList: true, keepFest: false };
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
    var r = num(c.radius, DEFAULTS.radius, 0, 24);
    var minW = num(c.minWidth, DEFAULTS.minWidth, 140, 340);
    var gap = num(c.gap, DEFAULTS.gap, 4, 28);
    var ratio = { tall: '2 / 3', portrait: '3 / 4', square: '1 / 1' }[c.shape] || '2 / 3';

    /* GRID: poster wall, details appear on hover */
    add(':root{--pw-r:' + r + 'px;--pw-disc:#34e0a1}');
    add('.grid:not(.list):not(.cols-n){grid-template-columns:repeat(auto-fill,minmax(' + minW + 'px,1fr))}');
    add('.grid:not(.list){gap:' + gap + 'px}');
    add('.grid:not(.list) .card{aspect-ratio:' + ratio + ';border:0;border-radius:var(--pw-r);background:#0d0d11;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;isolation:isolate}');
    add(c.hoverZoom
      ? '.grid:not(.list) .card:hover{transform:scale(1.045);z-index:4;box-shadow:0 20px 44px rgba(0,0,0,.5)}'
      : '.grid:not(.list) .card:hover{transform:none;box-shadow:0 14px 34px rgba(0,0,0,.4)}');
    add('.grid:not(.list) .card .card-img{position:absolute;inset:0;aspect-ratio:auto;border-radius:inherit}');
    add('.grid:not(.list) .card .card-img img{object-position:50% 25%}');
    add('.grid:not(.list) .card .card-img::after{background:linear-gradient(to top,rgba(6,6,9,.95) 0%,rgba(6,6,9,.62) 38%,transparent 68%);opacity:0;transition:opacity .35s ease}');
    add('.grid:not(.list) .card:hover .card-img::after{opacity:1}');
    add('.grid:not(.list) .card .card-body{position:absolute;inset:0;z-index:3;padding:14px;display:flex;flex-direction:column;justify-content:flex-end;gap:6px}');
    add('.grid:not(.list) .card .card-title,.grid:not(.list) .card .card-sub,.grid:not(.list) .card .card-price .old,.grid:not(.list) .card .card-price .new,.grid:not(.list) .card .card-cta{opacity:0;transform:translateY(8px);transition:opacity .3s ease,transform .3s ease}');
    add('.grid:not(.list) .card:hover .card-title,.grid:not(.list) .card:hover .card-sub,.grid:not(.list) .card:hover .card-price .old,.grid:not(.list) .card:hover .card-price .new,.grid:not(.list) .card:hover .card-cta{opacity:1;transform:none}');
    add('.grid:not(.list) .card .card-title{font-size:14px;font-weight:700;color:#fff;text-shadow:0 1px 10px rgba(0,0,0,.5)}');
    add(c.showSub
      ? '.grid:not(.list) .card .card-sub{display:flex;margin:0;font-size:11.5px;color:rgba(255,255,255,.66)}'
      : '.grid:not(.list) .card .card-sub{display:none}');
    add('.grid:not(.list) .card .card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}');
    add('.grid:not(.list) .card .card-price{align-items:center;gap:8px}');
    add('.grid:not(.list) .card .card-price .old{font-size:11px;color:rgba(255,255,255,.55)}');
    add('.grid:not(.list) .card .card-price .new{background:none !important;-webkit-text-fill-color:#fff;color:#fff;font-family:var(--font);font-size:13px;font-weight:700}');
    add('.grid:not(.list) .card .card-price .new.free,.grid:not(.list) .card .card-price .new[style]{-webkit-text-fill-color:var(--pw-disc);color:var(--pw-disc)}');
    /* the discount stays visible at rest, pinned to the corner */
    add('.grid:not(.list) .card .card-price .disc{position:absolute;top:10px;right:10px;padding:4px 8px;border-radius:7px;font-size:11px;font-weight:800;background:var(--pw-disc);color:#04261a;box-shadow:0 4px 14px rgba(0,0,0,.35)}');
    add('.grid:not(.list) .card .card-cta,.grid:not(.list) .card:hover .card-cta{padding:6px 13px;border-radius:999px;font-size:11.5px;font-weight:700;box-shadow:none;background:#fff;color:#111}');
    add('.grid:not(.list) .card .card-cta.owned,.grid:not(.list) .card:hover .card-cta.owned{background:var(--accent);color:#fff}');
    add('.grid:not(.list) .card .card-badges{top:10px;left:10px}');
    add('.grid:not(.list) .card .card-sublen{top:10px;right:10px;bottom:auto;left:auto}');
    add('.grid:not(.list) .card:has(.disc) .card-wish,.grid:not(.list) .card .card-img:has(.card-sublen) .card-wish{top:44px}');
    add('.grid:not(.list) .card .card-wish{opacity:0}');
    add('.grid:not(.list) .card:hover .card-wish,.grid:not(.list) .card .card-wish.active{opacity:1}');

    /* LIST: compact table rows */
    if (c.styleList) {
      add('.grid.list{gap:0}');
      add('.grid.list .card{padding:6px 14px 6px 8px;gap:14px;min-height:0;align-items:center;border:0;border-bottom:1px solid var(--border);border-radius:8px;background:transparent;box-shadow:none;transform:none}');
      add('.grid.list .card:hover{transform:none;box-shadow:none;background:color-mix(in srgb,var(--text) 6%,transparent)}');
      add('.grid.list .card .card-img{flex:0 0 72px;width:72px;min-width:72px;aspect-ratio:16 / 9;border-radius:6px}');
      add('.grid.list .card .card-img::after,.grid.list .card .card-badges,.grid.list .card .card-wish{display:none}');
      add('.grid.list .card .card-body{flex:1;min-width:0;padding:0;display:flex;align-items:center;gap:18px}');
      add('.grid.list .card .card-title{flex:1 1 220px;min-width:0;font-size:14px;font-weight:600;color:var(--text)}');
      add('.grid.list .card .card-sub{flex:0 1 260px;min-width:0;display:flex;margin:0;font-size:12px;color:var(--text-3)}');
      add('.grid.list .card .card-foot{flex:none}');
      add('.grid.list .card .card-price{align-items:center;gap:8px}');
      add('.grid.list .card .card-price .disc{padding:3px 7px;border-radius:6px;font-size:11px;font-weight:800;background:var(--pw-disc);color:#04261a}');
      add('.grid.list .card .card-price .new{background:none !important;-webkit-text-fill-color:var(--text);color:var(--text);font-family:var(--font);font-size:13px;font-weight:700}');
      add('.grid.list .card .card-price .new.free,.grid.list .card .card-price .new[style]{-webkit-text-fill-color:var(--pw-disc);color:var(--pw-disc)}');
      add('.grid.list .card .card-cta,.grid.list .card:hover .card-cta{padding:5px 12px;border-radius:6px;font-size:12px;font-weight:600;box-shadow:none;transform:none;background:transparent;color:var(--text-2);border:1px solid var(--border-2)}');
      add('.grid.list .card:hover .card-cta{color:var(--text);border-color:var(--text-3)}');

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

  function extraStart() {}
  function extraStop() {}

  return {
    id: 'style-poster-wall',
    name: 'Poster Wall Style',
    version: '1.0.0',
    description: 'Cover-only poster wall with hover details, and a compact table-style list.',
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
      api.addSettings({ title: 'Poster Wall Style', fields: [
        { key: 'shape', type: 'select', label: 'Poster shape', default: DEFAULTS.shape,
          options: [{ value: 'tall', label: 'Tall 2:3' }, { value: 'portrait', label: 'Portrait 3:4' }, { value: 'square', label: 'Square 1:1' }] },
        { key: 'minWidth', type: 'number', label: 'Minimum poster width (px)', default: DEFAULTS.minWidth, min: 140, max: 340 },
        { key: 'gap', type: 'number', label: 'Gap between posters (px)', default: DEFAULTS.gap, min: 4, max: 28 },
        { key: 'radius', type: 'number', label: 'Corner radius (px)', default: DEFAULTS.radius, min: 0, max: 24 },
        { key: 'hoverZoom', type: 'switch', label: 'Zoom poster on hover', default: DEFAULTS.hoverZoom },
        { key: 'showSub', type: 'switch', label: 'Show developer · genre on hover', default: DEFAULTS.showSub },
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
