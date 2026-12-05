/* ===================================================================
   REAL CLIENT RESULTS
   Builds the section from data/results.json.
   - Shows only fields that are filled in. Never invents anything.
   - A quote is shown only when permissionConfirmed is true.
   - If the data file cannot be loaded, the section stays hidden.
   Needs a web server (Cloudflare Pages, or: python -m http.server 3000).
   =================================================================== */
(function () {
  'use strict';

  var section = document.querySelector('[data-results]');
  if (!section) return;
  var T = function (en, ar) { return (window.PWP_T || function (x) { return x; })(en, ar); };
  var AR = !!window.PWP_AR;
  var GRID = section.getAttribute('data-layout') === 'grid';

  var track = section.querySelector('[data-results-track]');
  var src = section.getAttribute('data-src') || 'data/results.json';
  var root = section.getAttribute('data-root') || '';
  var items = [];
  var current = 0;
  var dialog = null;
  var lbImg = null, lbSource = null, lbCount = null, lastFocus = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function has(v) { return typeof v === 'string' && v.trim() !== ''; }

  function picture(item, sizes, large) {
    var base = root + item.image.base;
    var pic = document.createElement('picture');
    var source = document.createElement('source');
    source.type = 'image/webp';
    source.srcset = large ? base + '-1100.webp' : base + '-640.webp 640w, ' + base + '-1100.webp 1100w';
    if (!large) source.sizes = sizes;
    pic.appendChild(source);
    var img = document.createElement('img');
    img.src = base + '-1100.jpg';
    img.width = item.image.width;
    img.height = item.image.height;
    img.alt = (AR && item.alt_ar) || item.alt || T('Online Coaching before and after result', 'نتيجة تدريب أونلاين قبل وبعد');
    img.decoding = 'async';
    if (!large) img.loading = 'lazy';
    pic.appendChild(img);
    return pic;
  }

  function details(item) {
    var rows = [];
    if (has(item.goal)) rows.push(['Goal', item.goal]);
    if (has(item.timePeriod)) rows.push(['Time period', item.timePeriod]);
    if (has(item.measurableResult)) rows.push(['Result', item.measurableResult]);
    var wrap = document.createDocumentFragment();
    if (rows.length) {
      var dl = el('dl', 'results-details');
      rows.forEach(function (r) {
        dl.appendChild(el('dt', '', r[0]));
        dl.appendChild(el('dd', '', r[1]));
      });
      wrap.appendChild(dl);
    }
    if (has(item.quote) && item.permissionConfirmed === true) {
      wrap.appendChild(el('p', 'results-quote', '\u201C' + item.quote + '\u201D'));
    }
    return wrap;
  }

  var cards = [], dots = [], timer = null, inView = false, lastTouch = 0, hovering = false, dragged = false;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function layout() {
    var n = items.length, half = n / 2;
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
      b.setAttribute('aria-label', o === 0 ? T('Open result ' + (i + 1) + ' of ' + n + ' larger', 'عرض النتيجة ' + (i + 1) + ' من ' + n + ' بحجم أكبر') : T('Show result ' + (i + 1) + ' of ' + n, 'إظهار النتيجة ' + (i + 1) + ' من ' + n));
      b.tabIndex = o === 0 ? 0 : -1;
    });
    dots.forEach(function (d, i) { d.classList.toggle('on', i === current); d.setAttribute('aria-current', i === current ? 'true' : 'false'); });
  }

  function go(i) { current = (i + items.length) % items.length; layout(); }

  function tick() {
    if (!inView || hovering || reduce || (dialog && dialog.open) || Date.now() - lastTouch < 5000) return;
    go(current + 1);
  }

  function render() {
    track.className = GRID ? 'results-grid' : 'results-stage';
    track.setAttribute('aria-label', T('Client transformations', 'تحولات العملاء'));
    if (!GRID) { track.setAttribute('role', 'group'); track.setAttribute('aria-roledescription', 'carousel'); track.tabIndex = 0; }
    items.forEach(function (item, i) {
      var li = el('li', 'results-card');
      var btn = el('button', 'results-open');
      btn.type = 'button';
      btn.setAttribute('data-index', String(i));
      btn.appendChild(picture(item, GRID ? '(min-width: 900px) 380px, 50vw' : '(min-width: 900px) 340px, 70vw', false));
      if (GRID) {
        btn.setAttribute('aria-label', T('Open result ' + (i + 1) + ' larger', 'عرض النتيجة ' + (i + 1) + ' بحجم أكبر'));
      }
      li.appendChild(btn);
      track.appendChild(li);
      cards.push(li);
    });
    if (GRID) { section.hidden = false; document.dispatchEvent(new CustomEvent('pwp:content')); return; }
    var nav = el('div', 'results-nav');
    var prev = el('button', 'results-arrow'); prev.type = 'button'; prev.setAttribute('aria-label', T('Previous result', 'النتيجة السابقة')); prev.innerHTML = icon('M15 5l-7 7 7 7');
    var dotWrap = el('div', 'results-dots');
    items.forEach(function (_, i) {
      var d = el('button', 'results-dot'); d.type = 'button'; d.setAttribute('aria-label', T('Go to result ', 'اذهب إلى النتيجة ') + (i + 1));
      d.addEventListener('click', function () { lastTouch = Date.now(); go(i); });
      dotWrap.appendChild(d); dots.push(d);
    });
    var next = el('button', 'results-arrow'); next.type = 'button'; next.setAttribute('aria-label', T('Next result', 'النتيجة التالية')); next.innerHTML = icon('M9 5l7 7-7 7');
    prev.addEventListener('click', function () { lastTouch = Date.now(); go(current - 1); });
    next.addEventListener('click', function () { lastTouch = Date.now(); go(current + 1); });
    nav.appendChild(prev); nav.appendChild(dotWrap); nav.appendChild(next);
    track.parentNode.insertBefore(nav, track.nextSibling);
    layout();
    section.hidden = false;

    /* swipe / drag */
    var sx = null;
    track.addEventListener('pointerdown', function (e) { sx = e.clientX; dragged = false; lastTouch = Date.now(); });
    track.addEventListener('pointermove', function (e) {
      if (sx === null) return;
      var d = e.clientX - sx;
      if (Math.abs(d) > 40) { dragged = true; go(current + (d < 0 ? 1 : -1)); sx = e.clientX; lastTouch = Date.now(); }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { track.addEventListener(t, function () { sx = null; if (t === 'pointerleave') hovering = false; }); });
    track.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hovering = true; });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { lastTouch = Date.now(); go(current - 1); }
      if (e.key === 'ArrowRight') { lastTouch = Date.now(); go(current + 1); }
    });

    /* entrance: cards fan out from the middle when the section scrolls into view */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          inView = en.isIntersecting;
          if (en.isIntersecting) track.classList.add('is-in');
        });
      }, { threshold: 0.35 }).observe(track);
    } else { inView = true; track.classList.add('is-in'); }
    timer = setInterval(tick, 3600);
    document.dispatchEvent(new CustomEvent('pwp:content'));
    if (window.location.hash === '#results') section.scrollIntoView();
  }

  /* ---------- Lightbox ---------- */
  function icon(path) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
  }

  function buildDialog() {
    dialog = el('dialog', 'results-lightbox');
    dialog.setAttribute('aria-label', T('Client result', 'نتيجة عميل'));
    var frame = el('div', 'results-lightbox-frame');

    var pic = document.createElement('picture');
    lbSource = document.createElement('source');
    lbSource.type = 'image/webp';
    lbImg = document.createElement('img');
    lbImg.decoding = 'async';
    pic.appendChild(lbSource);
    pic.appendChild(lbImg);
    frame.appendChild(pic);

    var close = el('button', 'results-lb-btn results-lb-close');
    close.type = 'button'; close.setAttribute('aria-label', T('Close', 'إغلاق'));
    close.innerHTML = icon('M6 6l12 12M18 6L6 18');
    var prev = el('button', 'results-lb-btn results-lb-prev');
    prev.type = 'button'; prev.setAttribute('aria-label', T('Previous result', 'النتيجة السابقة'));
    prev.innerHTML = icon('M15 5l-7 7 7 7');
    var next = el('button', 'results-lb-btn results-lb-next');
    next.type = 'button'; next.setAttribute('aria-label', T('Next result', 'النتيجة التالية'));
    next.innerHTML = icon('M9 5l7 7-7 7');
    frame.appendChild(close); frame.appendChild(prev); frame.appendChild(next);
    dialog.appendChild(frame);

    lbCount = el('p', 'results-lb-count');
    lbCount.setAttribute('aria-live', 'polite');
    dialog.appendChild(lbCount);
    document.body.appendChild(dialog);

    close.addEventListener('click', function () { dialog.close(); });
    prev.addEventListener('click', function () { show(current - 1); });
    next.addEventListener('click', function () { show(current + 1); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(current - 1); }
      else if (e.key === 'ArrowRight') { show(current + 1); }
    });
    dialog.addEventListener('close', function () {
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    });
  }

  function show(i) {
    current = (i + items.length) % items.length;
    var item = items[current];
    var base = root + item.image.base;
    lbSource.srcset = base + '-1100.webp';
    lbImg.src = base + '-1100.jpg';
    lbImg.width = item.image.width;
    lbImg.height = item.image.height;
    lbImg.alt = (AR && item.alt_ar) || item.alt || T('Online Coaching before and after result', 'نتيجة تدريب أونلاين قبل وبعد');
    lbCount.textContent = (current + 1) + ' / ' + items.length;
  }

  function open(i, trigger) {
    if (typeof HTMLDialogElement === 'undefined') {
      window.open(root + items[i].image.base + '-1100.jpg', '_blank', 'noopener');
      return;
    }
    if (!dialog) buildDialog();
    lastFocus = trigger;
    show(i);
    dialog.showModal();
  }

  track.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.results-open') : null;
    if (!btn || dragged) return;
    var idx = parseInt(btn.getAttribute('data-index'), 10);
    lastTouch = Date.now();
    if (GRID || idx === current) open(idx, btn); else go(idx);
  });

  /* ---------- Load ---------- */
  fetch(src, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) {
      items = (data.items || []).filter(function (it) {
        return it && it.show !== false && it.image && has(it.image.base);
      });
      var lim = parseInt(section.getAttribute('data-limit'), 10);
      if (lim > 0) items = items.slice(0, lim);
      if (items.length) render();
    })
    .catch(function () { /* leave the section hidden */ });
})();
