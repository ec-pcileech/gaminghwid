/**
 * STARLINE plugin: Steam Capsule Style
 *
 * Steam-like store: landscape capsule cards with an info strip and the classic green discount + dark price block; list mode uses wide capsule rows with a blue highlight sweep on hover.
 *
 * Pure restyle: the app's own markup, click handlers, skeleton loading, card effects and wishlist keep working.
 * Card/list style plugins all restyle the same elements, so enable only ONE of them at a time.
 * In list mode the subscription-time chip is moved out of the thumbnail into the price area.
 */
const plugin = (function () {
  var DEFAULTS = { radius: 6, minWidth: 260, showSub: true, hoverLift: true, styleList: true, keepFest: false };
  var CHIP_BEFORE = '.card-price';   // in list mode the subscription chip is inserted before this element of .card-foot

  function num(v, def, min, max) {
    v = Number(v);
    if (!isFinite(v)) v = def;
    return Math.min(max, Math.max(min, v));
  }

  /* ───────── CSS ───────── */
  function buildCss(c) {
    var css = [];
    function add(s) { css.push(s); }
    var r = num(c.radius, DEFAULTS.radius, 0, 20);
    var minW = num(c.minWidth, DEFAULTS.minWidth, 200, 420);

    /* GRID: landscape capsule + info strip, Steam-style price block */
    add(':root{--stc-r:' + r + 'px;--stc-green:#4c6b22;--stc-green-ink:#beee11}');
    add('.grid:not(.list):not(.cols-n){grid-template-columns:repeat(auto-fill,minmax(' + minW + 'px,1fr))}');
    add('.grid:not(.list){gap:14px}');
    add('.grid:not(.list) .card{border-radius:var(--stc-r);border:1px solid var(--border);background:linear-gradient(180deg,color-mix(in srgb,var(--surface-2) 90%,#1b2838),color-mix(in srgb,var(--surface) 94%,#16202d));' +
        'box-shadow:0 2px 10px rgba(0,0,0,.22);backdrop-filter:none;-webkit-backdrop-filter:none}');
    add(c.hoverLift
      ? '.grid:not(.list) .card:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--accent) 60%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 45%,transparent),0 12px 28px rgba(0,0,0,.38)}'
      : '.grid:not(.list) .card:hover{transform:none;border-color:color-mix(in srgb,var(--accent) 60%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 45%,transparent)}');
    add('.grid:not(.list) .card .card-img{aspect-ratio:460 / 215;border-radius:0}');
    add('.grid:not(.list) .card .card-img img{object-position:50% 30%}');
    add('.grid:not(.list) .card .card-img::after{background:linear-gradient(to top,rgba(0,0,0,.3),transparent 42%)}');
    add('.grid:not(.list) .card .card-body{padding:11px 12px 12px;gap:9px}');
    add('.grid:not(.list) .card .card-title{font-size:14px;font-weight:600;color:var(--text)}');
    add(c.showSub
      ? '.grid:not(.list) .card .card-sub{display:flex;margin:-4px 0 0;font-size:11.5px;color:var(--text-3)}'
      : '.grid:not(.list) .card .card-sub{display:none}');
    add('.grid:not(.list) .card .card-foot{align-items:center;gap:10px}');
    add('.grid:not(.list) .card .card-price{display:inline-flex;align-items:stretch;gap:0;background:rgba(0,0,0,.32);border-radius:3px;overflow:hidden}');
    add('.grid:not(.list) .card .card-price .disc{padding:6px 8px;border-radius:0;background:var(--stc-green);color:var(--stc-green-ink);font-size:13px;font-weight:700}');
    add('.grid:not(.list) .card .card-price .old{align-self:center;padding:0 2px 0 8px;font-size:11px;color:var(--text-3);text-decoration:line-through}');
    add('.grid:not(.list) .card .card-price .new{align-self:center;padding:6px 10px;background:none !important;-webkit-text-fill-color:var(--text);color:var(--text);font-family:var(--font);font-size:13px;font-weight:600}');
    add('.grid:not(.list) .card .card-price .new.free,.grid:not(.list) .card .card-price .new[style]{-webkit-text-fill-color:var(--stc-green-ink);color:var(--stc-green-ink)}');
    add('.grid:not(.list) .card .card-cta,.grid:not(.list) .card:hover .card-cta{padding:6px 14px;border-radius:3px;font-size:12px;font-weight:600;color:#fff;transform:none;box-shadow:none;background:linear-gradient(to right,#75b022 5%,#588a1b 95%)}');
    add('.grid:not(.list) .card .card-cta.owned,.grid:not(.list) .card:hover .card-cta.owned{background:linear-gradient(to right,#47bfff 5%,#1a44c2 95%)}');
    add('.grid:not(.list) .card:hover .card-cta{filter:brightness(1.12)}');

    /* LIST: Steam search-result rows */
    if (c.styleList) {
      add('.grid.list{gap:4px}');
      add('.grid.list .card{padding:0 14px 0 0;gap:16px;min-height:69px;align-items:stretch;border-radius:var(--stc-r);border:1px solid transparent;background:color-mix(in srgb,var(--surface) 72%,transparent);box-shadow:none;transform:none}');
      add('.grid.list .card:hover{transform:none;background:linear-gradient(90deg,color-mix(in srgb,var(--accent) 22%,var(--surface-2)),var(--surface-2) 70%);border-color:color-mix(in srgb,var(--accent) 42%,transparent);box-shadow:none}');
      add('.grid.list .card .card-img{flex:0 0 184px;width:184px;min-width:184px;aspect-ratio:184 / 69;border-radius:0}');
      add('.grid.list .card .card-img::after{display:none}');
      add('.grid.list .card .card-body{padding:8px 0;align-items:center}');
      add('.grid.list .card .card-title{font-size:15px;font-weight:600;color:var(--text)}');
      add('.grid.list .card .card-sub{font-size:12px;color:var(--text-3)}');
      add('.grid.list .card .card-price{display:inline-flex;align-items:stretch;gap:0;background:rgba(0,0,0,.32);border-radius:3px;overflow:hidden}');
    add('.grid.list .card .card-price .disc{padding:6px 8px;border-radius:0;background:var(--stc-green);color:var(--stc-green-ink);font-size:13px;font-weight:700}');
    add('.grid.list .card .card-price .old{align-self:center;padding:0 2px 0 8px;font-size:11px;color:var(--text-3);text-decoration:line-through}');
    add('.grid.list .card .card-price .new{align-self:center;padding:6px 10px;background:none !important;-webkit-text-fill-color:var(--text);color:var(--text);font-family:var(--font);font-size:13px;font-weight:600}');
    add('.grid.list .card .card-price .new.free,.grid.list .card .card-price .new[style]{-webkit-text-fill-color:var(--stc-green-ink);color:var(--stc-green-ink)}');
      add('.grid.list .card .card-cta,.grid.list .card:hover .card-cta{padding:6px 14px;border-radius:3px;font-size:12px;font-weight:600;color:#fff;transform:none;box-shadow:none;background:linear-gradient(to right,#75b022 5%,#588a1b 95%)}');
    add('.grid.list .card .card-cta.owned,.grid.list .card:hover .card-cta.owned{background:linear-gradient(to right,#47bfff 5%,#1a44c2 95%)}');
    add('.grid.list .card:hover .card-cta{filter:brightness(1.12)}');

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
    id: 'style-steam-capsule',
    name: 'Steam Capsule Style',
    version: '1.0.0',
    description: 'Steam-like capsule cards and search-result rows with the green discount block.',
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
      api.addSettings({ title: 'Steam Capsule Style', fields: [
        { key: 'radius', type: 'number', label: 'Corner radius (px)', default: DEFAULTS.radius, min: 0, max: 20 },
        { key: 'minWidth', type: 'number', label: 'Minimum card width (px)', default: DEFAULTS.minWidth, min: 200, max: 420 },
        { key: 'showSub', type: 'switch', label: 'Show developer · genre line', default: DEFAULTS.showSub },
        { key: 'hoverLift', type: 'switch', label: 'Lift on hover', default: DEFAULTS.hoverLift },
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
