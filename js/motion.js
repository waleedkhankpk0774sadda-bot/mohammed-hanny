/**
 * MOTION: logo loading screen, page transitions, scroll reveal,
 * scroll progress bar and gallery lightbox.
 */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var shown = false;
  var root = document.documentElement;
  var introPending = root.classList.contains('intro-on');   // logo intro is playing: wait for it
  root.classList.add('fx-boot');

  /* ---- Word-by-word text reveal: every piece of text on every page ---- */
  var WORDS = ['main h1', 'main h2'].join(',');
  var SKIP = '.faq-answer, .slideshow, .phone-mockup-frame, .phone-screen-body, .chooser, [data-results], .btn-app, [aria-live], .lb, [data-nosplit]';
  var wordBlocks = [];
  function splitWords() {
    if (reduce || !('IntersectionObserver' in window)) return;
    Array.prototype.forEach.call(document.querySelectorAll(WORDS), function (root) {
      if (root.dataset.w || root.closest('[data-w]') || root.closest(SKIP) || root.querySelector('input, select, textarea, output')) return;
      root.dataset.w = '1';
      if (/flex|grid/.test(getComputedStyle(root).display)) {      // keep words flowing as text inside flex/grid items
        var box = document.createElement('span'); box.className = 'w-box';
        while (root.firstChild) box.appendChild(root.firstChild);
        root.appendChild(box);
      }
      var count = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            if (!n.nodeValue.trim()) return;
            var frag = document.createDocumentFragment();
            n.nodeValue.split(/(\s+)/).forEach(function (t) {
              if (!t) return;
              if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
              var s = document.createElement('span');
              s.className = 'w'; s.textContent = t;
              s.style.setProperty('--wd', Math.min(count++, 30) * 45 + 'ms');
              frag.appendChild(s);
            });
            n.parentNode.replaceChild(frag, n);
          } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'SVG' && n.tagName !== 'IMG') {
            if (n.matches('.text-gradient-brand, .text-gradient-purple, .script')) {   // gradient text moves as one piece
              n.classList.add('w'); n.style.setProperty('--wd', Math.min(count++, 30) * 45 + 'ms');
            } else walk(n);
          }
        });
      })(root);
      wordBlocks.push(root);
    });
  }
  splitWords();
  var wio = null;
  function startWords() {
    if (!wordBlocks.length) return;
    wio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { wio.unobserve(e.target); e.target.classList.add('w-in'); } });
    }, { threshold: 0, rootMargin: '0px 0px -5% 0px' });
    wordBlocks.forEach(function (b) { wio.observe(b); });
  }

  /* ---- Scroll reveal: rise from below, fade in and scale up ---- */
  var SELECT = 'main .badge-tag, main .reveal, main .card, main .pillar-card, main .title-item, main .section-header, main .img-reveal, main .phone-mockup-frame';
  var io = null;
  function reveal(el) {
    el.classList.add('fx-in');
    var delay = parseFloat(el.style.getPropertyValue('--fx-delay')) || 0;
    /* Remove the helper classes afterwards so hover effects behave normally. */
    setTimeout(function () { el.classList.remove('fx', 'fx-in'); }, 1000 + delay);
  }
  function scan() {
    if (reduce || !io) return;
    Array.prototype.forEach.call(document.querySelectorAll(SELECT), function (el) {
      if (el.matches('.section-header') || el.dataset.fx || (el.parentElement && el.parentElement.closest('[data-fx]'))) return;
      if (el.querySelector('.results-card, .card, .title-item') && !el.matches('.card')) return;  // animate the children instead
      el.dataset.fx = '1';
      var n = 0, prev = el;
      while ((prev = prev.previousElementSibling) && n < 3) n++;
      el.style.setProperty('--fx-delay', (n * 90) + 'ms');
      el.classList.add('fx');
      io.observe(el);
    });
  }
  function startReveal() {
    if (shown) return;
    shown = true;
    if (!reduce && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); reveal(e.target); } });
      }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
      scan();
    }
    startWords();
    document.documentElement.classList.add('page-ready');
  }
  document.addEventListener('pwp:content', scan);

  /* ---- Start: right away, or after the logo intro has finished ---- */
  function begin() { startReveal(); }
  if (introPending) { document.addEventListener('pwp:intro-text', begin, { once: true }); document.addEventListener('pwp:intro-done', begin, { once: true }); }
  else begin();
  window.addEventListener('pageshow', function (e) { if (e.persisted) document.body.classList.remove('is-leaving'); });

  /* ---- Smooth fade when moving to another page (no logo, the intro only plays once) ---- */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-wa')) return;
    var url = new URL(a.href, location.href);
    if (url.protocol !== location.protocol || url.host !== location.host) return;
    var page = function (p) { return p.replace(/index\.html$/, ''); };
    if (page(url.pathname) === page(location.pathname) && url.search === location.search) return;   // same-page section link
    if (reduce) return;
    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(function () { location.href = url.href; }, 220);
  });

  /* ---- Scroll progress ---- */
  var bar = document.createElement('div');
  bar.className = 'scroll-progress';
  document.body.appendChild(bar);
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
      ticking = false;
    });
  }, { passive: true });

  /* ---- Gallery lightbox ---- */
  var photos = Array.prototype.slice.call(document.querySelectorAll('img[data-lightbox]'));
  if (!photos.length) return;
  var box = document.createElement('div'), current = 0;
  box.className = 'lb';
  box.innerHTML = '<img alt=""><button type="button" class="lb-x" aria-label="' + PWP_T('Close', 'إغلاق') + '">&times;</button><button type="button" class="lb-p" aria-label="' + PWP_T('Previous', 'السابق') + '">&lsaquo;</button><button type="button" class="lb-n" aria-label="' + PWP_T('Next', 'التالي') + '">&rsaquo;</button>';
  document.body.appendChild(box);
  var big = box.querySelector('img');
  function open(i) {
    current = (i + photos.length) % photos.length;
    big.src = photos[current].currentSrc || photos[current].src;
    big.alt = photos[current].alt;
    box.classList.add('on');
    document.documentElement.classList.add('no-scroll');
  }
  function close() { box.classList.remove('on'); document.documentElement.classList.remove('no-scroll'); }
  photos.forEach(function (img, i) { img.addEventListener('click', function () { open(i); }); });
  box.addEventListener('click', function (e) {
    if (e.target.closest('.lb-p')) open(current - 1);
    else if (e.target.closest('.lb-n')) open(current + 1);
    else if (e.target !== big) close();
  });
  document.addEventListener('keydown', function (e) {
    if (!box.classList.contains('on')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') open(current - 1);
    if (e.key === 'ArrowRight') open(current + 1);
  });
})();
