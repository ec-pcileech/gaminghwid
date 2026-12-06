/**
 * STARLINE plugin: Store Card Style
 *
 * Restyles the store's game cards and list rows after the reference image
 * (Epic-style): tall cover cards where the art fades into a dark, blurred info
 * area holding the title, a green discount badge, the price and a platform icon.
 *
 * List mode rows use the cover art as a blurred full-row background (configurable in settings).
 * Whole-row slanted stripes mark "updating" / "outdated" states; they are moved with a
 * compositor transform (one seamless stripe period per loop) so the scroll stays smooth.
 * Outdated rows cannot be clicked into the detail view (inner controls still work).
 *
 * Status and badge detection never reads the interface language: the app marks the chip
 * with data-status="available|updating|outdated" plus a matching class, and renders the
 * OWNED badge as .card-badge.owned and the NEW badge as a bare .card-badge.
 *
 * Grid cards carry no status effects; they stay fully clickable.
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
    listBlurOn: true,       // enable background blur in list layout
    listBlur: 1,            // background blur amount in list layout (px)
    stripeAnim: true,       // scroll the updating / outdated stripes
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

    var blurNum = num(c.listBlur, DEFAULTS.listBlur, 0, 20);
    var listFilter = c.listBlurOn ? 'blur(' + blurNum + 'px) saturate(1.05)' : 'saturate(1.05)';
    var listScale = c.listBlurOn ? 'scale(' + (1 + blurNum / 40) + ')' : 'scale(1.02)';

    var css = [];
    function add(s) { css.push(s); }

    /* ---------- Helpers for JS-added classes ---------- */
    add('.gcx-hide{display:none !important}');
    add('.grid .card .card-body .card-status.gcx-status-in-body{position:static !important;order:-1;align-self:flex-start;' +
        'margin:0 0 1px;padding:2px 0;border-radius:0;background:transparent !important;' +
        'border:0;color:#fff;font-size:9.5px;font-weight:600;letter-spacing:.02em;line-height:1.4;' +
        'box-shadow:none;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;text-shadow:0 1px 6px rgba(0,0,0,.4)}');

    /* Status dot colours */
    var DOT_SEL = '.grid .card .card-status.gcx-status-in-body';
    add(DOT_SEL + '.gcx-status-available::before,' + DOT_SEL + '.gcx-status-available .dot,' +
        DOT_SEL + '.gcx-status-available .card-status-dot{background:#8ce99a !important;box-shadow:0 0 6px rgba(140,233,154,.55)}');
    add(DOT_SEL + '.gcx-status-updating::before,' + DOT_SEL + '.gcx-status-updating .dot,' +
        DOT_SEL + '.gcx-status-updating .card-status-dot{background:#8cd3ff !important;box-shadow:0 0 6px rgba(140,211,255,.55)}');
    add(DOT_SEL + '.gcx-status-outdated::before,' + DOT_SEL + '.gcx-status-outdated .dot,' +
        DOT_SEL + '.gcx-status-outdated .card-status-dot{background:#f5d76e !important;box-shadow:0 0 6px rgba(245,215,110,.55)}');

    /* ---------- GRID: Cover cards ---------- */
    add(':root{--gcx-r:' + r + 'px;--gcx-disc:#34e0a1;--gcx-disc-ink:#04261a;--gcx-win:' + WIN + '}');
    add('.grid:not(.list):not(.cols-n){grid-template-columns:repeat(auto-fill,minmax(' + minW + 'px,1fr))}');
    add('.grid:not(.list){gap:18px}');

    add('.grid:not(.list) .card{aspect-ratio:' + ratio + ';border:0;border-radius:var(--gcx-r);background:#101015;' +
        'backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:0 10px 26px rgba(0,0,0,.30);isolation:isolate;' +
        'transition:transform .32s cubic-bezier(.2,.75,.25,1),box-shadow .32s ease,border-color .32s ease,background-color .32s ease !important;' +
        'will-change:transform,box-shadow}');
    add(c.hoverLift
      ? '.grid:not(.list) .card:hover{transform:translateY(-5px) scale(1.015);border-color:transparent;box-shadow:0 20px 44px rgba(0,0,0,.46)}'
      : '.grid:not(.list) .card:hover{transform:none;border-color:transparent;box-shadow:0 14px 34px rgba(0,0,0,.4)}');

    add('.grid:not(.list) .card .card-img{position:absolute;inset:0;aspect-ratio:auto;border-radius:inherit;overflow:hidden;' +
        'transition:inset .42s cubic-bezier(.22,.75,.2,1),width .42s ease,height .42s ease,border-radius .3s ease !important}');
    add('.grid:not(.list) .card .card-img img{object-position:' + focus + ';width:100%;height:100%;object-fit:cover;' +
        'transition:transform .55s cubic-bezier(.22,.75,.25,1),width .45s ease,height .45s ease,opacity .45s ease !important;will-change:transform}');
    add(c.hoverLift
      ? '.grid:not(.list) .card:hover .card-img img.loaded{transform:scale(1.06)}'
      : '.grid:not(.list) .card:hover .card-img img.loaded{transform:none}');
    add('.grid:not(.list) .card .card-img::after{background:linear-gradient(to top,rgba(9,9,13,.97) 0%,rgba(9,9,13,.88) 17%,rgba(9,9,13,.4) 33%,transparent 52%)}');

    add('.grid:not(.list) .card .card-body{position:absolute;left:0;right:0;bottom:0;z-index:3;padding:15px 14px 13px;display:flex;flex-direction:column;gap:7px}');
    add('.grid:not(.list) .card .card-body::before{content:"";position:absolute;z-index:-1;inset:-34px 0 0 0;pointer-events:none;' +
        'backdrop-filter:blur(10px) saturate(1.2);-webkit-backdrop-filter:blur(10px) saturate(1.2);' +
        '-webkit-mask-image:linear-gradient(to top,#000 58%,transparent);mask-image:linear-gradient(to top,#000 58%,transparent)}');
    add('.grid:not(.list) .card .card-title{margin:0;font-size:13px;font-weight:600;letter-spacing:0;color:#fff;text-shadow:0 1px 10px rgba(0,0,0,.55)}');

    add('.grid:not(.list) .card .card-desc, .grid:not(.list) .card .card-details, .grid:not(.list) .card .card-tags, .grid:not(.list) .card .card-meta{' +
        'max-height:0;opacity:0;transform:translateY(6px);overflow:hidden;margin-top:0 !important;' +
        'transition:max-height .35s cubic-bezier(.2,.75,.25,1),opacity .3s ease,transform .35s cubic-bezier(.2,.75,.25,1),margin .35s ease !important;' +
        'pointer-events:none}');
    add('.grid:not(.list) .card:hover .card-desc, .grid:not(.list) .card:hover .card-details, .grid:not(.list) .card:hover .card-tags, .grid:not(.list) .card:hover .card-meta{' +
        'max-height:200px;opacity:1;transform:translateY(0);margin-top:4px !important;pointer-events:auto}');

    if (!c.showSub) {
      add('.grid:not(.list) .card .card-sub{max-height:0;opacity:0;transform:translateY(6px);overflow:hidden;margin-top:0 !important;' +
          'transition:max-height .35s cubic-bezier(.2,.75,.25,1),opacity .3s ease,transform .35s cubic-bezier(.2,.75,.25,1),margin .35s ease !important;pointer-events:none}');
      add('.grid:not(.list) .card:hover .card-sub{max-height:200px;opacity:1;transform:translateY(0);margin-top:4px !important;pointer-events:auto}');
    } else {
      add('.grid:not(.list) .card .card-sub{display:flex;margin-top:4px;font-size:11px;color:rgba(255,255,255,.62)}.grid:not(.list) .card .card-sub .dot{background:rgba(255,255,255,.5)}');
    }

    add('.grid:not(.list) .card .card-foot{gap:8px}');
    add('.grid:not(.list) .card .card-price{align-items:center;gap:8px}');
    add('.grid:not(.list) .card .card-price .disc{padding:3px 7px;border-radius:6px;font-size:11px;font-weight:800;background:var(--gcx-disc);color:var(--gcx-disc-ink)}');
    add(c.showOld
      ? '.grid:not(.list) .card .card-price .old{display:inline;font-size:11px;color:rgba(255,255,255,.5)}'
      : '.grid:not(.list) .card .card-price .old{display:none}');
    add('.grid:not(.list) .card .card-price .new{background:none !important;-webkit-text-fill-color:#fff;color:#fff;font-family:var(--font);font-size:13px;font-weight:700}');
    add('.grid:not(.list) .card .card-price .new.free,.grid:not(.list) .card .card-price .new[style]{-webkit-text-fill-color:var(--gcx-disc);color:var(--gcx-disc)}');

    if (c.showPlatform) {
      add('.grid:not(.list) .card .card-cta,.grid:not(.list) .card .card-cta.owned,.grid:not(.list) .card:hover .card-cta{' +
          'flex:none;width:16px;height:16px;min-width:0;padding:0;border-radius:0;transform:none;box-shadow:none;' +
          'background:rgba(255,255,255,.72);-webkit-mask:var(--gcx-win) center/contain no-repeat;mask:var(--gcx-win) center/contain no-repeat}');
      add('.grid:not(.list) .card .card-cta>*{display:none}');
    } else {
      add('.grid:not(.list) .card .card-cta{display:none}');
    }

    add('.grid:not(.list) .card .card-badges{top:10px;left:10px;gap:4px}');
    add('.grid:not(.list) .card .card-badge{padding:3px 8px;font-size:9.5px;background:rgba(10,10,14,.55)}');
    add('.grid:not(.list) .card .card-badge.owned{background:rgba(16,185,129,.85)}');

    /* Remaining-time chip: default max-width 32px centers the icon; expands on hover */
    add('.grid:not(.list) .card .card-sublen{top:10px;right:10px;bottom:auto;left:auto;' +
        'display:flex;align-items:center;height:32px;padding:0 9px;border-radius:16px;box-sizing:border-box;' +
        'overflow:hidden;white-space:nowrap;line-height:1;cursor:pointer;z-index:10;' +
        'background:rgba(10,10,14,.55);border:1px solid rgba(255,255,255,.1);max-width:32px;' +
        'transition:max-width .35s cubic-bezier(.25,.1,.25,1),padding .35s ease,background-color .25s ease,box-shadow .25s ease !important}');
    add('.grid:not(.list) .card .card-sublen:hover{max-width:200px;padding:0 10px;background:rgba(10,10,14,.85);box-shadow:0 4px 12px rgba(0,0,0,.3)}');
    add('.grid:not(.list) .card .card-sublen svg,.grid:not(.list) .card .card-sublen .icon,' +
        '.grid:not(.list) .card .card-sublen .card-sublen-icon{flex:none;width:14px !important;height:14px !important;min-width:14px;min-height:14px;margin:0;display:block}');
    add('.grid:not(.list) .card .card-sublen .text,' +
        '.grid:not(.list) .card .card-sublen > span:not(.icon):not(svg){' +
        'opacity:0;max-width:0;overflow:hidden;margin-left:0;display:inline-block;vertical-align:middle;' +
        'transition:opacity .25s ease,max-width .35s cubic-bezier(.25,.1,.25,1),margin-left .35s ease !important}');
    add('.grid:not(.list) .card .card-sublen:hover .text,' +
        '.grid:not(.list) .card .card-sublen:hover > span:not(.icon):not(svg){opacity:1;max-width:150px;margin-left:6px}');

    /* Wishlist heart; :has() detects a sibling countdown chip and pushes the heart down */
    add('.grid:not(.list) .card .card-wish{top:10px;right:10px;width:32px;height:32px;border-radius:50%;' +
        'background:rgba(10,10,14,.55);border:1px solid rgba(255,255,255,.1);' +
        'display:flex;align-items:center;justify-content:center;z-index:10;' +
        'transition:opacity .22s ease,transform .28s cubic-bezier(.2,.75,.25,1),background-color .25s ease,top .3s ease !important}');
    add('.grid:not(.list) .card:has(.card-sublen) .card-wish, ' +
        '.grid:not(.list) .card:has([class*="sublen"]) .card-wish, ' +
        '.grid:not(.list) .card:has([class*="countdown"]) .card-wish { top:50px !important; }');
    add('.grid:not(.list) .card .card-wish svg{width:14px !important;height:14px !important;min-width:14px;min-height:14px;display:block}');

    if (c.wishOnHover) {
      add('.grid:not(.list) .card .card-wish{opacity:0;transform:scale(.88)}');
      add('.grid:not(.list) .card:hover .card-wish,.grid:not(.list) .card .card-wish.active{opacity:1;transform:none}');
    }

    /* ---------- LIST: Compact rows with full-row background ---------- */
    if (c.styleList) {
      add('.grid.list{gap:8px}');

      add('.grid.list .card{position:relative;overflow:hidden;min-height:78px;padding:12px 16px;' +
          'border-radius:calc(var(--gcx-r) - 2px);background:var(--surface);border:1px solid var(--border);box-shadow:none;' +
          'transition:transform .28s cubic-bezier(.2,.75,.25,1),border-color .28s ease,box-shadow .28s ease !important;' +
          'will-change:transform}');
      add('.grid.list .card:hover{transform:translateX(3px);border-color:var(--border-2);box-shadow:0 8px 22px rgba(0,0,0,.18)}');

      /* Cover image stretched across the whole row, blurred according to settings */
      add('.grid.list .card .card-img{position:absolute;inset:0;flex:none;width:auto;min-width:0;aspect-ratio:auto;' +
          'border-radius:inherit;overflow:hidden;transition:none !important}');
      add('.grid.list .card .card-img img{object-position:' + focus + ';width:100%;height:100%;object-fit:cover;' +
          'filter:' + listFilter + ';transform:' + listScale + ';' +
          'transition:none !important;will-change:auto}');
      /* Reduced overlay to prevent image from being too dark */
      add('.grid.list .card .card-img::after{background:linear-gradient(to right,' +
          'rgba(9,9,13,.35) 0%,rgba(9,9,13,.20) 55%,rgba(9,9,13,.10) 100%)}');
      add('.grid.list .card .card-badges{display:none}');

      /* Content sits above the background */
      add('.grid.list .card .card-body{position:relative;z-index:2;padding:2px 0}');
      add('.grid.list .card .card-title{font-size:14.5px;font-weight:650;color:#fff !important;text-shadow:0 2px 8px rgba(0,0,0,.85)}');
      add('.grid.list .card .card-sub{font-size:12px;color:rgba(255,255,255,.85) !important;text-shadow:0 1px 4px rgba(0,0,0,.7)}');
      add('.grid.list .card .card-price{align-items:center;gap:8px}');
      add('.grid.list .card .card-price .disc{padding:3px 7px;border-radius:6px;font-size:11px;font-weight:800;background:var(--gcx-disc);color:var(--gcx-disc-ink)}');
      add('.grid.list .card .card-price .new{background:none !important;-webkit-text-fill-color:#fff !important;color:#fff !important;font-family:var(--font);font-size:14px;font-weight:700;text-shadow:0 2px 6px rgba(0,0,0,.85)}');
      add('.grid.list .card .card-price .new.free,.grid.list .card .card-price .new[style]{-webkit-text-fill-color:var(--gcx-disc) !important;color:var(--gcx-disc) !important}');

      /* Subscription chip is moved into the price area in list mode */
      add('.grid.list .card .card-foot .card-sublen{position:static;max-width:none;width:auto;height:auto;border-radius:6px;flex:none;order:0;margin:0;padding:4px 10px;gap:5px;white-space:nowrap;' +
          'font-size:11px;color:rgba(255,255,255,.86) !important;background:rgba(255,255,255,.14) !important;border:1px solid rgba(255,255,255,.22) !important;' +
          'backdrop-filter:none;-webkit-backdrop-filter:none;' +
          'transition:background-color .3s ease,color .3s ease,border-color .3s ease,opacity .3s ease,transform .3s cubic-bezier(.2,.75,.25,1) !important}');

      add('.grid.list .card .card-wish{top:6px;right:6px;width:22px;height:22px;opacity:0;' +
          'transition:opacity .22s ease,transform .28s cubic-bezier(.2,.75,.25,1) !important}');
      add('.grid.list .card:hover .card-wish,.grid.list .card .card-wish.active{opacity:1}');

      if (c.showPlatform) {
        add('.grid.list .card .card-cta,.grid.list .card .card-cta.owned,.grid.list .card:hover .card-cta{' +
            'flex:none;width:16px;height:16px;min-width:0;padding:0;border-radius:0;transform:none;box-shadow:none;' +
            'background:rgba(255,255,255,.8);-webkit-mask:var(--gcx-win) center/contain no-repeat;mask:var(--gcx-win) center/contain no-repeat}');
        add('.grid.list .card .card-cta>*{display:none}');
      } else {
        add('.grid.list .card .card-cta{display:none}');
      }

      /* Whole-row slanted status stripes (list only).
         How the motion is produced matters a lot here:

         1) The stripes are painted ONCE across an oversized pseudo-element and then
            slid with a transform. Animating background-position instead makes
            Chromium treat the gradient as a tile of the element size
            (background-size:auto == 100% 100%) and RE-REPEAT it: the tile edges do
            not line up, so a horizontal seam used to cut every diagonal band and
            swept down the row once per loop ("broken" stripes, jerky motion).
            A transform keeps one continuous paint and runs on the compositor, so it
            is sub-pixel smooth and never repaints.

         2) The bands repeat every 28px along their 45° normal, so translating by
            19.799px on both axes (28 * cos45) is exactly one period: the loop is
            seamless — no jump when it restarts.

         The animation is deliberately NOT listed in the reduced-motion block below:
         Windows reports `prefers-reduced-motion: reduce` whenever its "animation
         effects" switch is off, which used to freeze these stripes. The stripeAnim
         setting is the opt-out instead. */
      add('@keyframes gcxStripeFlow{from{transform:translate3d(0,0,0)}' +
          'to{transform:translate3d(19.799px,-19.799px,0)}}');
      add('.grid.list .card.gcx-card-outdated::before,' +
          '.grid.list .card.gcx-card-updating::before{content:"";position:absolute;inset:-40px;z-index:1;pointer-events:none;' +
          'background-repeat:no-repeat !important;background-size:auto !important}');
      if (c.stripeAnim) {
        add('.grid.list .card.gcx-card-outdated::before,' +
            '.grid.list .card.gcx-card-updating::before{' +
            'animation:gcxStripeFlow 1.4s linear infinite !important;will-change:transform}');
      }
      add('.grid.list .card.gcx-card-updating::before{background-image:repeating-linear-gradient(45deg,' +
          'rgba(100,180,255,.18) 0px,rgba(100,180,255,.18) 14px,transparent 14px,transparent 28px) !important}');
      add('.grid.list .card.gcx-card-outdated::before{background-image:repeating-linear-gradient(45deg,' +
          'rgba(255,60,60,.18) 0px,rgba(255,60,60,.18) 14px,transparent 14px,transparent 28px) !important}');

      /* Outdated rows: not clickable into detail, no hover shift */
      add('.grid.list .card.gcx-card-outdated{cursor:not-allowed !important;box-shadow:0 0 0 1px rgba(255,60,60,.4) !important}');
      add('.grid.list .card.gcx-card-outdated:hover{transform:none !important;border-color:var(--border) !important;box-shadow:0 0 0 1px rgba(255,60,60,.4) !important}');
    }

    /* Accessibility: respect reduced motion preferences for the hover / reveal transitions.
       The status stripes are excluded on purpose (see above): with Windows "animation
       effects" off, reduce is always reported and the updating / outdated rows would
       stay frozen forever. Turn them off with the stripeAnim setting instead. */
    add('@media (prefers-reduced-motion:reduce){' +
        '.grid .card,.grid .card .card-img,.grid .card .card-img img,.grid .card .card-wish,.grid .card .card-sublen,.grid .card .card-desc,.grid .card .card-details{transition:none !important}' +
        '}');

    /* Hover popup detail page animation (applied via JS) */
    add('@keyframes gcxPopupIn { from { opacity: 0; transform: translateY(12px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }');
    add('.gcx-popup-anim { animation: gcxPopupIn 0.35s cubic-bezier(0.2, 0.75, 0.25, 1) both !important; }');

    return css.join('\n');
  }

  /* Halloween / Christmas card themes are driven by body[data-fest]. */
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

  /* Move the remaining-time chip into the foot in list mode */
  var gridEl = null, gridObserver = null, gridClassObserver = null, moveSublen = false;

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

  /* Move the status chip to the info area, colour its dot, hide NEW / OWNED badges.
     Nothing here may depend on the translated label. The app renders the chip as
     <span class="card-status updating" data-status="updating">localised text</span>,
     i.e. a locale-independent attribute AND a state class next to the label, so those
     are read first. The text is only a last resort for unknown builds — it used to be
     the only signal, which broke as soon as the UI language changed (in fact only en
     and zh ship status strings today; every other locale falls back to one of them). */
  var STATUS_CLASSES = ['gcx-status-available', 'gcx-status-updating', 'gcx-status-outdated'];

  var STATUS_ALIASES = {
    available: 'available', ready: 'available', playable: 'available', ok: 'available',
    updating: 'updating', update: 'updating', upgrading: 'updating',
    outdated: 'outdated', expired: 'outdated', expire: 'outdated', deprecated: 'outdated',
    obsolete: 'outdated', stale: 'outdated'
  };
  var STATUS_TEXT = [
    ['updating', /更新中|正在更新|updat|upgrad/i],
    ['outdated', /过时|过期|outdat|obsolet|expir|deprecat|stale/i],
    ['available', /可用|availab|ready|playable/i]
  ];

  /* "outdated" / "status-outdated" / "gcx-status-outdated" -> "outdated".
     Our own gcx-* classes are skipped so a stale one can never be read back as state. */
  function statusAlias(v) {
    v = String(v == null ? '' : v).toLowerCase().trim();
    if (!v) return null;
    if (STATUS_ALIASES[v]) return STATUS_ALIASES[v];
    var parts = v.split(/[^a-z]+/);
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i] || parts[i] === 'gcx') continue;
      if (STATUS_ALIASES[parts[i]]) return STATUS_ALIASES[parts[i]];
    }
    return null;
  }

  function statusState(chip) {
    /* 1. the attribute the app itself writes (locales cannot affect it) */
    var s = statusAlias(chip.getAttribute('data-status'));
    if (s) return s;

    /* 2. the state class the app puts next to the label (our own classes never count) */
    var cls = chip.classList;
    if (cls && cls.length) {
      for (var i = 0; i < cls.length; i++) {
        if (/^gcx-/.test(cls[i])) continue;
        s = statusAlias(cls[i]);
        if (s) return s;
      }
    }

    /* 3. last resort: the label itself */
    var t = (chip.textContent || '').replace(/\s+/g, ' ');
    for (var j = 0; j < STATUS_TEXT.length; j++) {
      if (STATUS_TEXT[j][1].test(t)) return STATUS_TEXT[j][0];
    }
    return null;
  }

  function colourStatus(status) {
    var state = statusState(status);
    var want = state ? 'gcx-status-' + state : null;

    /* keep our own class in sync without touching anything that already matches:
       every write here can wake the observer, so no-op writes are avoided */
    STATUS_CLASSES.forEach(function (cls) {
      var on = cls === want;
      if (on !== status.classList.contains(cls)) status.classList.toggle(cls, on);
    });

    var card = status.closest ? status.closest('.card') : null;
    if (!card) return;

    var isUpdating = state === 'updating';
    var isOutdated = state === 'outdated';
    if (isUpdating !== card.classList.contains('gcx-card-updating')) {
      card.classList.toggle('gcx-card-updating', isUpdating);
    }
    if (isOutdated !== card.classList.contains('gcx-card-outdated')) {
      card.classList.toggle('gcx-card-outdated', isOutdated);
    }
    var blocked = isOutdated ? '1' : null;
    if ((card.getAttribute('data-gcx-blocked') || null) !== blocked) {
      if (blocked) card.setAttribute('data-gcx-blocked', blocked);
      else card.removeAttribute('data-gcx-blocked');
    }
  }

  function processCardExtras() {
    if (!gridEl) return;
    Array.prototype.forEach.call(gridEl.querySelectorAll('.card'), function (card) {
      var body = card.querySelector('.card-body');
      var status = card.querySelector('.card-status');
      if (body && status && status.parentNode !== body) {
        var title = body.querySelector('.card-title');
        body.insertBefore(status, title || body.firstChild);
        if (!status.classList.contains('gcx-status-in-body')) status.classList.add('gcx-status-in-body');
        if (!body.hasAttribute('data-gcx-status-moved')) body.setAttribute('data-gcx-status-moved', '1');
      } else if (body && status && status.parentNode === body) {
        if (!status.classList.contains('gcx-status-in-body')) status.classList.add('gcx-status-in-body');
      }
      if (status) colourStatus(status);

      /* Hide the NEW / OWNED badges, again without reading the localised label:
         the app renders OWNED as <span class="card-badge owned"> and NEW as a plain
         <span class="card-badge"> with no modifier class, so the class list identifies
         both. Other badges (e.g. the "upd" chip the app adds for pending updates) are
         left untouched. */
      Array.prototype.forEach.call(card.querySelectorAll('.card-badge, [class*="badge"], .badge'), function (b) {
        if (b.classList.contains('gcx-hide')) return;

        var tokens = (typeof b.className === 'string' ? b.className.toLowerCase() : '').split(/\s+/);
        var has = function (tok) { return tokens.indexOf(tok) !== -1; };
        var flag = String(b.getAttribute('data-badge') || b.getAttribute('data-type') || '').toLowerCase();
        var t = (b.textContent || '').replace(/\s+/g, ' ').trim().toUpperCase();

        /* a bare .card-badge with no modifier class is how the app renders NEW */
        var bare = tokens.length === 1 && tokens[0] === 'card-badge';
        var isOwned = has('owned') || has('purchased') || flag === 'owned' ||
                      t === 'OWNED' || t === '已拥有' || t === '所有済み';
        var isNew = !isOwned && (bare || has('new') || flag === 'new' || t === 'NEW' || t === '新' ||
                      t === '新品' || t === '新着' || t === 'НОВОЕ' || t === 'NUEVO' ||
                      t === 'NEU' || t === 'NOVO' || t === 'YENİ');

        if (isNew || isOwned) {
          b.classList.add('gcx-hide');
          b.setAttribute('data-gcx-badge-hidden', '1');
        }
      });
    });
  }

  function restoreCardExtras() {
    if (!gridEl) return;
    Array.prototype.forEach.call(gridEl.querySelectorAll('.card'), function (card) {
      card.classList.remove('gcx-card-updating', 'gcx-card-outdated');
      card.removeAttribute('data-gcx-blocked');

      var status = card.querySelector('.card-status.gcx-status-in-body');
      if (status) {
        var target = card.querySelector('.card-badges') || card.querySelector('.card-img');
        if (target) target.insertBefore(status, target.firstChild);
        status.classList.remove('gcx-status-in-body');
        STATUS_CLASSES.forEach(function (cls) { status.classList.remove(cls); });
        var body = card.querySelector('.card-body');
        if (body) body.removeAttribute('data-gcx-status-moved');
      }
      Array.prototype.forEach.call(card.querySelectorAll('.card-badge.gcx-hide'), function (b) {
        b.classList.remove('gcx-hide');
        b.removeAttribute('data-gcx-badge-hidden');
      });
    });
  }

  var gridDebounce = null;
  function scheduleProcess() {
    if (gridDebounce) return;
    gridDebounce = setTimeout(function () {
      gridDebounce = null;
      placeSublen();
      processCardExtras();
    }, 50);
  }

  function watchGrid() {
    if (gridObserver) return;
    gridEl = document.getElementById('grid');
    if (!gridEl || !window.MutationObserver) return;

    // Observe deeply so language text swaps are caught, and watch the two attributes the
    // status lives in so a card that changes state in place is picked up as well.
    // processCardExtras() only writes when a value actually differs, so these writes
    // cannot feed the observer into a loop.
    gridObserver = new MutationObserver(scheduleProcess);
    gridObserver.observe(gridEl, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['data-status', 'class']
    });

    gridClassObserver = new MutationObserver(function () {
      placeSublen();
      processCardExtras();
    });
    gridClassObserver.observe(gridEl, { attributes: true, attributeFilter: ['class'] });

    processCardExtras();
  }
  function unwatchGrid() {
    if (gridObserver) { gridObserver.disconnect(); gridObserver = null; }
    if (gridClassObserver) { gridClassObserver.disconnect(); gridClassObserver = null; }
    if (gridDebounce) { clearTimeout(gridDebounce); gridDebounce = null; }
    restoreCardExtras();
    moveSublen = false;
    placeSublen();
  }

  /*
   * Detect and animate the game detail hover popup.
   * The app creates a large popup containing "LAUNCH COUNT" or uses a class with
   * "popup / hover / preview". We intercept mouseover, wait for the DOM to render,
   * then apply our keyframe animation class.
   */
  var popupAnimator = function (e) {
    if (!e.target || !e.target.closest || !e.target.closest('.card')) return;

    setTimeout(function () {
      var popups = document.querySelectorAll('body > div');
      for (var i = 0; i < popups.length; i++) {
        var p = popups[i];
        // Skip app UI elements
        if (p.id === 'app' || p.id === 'grid' || (p.className && p.className.indexOf && p.className.indexOf('ui-') > -1) || p.className === 'logo-fly') continue;

        if (p.style.display !== 'none' && p.style.opacity !== '0') {
          var isPopup = (p.textContent && p.textContent.indexOf('LAUNCH COUNT') !== -1) ||
                        (typeof p.className === 'string' && /(hover|popup|preview|detail)/i.test(p.className));

          if (isPopup && !p.classList.contains('gcx-popup-anim')) {
            p.classList.add('gcx-popup-anim');
          }
        }
      }
    }, 20);
  };

  /*
   * Block clicks into the detail view for "outdated" rows.
   * Only applies in the list layout; grid cards stay fully clickable.
   * The state is read from the status chip at click time (data-status / state class),
   * so it can never go stale and never depends on the interface language.
   * Inner controls (wishlist / platform icon / countdown chip) remain clickable.
   */
  function blockOutdatedClick(e) {
    if (!e.target || !e.target.closest) return;
    var card = e.target.closest('.card');
    if (!card) return;
    var grid = card.closest('.grid');
    if (!grid || !grid.classList.contains('list')) return;
    var chip = card.querySelector('.card-status');
    if (!chip || statusState(chip) !== 'outdated') return;
    var inner = e.target.closest('.card-wish, .card-cta, .card-sublen, button, input, select, textarea');
    if (inner && inner !== card && card.contains(inner)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  return {
    id: 'store-card-style',
    name: 'Store Card Style',
    version: '1.14.0',
    description: 'Epic-style store cards and compact list rows with a softly blurred full-row cover background (toggle and adjust blur in settings). Only the list layout marks updating / outdated rows with whole-row slanted stripes that scroll smoothly and seamlessly (compositor transform, so they keep moving even when Windows animation effects are off; see settings), and outdated rows cannot be clicked into the detail view. Status and badges are read from the app\'s data attributes and classes, so the styling is independent of the interface language. Grid cards carry no status effects.',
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
      processCardExtras();

      // Global listeners for hover popup animation and outdated-row click blocking
      document.addEventListener('mouseover', popupAnimator, true);
      document.addEventListener('click', blockOutdatedClick, true);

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
          { key: 'listBlurOn', type: 'switch', label: 'Enable list background blur', default: DEFAULTS.listBlurOn },
          { key: 'listBlur', type: 'number', label: 'List background blur amount (px)', default: DEFAULTS.listBlur, min: 0, max: 20 },
          { key: 'stripeAnim', type: 'switch', label: 'Scroll the updating / outdated stripes', default: DEFAULTS.stripeAnim },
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
        processCardExtras();
      });
    },
    deactivate: function () {
      if (festObserver) { festObserver.disconnect(); festObserver = null; }
      restoreFest();
      unwatchGrid();
      document.removeEventListener('mouseover', popupAnimator, true);
      document.removeEventListener('click', blockOutdatedClick, true);
    }
  };
})();
return plugin;