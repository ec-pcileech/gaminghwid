/**
 * STARLINE plugin: Store Card Style
 *
 * Restyles the store's game cards and list rows after the reference image
 * (Epic-style): tall cover cards where the art fades into a dark, blurred info
 * area holding the title, a green discount badge, the price and a platform icon.
 * List mode gets matching compact rows (portrait thumbnail, title, price).
 *
 * Pure restyle: the app's own markup, click handlers, skeleton loading, card
 * effects (Dither Veil / Halftone / Shape Blur) and wishlist keep working.
 * Everything is tunable from this plugin's settings panel.
 */
const plugin = (function () {
  var DEFAULTS = {
    shape: 'portrait',      // portrait 3:4 | classic 4:5 | tall 2:3 | square 1:1
    minWidth: 200,          // minimum card width in px (default grid only)
    radius: 16,             // corner radius in px
    focus: 'top',           // which part of landscape covers stays visible: top | center
    showSub: false,         // developer / genre line under the title
    showOld: false,         // struck-through original price next to the discount
    showPlatform: true,     // Windows icon bottom-right
    wishOnHover: true,      // wishlist heart only appears on hover (or when active)
    hoverLift: true,        // lift + zoom on hover
    styleList: true,        // also restyle the list layout
    keepFest: false         // keep the seasonal (Halloween / Christmas) card themes
  };
  var RATIOS = { portrait: '3 / 4', classic: '4 / 5', tall: '2 / 3', square: '1 / 1' };

  // Windows logo as an SVG mask, so it takes any colour
  var WIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E" +
            "%3Cpath d='M3 5.6 10.4 4.6V11H3zM11.4 4.5 21 3.1V11H11.4zM3 12.2h7.4v6.4L3 17.6zM11.4 12.2H21v8.7l-9.6-1.3z'/%3E%3C/svg%3E\")";

  function num(v, def, min, max) {
    v = Number(v);
    if (!isFinite(v)) v = def;
    return Math.min(max, Math.max(min, v));
  }

  function buildCss(c) {
    var ratio = RATIOS[c.shape] || RATIOS.portrait;
    var r = num(c.radius, DEFAULTS.radius, 0, 32);
    var minW = num(c.minWidth, DEFAULTS.minWidth, 140, 360);
    var focus = c.focus === 'center' ? '50% 50%' : '50% 22%';

    var css = [];
    function add(s) { css.push(s); }

    /* ───────── GRID: cover cards ───────── */
    add(':root{--gcx-r:' + r + 'px;--gcx-disc:#34e0a1;--gcx-disc-ink:#04261a;--gcx-win:' + WIN + '}');
    add('.grid:not(.list):not(.cols-n){grid-template-columns:repeat(auto-fill,minmax(' + minW + 'px,1fr))}');
    add('.grid:not(.list){gap:18px}');
    add('.grid:not(.list) .card{aspect-ratio:' + ratio + ';border:0;border-radius:var(--gcx-r);background:#101015;' +
        'backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:0 10px 26px rgba(0,0,0,.30);isolation:isolate}');
    add(c.hoverLift
      ? '.grid:not(.list) .card:hover{transform:translateY(-5px) scale(1.015);border-color:transparent;box-shadow:0 20px 44px rgba(0,0,0,.46)}'
      : '.grid:not(.list) .card:hover{transform:none;border-color:transparent;box-shadow:0 14px 34px rgba(0,0,0,.4)}');

    /* the cover fills the whole card and fades into the info area */
    add('.grid:not(.list) .card .card-img{position:absolute;inset:0;aspect-ratio:auto;border-radius:inherit}');
    add('.grid:not(.list) .card .card-img img{object-position:' + focus + '}');
    add(c.hoverLift
      ? '.grid:not(.list) .card:hover .card-img img.loaded{transform:scale(1.06)}'
      : '.grid:not(.list) .card:hover .card-img img.loaded{transform:none}');
    add('.grid:not(.list) .card .card-img::after{background:linear-gradient(to top,rgba(9,9,13,.97) 0%,rgba(9,9,13,.88) 17%,rgba(9,9,13,.4) 33%,transparent 52%)}');

    /* info area (absolutely placed over the faded part of the cover) */
    add('.grid:not(.list) .card .card-body{position:absolute;left:0;right:0;bottom:0;z-index:3;padding:15px 14px 13px;display:flex;flex-direction:column;gap:7px}');
    add('.grid:not(.list) .card .card-body::before{content:"";position:absolute;z-index:-1;inset:-34px 0 0 0;pointer-events:none;' +
        'backdrop-filter:blur(10px) saturate(1.2);-webkit-backdrop-filter:blur(10px) saturate(1.2);' +
        '-webkit-mask-image:linear-gradient(to top,#000 58%,transparent);mask-image:linear-gradient(to top,#000 58%,transparent)}');
    add('.grid:not(.list) .card .card-title{margin:0;font-size:13px;font-weight:600;letter-spacing:0;color:#fff;text-shadow:0 1px 10px rgba(0,0,0,.55)}');
    add(c.showSub
      ? '.grid:not(.list) .card .card-sub{display:flex;margin:-3px 0 0;font-size:11px;color:rgba(255,255,255,.62)}.grid:not(.list) .card .card-sub .dot{background:rgba(255,255,255,.5)}'
      : '.grid:not(.list) .card .card-sub{display:none}');
    add('.grid:not(.list) .card .card-foot{gap:8px}');
    add('.grid:not(.list) .card .card-price{align-items:center;gap:8px}');
    add('.grid:not(.list) .card .card-price .disc{padding:3px 7px;border-radius:6px;font-size:11px;font-weight:800;background:var(--gcx-disc);color:var(--gcx-disc-ink)}');
    add(c.showOld
      ? '.grid:not(.list) .card .card-price .old{display:inline;font-size:11px;color:rgba(255,255,255,.5)}'
      : '.grid:not(.list) .card .card-price .old{display:none}');
    add('.grid:not(.list) .card .card-price .new{background:none !important;-webkit-text-fill-color:#fff;color:#fff;font-family:var(--font);font-size:13px;font-weight:700}');
    add('.grid:not(.list) .card .card-price .new.free,.grid:not(.list) .card .card-price .new[style]{-webkit-text-fill-color:var(--gcx-disc);color:var(--gcx-disc)}');

    /* the Buy / Launch button becomes a small platform icon (the whole card is the click target) */
    if (c.showPlatform) {
      add('.grid:not(.list) .card .card-cta,.grid:not(.list) .card .card-cta.owned,.grid:not(.list) .card:hover .card-cta{' +
          'flex:none;width:16px;height:16px;min-width:0;padding:0;border-radius:0;transform:none;box-shadow:none;' +
          'background:rgba(255,255,255,.72);-webkit-mask:var(--gcx-win) center/contain no-repeat;mask:var(--gcx-win) center/contain no-repeat}');
      add('.grid:not(.list) .card .card-cta>*{display:none}');
    } else {
      add('.grid:not(.list) .card .card-cta{display:none}');
    }

    /* badges, wishlist heart and remaining-time chip on the cover */
    add('.grid:not(.list) .card .card-badges{top:10px;left:10px;gap:4px}');
    add('.grid:not(.list) .card .card-badge,.grid:not(.list) .card .card-status{padding:3px 8px;font-size:9.5px;background:rgba(10,10,14,.55)}');
    add('.grid:not(.list) .card .card-badge.owned{background:rgba(16,185,129,.85)}');
    add('.grid:not(.list) .card .card-sublen{top:10px;right:10px;bottom:auto;left:auto}');
    add('.grid:not(.list) .card .card-img:has(.card-sublen) .card-wish{top:42px}');
    if (c.wishOnHover) {
      add('.grid:not(.list) .card .card-wish{opacity:0;transform:scale(.88)}');
      add('.grid:not(.list) .card:hover .card-wish,.grid:not(.list) .card .card-wish.active{opacity:1;transform:none}');
    }

    /* ───────── LIST: compact rows ───────── */
    if (c.styleList) {
      add('.grid.list{gap:8px}');
      add('.grid.list .card{padding:8px 16px 8px 8px;gap:14px;border-radius:calc(var(--gcx-r) - 2px);background:var(--surface);border:1px solid var(--border);box-shadow:none}');
      add('.grid.list .card:hover{transform:translateX(3px);background:var(--surface-2);border-color:var(--border-2);box-shadow:0 8px 22px rgba(0,0,0,.18)}');
      add('.grid.list .card .card-img{flex:0 0 62px;width:62px;min-width:62px;aspect-ratio:3 / 4;border-radius:10px}');
      add('.grid.list .card .card-img img{object-position:' + focus + '}');
      add('.grid.list .card .card-img::after{background:linear-gradient(to top,rgba(0,0,0,.35),transparent 45%)}');
      add('.grid.list .card .card-badges{display:none}');
      /* in list mode the plugin moves the subscription-time chip out of the thumbnail into the price area (see placeSublen) */
      add('.grid.list .card .card-foot .card-sublen{position:static;flex:none;order:0;margin:0;padding:4px 10px;gap:5px;white-space:nowrap;' +
          'font-size:11px;background:color-mix(in srgb,var(--text) 7%,transparent);border:1px solid var(--border);' +
          'backdrop-filter:none;-webkit-backdrop-filter:none}');
      add('.grid.list .card .card-foot .card-sublen:not(.expiring):not(.expired){color:var(--text-2)}');
      add('.grid.list .card .card-wish{top:4px;right:4px;width:22px;height:22px;opacity:0}');
      add('.grid.list .card:hover .card-wish,.grid.list .card .card-wish.active{opacity:1}');
      add('.grid.list .card .card-body{padding:2px 0}');
      add('.grid.list .card .card-title{font-size:14.5px;font-weight:650}');
      add('.grid.list .card .card-sub{font-size:12px}');
      add('.grid.list .card .card-price{align-items:center;gap:8px}');
      add('.grid.list .card .card-price .disc{padding:3px 7px;border-radius:6px;font-size:11px;font-weight:800;background:var(--gcx-disc);color:var(--gcx-disc-ink)}');
      add('.grid.list .card .card-price .new{background:none !important;-webkit-text-fill-color:var(--text);color:var(--text);font-family:var(--font);font-size:14px;font-weight:700}');
      add('.grid.list .card .card-price .new.free,.grid.list .card .card-price .new[style]{-webkit-text-fill-color:var(--gcx-disc);color:var(--gcx-disc)}');
      if (c.showPlatform) {
        add('.grid.list .card .card-cta,.grid.list .card .card-cta.owned,.grid.list .card:hover .card-cta{' +
            'flex:none;width:16px;height:16px;min-width:0;padding:0;border-radius:0;transform:none;box-shadow:none;' +
            'background:var(--text-3);-webkit-mask:var(--gcx-win) center/contain no-repeat;mask:var(--gcx-win) center/contain no-repeat}');
        add('.grid.list .card .card-cta>*{display:none}');
      } else {
        add('.grid.list .card .card-cta{display:none}');
      }
    }

    /* seasonal themes would otherwise re-skin the cards (see neutraliseFest) */
    add('@media (prefers-reduced-motion:reduce){.grid .card,.grid .card .card-img img{transition:none !important}}');
    return css.join('\n');
  }

  /* Halloween / Christmas card themes are driven by body[data-fest]. That attribute is only used by card rules,
     so (unless "keep festival card themes" is on) it is parked in data-gcx-fest while this plugin is active. */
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
    } else {
      restoreFest();
    }
  }
  function restoreFest() {
    var body = document.body;
    if (!body) return;
    var f = body.getAttribute('data-gcx-fest');
    body.removeAttribute('data-gcx-fest');
    if (f && !body.getAttribute('data-fest')) body.setAttribute('data-fest', f);
  }

  /* ───────── subscription-time chip ─────────
     The app renders .card-sublen inside the cover. In list mode the cover is a small thumbnail, so the chip is moved
     into .card-foot (between the price and the platform icon) and moved back when the layout returns to grid. */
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
        foot.insertBefore(chip, foot.querySelector('.card-cta'));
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
    // the store re-renders the grid with innerHTML and toggles .list on it
    gridObserver = new MutationObserver(placeSublen);
    gridObserver.observe(gridEl, { childList: true, attributes: true, attributeFilter: ['class'] });
  }
  function unwatchGrid() {
    if (gridObserver) { gridObserver.disconnect(); gridObserver = null; }
    moveSublen = false;
    placeSublen();                 // puts every chip back into its cover
  }

  return {
    id: 'store-card-style',
    name: 'Store Card Style',
    version: '1.1.0',
    description: 'Epic-style store cards (cover fading into a dark info area with title, discount badge, price and platform icon) and matching compact list rows.',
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
      neutraliseFest(!cfg.keepFest);
      moveSublen = !!cfg.styleList;
      watchGrid();
      placeSublen();

      api.addSettings({
        title: 'Store Card Style',
        fields: [
          { key: 'shape', type: 'select', label: 'Card shape', default: DEFAULTS.shape,
            options: [{ value: 'portrait', label: 'Portrait 3:4' }, { value: 'classic', label: 'Classic 4:5' },
                      { value: 'tall', label: 'Tall 2:3' }, { value: 'square', label: 'Square 1:1' }] },
          { key: 'minWidth', type: 'number', label: 'Minimum card width (px)', default: DEFAULTS.minWidth, min: 140, max: 360 },
          { key: 'radius', type: 'number', label: 'Corner radius (px)', default: DEFAULTS.radius, min: 0, max: 32 },
          { key: 'focus', type: 'select', label: 'Cover crop', default: DEFAULTS.focus,
            options: [{ value: 'top', label: 'Keep the top (logos / titles)' }, { value: 'center', label: 'Centre' }] },
          { key: 'showSub', type: 'switch', label: 'Show developer · genre line', default: DEFAULTS.showSub },
          { key: 'showOld', type: 'switch', label: 'Show original price', default: DEFAULTS.showOld },
          { key: 'showPlatform', type: 'switch', label: 'Show platform icon', default: DEFAULTS.showPlatform },
          { key: 'wishOnHover', type: 'switch', label: 'Wishlist heart only on hover', default: DEFAULTS.wishOnHover },
          { key: 'hoverLift', type: 'switch', label: 'Lift and zoom on hover', default: DEFAULTS.hoverLift },
          { key: 'styleList', type: 'switch', label: 'Restyle the list layout too', default: DEFAULTS.styleList },
          { key: 'keepFest', type: 'switch', label: 'Keep seasonal card themes (Halloween / Christmas)', default: DEFAULTS.keepFest }
        ]
      });

      api.on('settings-changed', function () {
        load();
        sheet.update(buildCss(cfg));
        neutraliseFest(!cfg.keepFest);
        moveSublen = !!cfg.styleList;
        watchGrid();
        placeSublen();
      });
    },
    deactivate: function () {
      // injected CSS and the settings panel are removed by the host; put the seasonal theme back
      if (festObserver) { festObserver.disconnect(); festObserver = null; }
      restoreFest();
      unwatchGrid();
    }
  };
})();
return plugin;
