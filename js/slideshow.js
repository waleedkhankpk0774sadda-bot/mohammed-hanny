var T = function (a, b) { return (window.PWP_T || function (x) { return x; })(a, b); };
(function () {
  'use strict';
  function init(root) {
    var slides = Array.prototype.slice.call(root.querySelectorAll('.slide-item'));
    if (!slides.length) return;
    var dots = root.querySelector('.slideshow-dots');
    var progress = root.querySelector('.slideshow-progress-bar');
    var pause = root.querySelector('.slideshow-pause-badge');
    var index = Math.max(0, slides.findIndex(function (s) { return s.classList.contains('active'); }));
    var paused = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var timer = null, duration = 6000;
    if (pause) {
      pause.setAttribute('role','button'); pause.setAttribute('tabindex','0');
      pause.textContent = paused ? T('Paused','متوقف مؤقتًا') : T('Pause','إيقاف');
      pause.setAttribute('aria-label', paused ? T('Resume slideshow','استئناف العرض') : T('Pause slideshow','إيقاف العرض'));
    }
    function paintProgress() {
      if (!progress) return;
      progress.classList.remove('running'); void progress.offsetWidth;
      if (!paused) progress.classList.add('running');
    }
    function show(next) {
      index = (next + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        var active = i === index;
        slide.classList.toggle('active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      });
      if (dots) Array.prototype.forEach.call(dots.children, function (dot, i) {
        dot.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
      paintProgress();
    }
    function stop() { if (timer) window.clearInterval(timer); timer = null; }
    function start() { stop(); if (!paused && slides.length > 1) timer = window.setInterval(function () { show(index + 1); }, duration); }
    if (dots) {
      dots.innerHTML = '';
      slides.forEach(function (_, i) {
        var dot = document.createElement('button');
        dot.type = 'button'; dot.className = 'slideshow-dot'; dot.setAttribute('aria-label',T('Show slide ', 'عرض الشريحة ') + (i + 1));
        dot.addEventListener('click', function () { show(i); start(); });
        dots.appendChild(dot);
      });
    }
    var prev = root.querySelector('.slideshow-prev'), next = root.querySelector('.slideshow-next');
    if (prev) prev.addEventListener('click', function () { show(index - 1); start(); });
    if (next) next.addEventListener('click', function () { show(index + 1); start(); });
    function toggle() {
      paused = !paused;
      if (pause) { pause.textContent = paused ? T('Paused','متوقف مؤقتًا') : T('Pause','إيقاف'); pause.setAttribute('aria-label', paused ? T('Resume slideshow','استئناف العرض') : T('Pause slideshow','إيقاف العرض')); }
      if (paused) stop(); else start();
      paintProgress();
    }
    if (pause) {
      pause.addEventListener('click', toggle);
      pause.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    }
    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', start);
    show(index); start();
  }
  function boot() { document.querySelectorAll('.slideshow-container').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
