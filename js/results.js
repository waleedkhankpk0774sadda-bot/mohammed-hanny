/* ===================================================================
   PROGRESS WITH PURPOSE - REAL CLIENT RESULTS
   Language-independent image and data loading.

   Features:
   - English and Arabic support
   - Stable image URLs independent of translated page paths
   - Responsive WebP/JPG images
   - Before-and-after transformation gallery
   - Carousel, swipe and keyboard navigation
   - Full-screen image viewer
   - Respects client privacy and permission settings
   - Hides section if data cannot be loaded

   Recommended hosting: Cloudflare Pages or another web server.
   =================================================================== */

(function () {
  'use strict';

  /* ---------- SECTION ---------- */

  var section = document.querySelector('[data-results]');
  if (!section) return;

  var track = section.querySelector('[data-results-track]');
  if (!track) return;

  /* ---------- TRANSLATION ---------- */

  var T = function (en, ar) {
    return (window.PWP_T || function (x) {
      return x;
    })(en, ar);
  };

  var AR = !!window.PWP_AR;
  var GRID = section.getAttribute('data-layout') === 'grid';

  /* ---------- LANGUAGE-INDEPENDENT ASSET ROOT ---------- */

  /*
     Find the website root using this JavaScript file's URL.

     Example:
     Website: https://example.com/
     Script:  https://example.com/js/results.js
     Root:    https://example.com/

     If hosted in a subdirectory:
     Script:  https://example.com/website/js/results.js
     Root:    https://example.com/website/

     This avoids depending on the current translated page URL.
  */

  var scriptElement = document.currentScript;

  if (!scriptElement) {
    var scripts = document.getElementsByTagName('script');

    for (var s = 0; s < scripts.length; s++) {
      if (/\/js\/results\.js(?:[?#]|$)/i.test(scripts[s].src)) {
        scriptElement = scripts[s];
        break;
      }
    }
  }

  var siteRoot;

  try {
    siteRoot = scriptElement && scriptElement.src
      ? new URL('../', scriptElement.src)
      : new URL('/', window.location.origin);
  } catch (error) {
    siteRoot = new URL('/', window.location.origin);
  }

  /*
     Optional data-root override.

     Example:
     data-root="/"
     data-root="/website/"
     data-root="https://your-domain.com/"

     If omitted, the root is detected automatically.
  */

  var configuredRoot = section.getAttribute('data-root');

  var assetRoot;

  try {
    assetRoot = configuredRoot
      ? new URL(configuredRoot, siteRoot)
      : siteRoot;
  } catch (error) {
    assetRoot = siteRoot;
  }

  if (!assetRoot.pathname.endsWith('/')) {
    assetRoot.pathname += '/';
  }

  /*
     Resolve image and JSON paths independently of the
     current language page URL.
  */

  function assetUrl(path) {
    if (typeof path !== 'string' || !path.trim()) {
      throw new Error('Invalid asset path');
    }

    return new URL(path.trim(), assetRoot).href;
  }

  /* ---------- CONFIGURATION ---------- */

  var src = section.getAttribute('data-src') || 'data/results.json';

  var items = [];
  var current = 0;

  var dialog = null;
  var lbImg = null;
  var lbSource = null;
  var lbCount = null;
  var lastFocus = null;

  var cards = [];
  var dots = [];

  var timer = null;
  var inView = false;
  var lastTouch = 0;
  var hovering = false;
  var dragged = false;

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- HELPERS ---------- */

  function el(tag, cls, text) {
    var n = document.createElement(tag);

    if (cls) n.className = cls;
    if (text) n.textContent = text;

    return n;
  }

  function has(v) {
    return typeof v === 'string' && v.trim() !== '';
  }

  function icon(path) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
  }

  /* ---------- IMAGE LOADING ---------- */

  function picture(item, sizes, large) {
    if (!item.image || !has(item.image.base)) {
      return el('span', 'results-image-error', 'Image unavailable');
    }

    var base = assetUrl(item.image.base);

    var pic = document.createElement('picture');

    var source = document.createElement('source');

    source.type = 'image/webp';

    source.srcset = large
      ? base + '-1100.webp'
      : base + '-640.webp 640w, ' +
        base + '-1100.webp 1100w';

    if (!large) {
      source.sizes = sizes;
    }

    pic.appendChild(source);

    var img = document.createElement('img');

    img.src = base + '-1100.jpg';

    img.width = Number(item.image.width) || 1100;
    img.height = Number(item.image.height) || 800;

    img.alt =
      (AR && item.alt_ar) ||
      item.alt ||
      T(
        'Online Coaching before and after result',
        'نتيجة تدريب أونلاين قبل وبعد'
      );

    img.decoding = 'async';

    img.setAttribute('translate', 'no');

    if (!large) {
      img.loading = 'lazy';
    }

    pic.appendChild(img);

    return pic;
  }

  /* ---------- RESULT DETAILS ---------- */

  function details(item) {
    var rows = [];

    /* Arabic pages use the *_ar text when it is filled in */
    var pick = function (key) {
      return (AR && has(item[key + '_ar'])) ? item[key + '_ar'] : item[key];
    };

    [
      ['goal', T('Goal', 'الهدف')],
      ['timePeriod', T('Duration', 'المدة')],
      ['measurableResult', T('Main result', 'النتيجة الرئيسية')]
    ].forEach(function (field) {
      var value = pick(field[0]);
      if (has(value)) rows.push([field[1], value]);
    });

    var wrap = document.createDocumentFragment();

    if (rows.length) {
      var dl = el('dl', 'results-details');

      rows.forEach(function (r) {
        dl.appendChild(el('dt', '', r[0]));
        dl.appendChild(el('dd', '', r[1]));
      });

      wrap.appendChild(dl);
    }

    if (
      has(item.quote) &&
      item.permissionConfirmed === true
    ) {
      wrap.appendChild(
        el('p', 'results-quote', '\u201C' + pick('quote') + '\u201D')
      );
    }

    return wrap;
  }

  /* ---------- CAROUSEL LAYOUT ---------- */

  function layout() {
    var n = items.length;
    if (!n) return;

    var half = n / 2;

    cards.forEach(function (li, i) {
      var o = i - current;

      if (o > half) o -= n;
      if (o < -half) o += n;

      var a = Math.abs(o);

      li.style.setProperty('--o', o);
      li.style.setProperty('--a', Math.min(a, 3));

      li.style.zIndex = String(20 - a);

      li.classList.toggle('is-active', o === 0);
      li.classList.toggle('is-far', a > 2);

      var b = li.querySelector('button');

      if (!b) return;

      b.setAttribute(
        'aria-label',
        o === 0
          ? T(
              'Open result ' + (i + 1) + ' of ' + n + ' larger',
              'عرض النتيجة ' + (i + 1) + ' من ' + n + ' بحجم أكبر'
            )
          : T(
              'Show result ' + (i + 1) + ' of ' + n,
              'إظهار النتيجة ' + (i + 1) + ' من ' + n
            )
      );

      b.tabIndex = o === 0 ? 0 : -1;
    });

    dots.forEach(function (d, i) {
      d.classList.toggle('on', i === current);

      d.setAttribute(
        'aria-current',
        i === current ? 'true' : 'false'
      );
    });
  }

  function go(i) {
    if (!items.length) return;

    current = (i + items.length) % items.length;

    layout();
  }

  /* ---------- AUTO CAROUSEL ---------- */

  function tick() {
    if (
      !inView ||
      hovering ||
      reduce ||
      (dialog && dialog.open) ||
      Date.now() - lastTouch < 5000
    ) {
      return;
    }

    go(current + 1);
  }

  /* ---------- RENDER RESULTS ---------- */

  function render() {
    track.className = GRID
      ? 'results-grid'
      : 'results-stage';

    track.setAttribute(
      'aria-label',
      T('Client transformations', 'تحولات العملاء')
    );

    if (!GRID) {
      track.setAttribute('role', 'group');

      track.setAttribute(
        'aria-roledescription',
        'carousel'
      );

      track.tabIndex = 0;
    }

    items.forEach(function (item, i) {
      var li = el('li', 'results-card');

      var btn = el('button', 'results-open');

      btn.type = 'button';

      btn.setAttribute('data-index', String(i));

      btn.appendChild(
        picture(
          item,
          GRID
            ? '(min-width: 900px) 380px, 50vw'
            : '(min-width: 900px) 340px, 70vw',
          false
        )
      );

      if (GRID) {
        btn.setAttribute(
          'aria-label',
          T(
            'Open result ' + (i + 1) + ' larger',
            'عرض النتيجة ' + (i + 1) + ' بحجم أكبر'
          )
        );
      }

      li.appendChild(btn);

      if (GRID) li.appendChild(details(item));

      track.appendChild(li);

      cards.push(li);
    });

    if (GRID) {
      section.hidden = false;

      document.dispatchEvent(
        new CustomEvent('pwp:content')
      );

      return;
    }

    /* ---------- NAVIGATION ---------- */

    var nav = el('div', 'results-nav');

    var prev = el('button', 'results-arrow');

    prev.type = 'button';

    prev.setAttribute(
      'aria-label',
      T('Previous result', 'النتيجة السابقة')
    );

    prev.innerHTML = icon('M15 5l-7 7 7 7');

    var dotWrap = el('div', 'results-dots');

    items.forEach(function (_, i) {
      var d = el('button', 'results-dot');

      d.type = 'button';

      d.setAttribute(
        'aria-label',
        T('Go to result ', 'اذهب إلى النتيجة ') + (i + 1)
      );

      d.addEventListener('click', function () {
        lastTouch = Date.now();

        go(i);
      });

      dotWrap.appendChild(d);

      dots.push(d);
    });

    var next = el('button', 'results-arrow');

    next.type = 'button';

    next.setAttribute(
      'aria-label',
      T('Next result', 'النتيجة التالية')
    );

    next.innerHTML = icon('M9 5l7 7-7 7');

    prev.addEventListener('click', function () {
      lastTouch = Date.now();

      go(current - 1);
    });

    next.addEventListener('click', function () {
      lastTouch = Date.now();

      go(current + 1);
    });

    nav.appendChild(prev);
    nav.appendChild(dotWrap);
    nav.appendChild(next);

    track.parentNode.insertBefore(
      nav,
      track.nextSibling
    );

    layout();

    section.hidden = false;

    /* ---------- SWIPE / DRAG ---------- */

    var sx = null;

    track.addEventListener('pointerdown', function (e) {
      sx = e.clientX;

      dragged = false;

      lastTouch = Date.now();
    });

    track.addEventListener('pointermove', function (e) {
      if (sx === null) return;

      var d = e.clientX - sx;

      if (Math.abs(d) > 40) {
        dragged = true;

        go(current + (d < 0 ? 1 : -1));

        sx = e.clientX;

        lastTouch = Date.now();
      }
    });

    ['pointerup', 'pointercancel', 'pointerleave'].forEach(
      function (t) {
        track.addEventListener(t, function () {
          sx = null;

          if (t === 'pointerleave') {
            hovering = false;
          }
        });
      }
    );

    track.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse') {
        hovering = true;
      }
    });

    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        lastTouch = Date.now();

        go(current - 1);
      }

      if (e.key === 'ArrowRight') {
        lastTouch = Date.now();

        go(current + 1);
      }
    });

    /* ---------- ENTRANCE ANIMATION ---------- */

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            inView = en.isIntersecting;

            if (en.isIntersecting) {
              track.classList.add('is-in');
            }
          });
        },
        { threshold: 0.35 }
      ).observe(track);
    } else {
      inView = true;

      track.classList.add('is-in');
    }

    timer = setInterval(tick, 3600);

    document.dispatchEvent(
      new CustomEvent('pwp:content')
    );

    if (window.location.hash === '#results') {
      section.scrollIntoView();
    }
  }

  /* ---------- LIGHTBOX ---------- */

  function buildDialog() {
    dialog = el('dialog', 'results-lightbox');

    dialog.setAttribute(
      'aria-label',
      T('Client result', 'نتيجة عميل')
    );

    var frame = el('div', 'results-lightbox-frame');

    var pic = document.createElement('picture');

    lbSource = document.createElement('source');

    lbSource.type = 'image/webp';

    lbImg = document.createElement('img');

    lbImg.decoding = 'async';

    lbImg.setAttribute('translate', 'no');

    pic.appendChild(lbSource);
    pic.appendChild(lbImg);

    frame.appendChild(pic);

    var close = el('button', 'results-lb-btn results-lb-close');

    close.type = 'button';

    close.setAttribute(
      'aria-label',
      T('Close', 'إغلاق')
    );

    close.innerHTML = icon('M6 6l12 12M18 6L6 18');

    var prev = el('button', 'results-lb-btn results-lb-prev');

    prev.type = 'button';

    prev.setAttribute(
      'aria-label',
      T('Previous result', 'النتيجة السابقة')
    );

    prev.innerHTML = icon('M15 5l-7 7 7 7');

    var next = el('button', 'results-lb-btn results-lb-next');

    next.type = 'button';

    next.setAttribute(
      'aria-label',
      T('Next result', 'النتيجة التالية')
    );

    next.innerHTML = icon('M9 5l7 7-7 7');

    frame.appendChild(close);
    frame.appendChild(prev);
    frame.appendChild(next);

    dialog.appendChild(frame);

    lbCount = el('p', 'results-lb-count');

    lbCount.setAttribute('aria-live', 'polite');

    dialog.appendChild(lbCount);

    document.body.appendChild(dialog);

    close.addEventListener('click', function () {
      dialog.close();
    });

    prev.addEventListener('click', function () {
      show(current - 1);
    });

    next.addEventListener('click', function () {
      show(current + 1);
    });

    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) {
        dialog.close();
      }
    });

    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        show(current - 1);
      } else if (e.key === 'ArrowRight') {
        show(current + 1);
      }
    });

    dialog.addEventListener('close', function () {
      if (
        lastFocus &&
        typeof lastFocus.focus === 'function'
      ) {
        lastFocus.focus();
      }
    });
  }

  /* ---------- SHOW LIGHTBOX IMAGE ---------- */

  function show(i) {
    if (!items.length) return;

    current = (i + items.length) % items.length;

    var item = items[current];

    var base = assetUrl(item.image.base);

    /*
       Both WebP and JPG use the same fixed website asset root.
       The current language does not affect these URLs.
    */

    lbSource.srcset = base + '-1100.webp';

    lbImg.src = base + '-1100.jpg';

    lbImg.width = Number(item.image.width) || 1100;

    lbImg.height = Number(item.image.height) || 800;

    lbImg.alt =
      (AR && item.alt_ar) ||
      item.alt ||
      T(
        'Online Coaching before and after result',
        'نتيجة تدريب أونلاين قبل وبعد'
      );

    lbCount.textContent =
      (current + 1) + ' / ' + items.length;
  }

  /* ---------- OPEN LIGHTBOX ---------- */

  function open(i, trigger) {
    if (typeof HTMLDialogElement === 'undefined') {
      window.open(
        assetUrl(items[i].image.base) + '-1100.jpg',
        '_blank',
        'noopener'
      );

      return;
    }

    if (!dialog) {
      buildDialog();
    }

    lastFocus = trigger;

    show(i);

    dialog.showModal();
  }

  /* ---------- CARD CLICK ---------- */

  track.addEventListener('click', function (e) {
    var btn = e.target.closest
      ? e.target.closest('.results-open')
      : null;

    if (!btn || dragged) return;

    var idx = parseInt(
      btn.getAttribute('data-index'),
      10
    );

    if (!Number.isInteger(idx) || !items[idx]) return;

    lastTouch = Date.now();

    if (GRID || idx === current) {
      open(idx, btn);
    } else {
      go(idx);
    }
  });

  /* ---------- LOAD RESULTS DATA ---------- */

  /*
     IMPORTANT:
     JSON is also loaded from the fixed website root.
     It is no longer dependent on the translated page path.
  */

  fetch(assetUrl(src), {
    cache: 'no-cache'
  })

    .then(function (response) {
      if (!response.ok) {
        throw new Error(
          'Results data HTTP error: ' + response.status
        );
      }

      return response.json();
    })

    .then(function (data) {
      if (!data || !Array.isArray(data.items)) {
        throw new Error('Invalid results data format');
      }

      items = data.items.filter(function (item) {
        return (
          item &&
          item.show !== false &&
          item.image &&
          has(item.image.base)
        );
      });

      var lim = parseInt(
        section.getAttribute('data-limit'),
        10
      );

      if (lim > 0) {
        items = items.slice(0, lim);
      }

      if (items.length) {
        render();
      }
    })

    .catch(function (error) {
      /*
         Keep the section hidden if JSON cannot be loaded.
         Do not break the rest of the website.
      */

      console.error(
        'Progress With Purpose: Results could not be loaded.',
        error
      );

      section.hidden = true;
    });

  /* ---------- CLEANUP ---------- */

  window.addEventListener('pagehide', function () {
    if (timer) {
      clearInterval(timer);

      timer = null;
    }
  });

})();
