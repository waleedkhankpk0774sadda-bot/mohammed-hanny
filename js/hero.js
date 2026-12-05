/**
 * HERO REEL
 * Plays assets/video/clip-01.mp4 ... clip-NN.mp4 in order as one continuous loop.
 * Two stacked <video> layers: the next clip is preloaded, starts just before the
 * current one ends and dissolves in over it, so there is never a gap or black frame.
 * Only the current and next clip are ever loaded. Reduced motion shows the poster.
 */
(function () {
  'use strict';
  var root = document.querySelector('[data-hero-reel]');
  if (!root) return;
  var vids = Array.prototype.slice.call(root.querySelectorAll('.hero-media video'));
  if (vids.length < 2) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // poster only
  var conn = navigator.connection || {};
  if (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')) return;          // data saver / very slow link: poster only

  var CLIPS = parseInt(root.getAttribute('data-clips'), 10) || 1;
  var BASE = root.getAttribute('data-base') || 'assets/video/';
  var FADE = 0.6;                       // seconds, matches the CSS transition
  var toggle = root.querySelector('.hero-toggle');
  var front = 0, index = 0, fading = false, started = false;
  var userPaused = false, inView = true, failures = 0, raf = 0;

  function src(i) { return BASE + 'clip-' + (i < 9 ? '0' : '') + (i + 1) + '.mp4'; }
  function running() {
    var c = document.documentElement.classList;
    return !userPaused && inView && !document.hidden && (!c.contains('intro-on') || c.contains('intro-reveal'));
  }

  function load(v, i, preload) {
    v.dataset.i = i;
    v.preload = preload;
    v.src = src(i);
    v.load();
  }

  function ui() {
    root.classList.toggle('is-paused', userPaused);
    if (toggle) toggle.setAttribute('aria-label', userPaused ? 'Play background video' : 'Pause background video');
  }

  function play(v) {
    var p = v.play();
    if (p && p.catch) p.catch(function (err) {
      if (err && err.name === 'NotAllowedError') { userPaused = true; ui(); }
    });
  }

  function crossfade() {
    var oldV = vids[front], newV = vids[1 - front];
    if (fading || newV.readyState < 3) return;          // old clip holds its frame until ready
    fading = true;
    var began = false;
    var begin = function () {
      if (began) return; began = true;
      newV.removeEventListener('playing', begin);
      newV.classList.add('is-in');                       // dissolves in over the old clip
      setTimeout(function () {
        newV.classList.add('is-on');
        newV.classList.remove('is-in');
        oldV.classList.remove('is-on');
        oldV.pause();
        front = 1 - front;
        index = parseInt(newV.dataset.i, 10);
        fading = false;
        load(oldV, (index + 1) % CLIPS, 'auto');         // preload only the next clip
      }, FADE * 1000 + 40);
    };
    newV.addEventListener('playing', begin);
    play(newV);
  }

  function tick() {
    raf = 0;
    if (!running()) return;
    var v = vids[front];
    if (v.duration && (v.ended || v.duration - v.currentTime <= FADE + 0.08)) crossfade();
    raf = requestAnimationFrame(tick);
  }

  function sync() {
    if (!started) { if (running()) start(); return; }
    if (running()) {
      if (!vids[front].ended) play(vids[front]);
      if (fading) play(vids[1 - front]);
      if (!raf) raf = requestAnimationFrame(tick);
    } else {
      vids.forEach(function (v) { v.pause(); });
    }
  }

  /* Load the first clip while the logo intro is still playing, so the video is ready
     (first frame showing, next clip buffering) the moment the page appears. */
  var prepared = false, nextQueued = false;
  function queueNext() {
    if (nextQueued) return; nextQueued = true;
    load(vids[1], 1 % CLIPS, 'auto');
  }
  function prepare() {
    if (prepared) return; prepared = true;
    var first = vids[0];
    vids.forEach(function (v) { v.muted = true; v.playsInline = true; v.loop = false; });
    first.addEventListener('loadeddata', function () { first.classList.add('is-on'); }, { once: true });
    first.addEventListener('canplaythrough', queueNext, { once: true });
    load(first, 0, 'auto');
  }

  function start() {
    started = true;
    prepare();
    var first = vids[0];
    first.addEventListener('playing', function () {
      first.classList.add('is-on');
      if (toggle) toggle.hidden = false;
      queueNext();
    }, { once: true });
    play(first);
    raf = requestAnimationFrame(tick);
  }

  /* A missing or broken clip is skipped; the poster stays if none can play. */
  vids.forEach(function (v) {
    v.addEventListener('error', function () {
      if (++failures > CLIPS) return;
      var next = (parseInt(v.dataset.i, 10) + 1) % CLIPS;
      load(v, next, 'auto');
      if (v === vids[front] && !v.classList.contains('is-on')) play(v);
    });
  });

  prepare();

  if (toggle) toggle.addEventListener('click', function () { userPaused = !userPaused; ui(); sync(); });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('pwp:intro-reveal', sync);
  document.addEventListener('pwp:intro-done', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { inView = e[0].isIntersecting; sync(); }, { threshold: 0.15 }).observe(root);
  } else {
    start();
  }
})();
