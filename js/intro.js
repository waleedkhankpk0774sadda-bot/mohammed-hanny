/**
 * LOGO INTRO - plays once per visit on the home page.
 * 1. Dark screen: the letters of the wordmark fly in and settle into a small stacked logo.
 * 2. Short hold.
 * 3. A window opens from the centre and grows to the full screen, revealing the live hero
 *    (the hero video starts at this moment, already loaded, so nothing stalls).
 * 4. The menu fades in.
 * Only transform and opacity are animated (compositor only), so it stays smooth.
 * Skipped for reduced-motion, deep links (#section) and repeat visits in the same tab.
 * Replay for testing: add ?intro to the address. Tap anywhere to skip.
 * Events: "pwp:intro-reveal" (window starts), "pwp:intro-text" (page text starts), "pwp:intro-done".
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var el = document.getElementById('intro');
  if (!el) return;

  var finished = false;
  function done() {
    if (finished) return; finished = true;
    root.classList.remove('intro-on');
    root.classList.add('intro-done');
    if (el.parentNode) el.parentNode.removeChild(el);
    document.dispatchEvent(new Event('pwp:intro-reveal'));
    document.dispatchEvent(new Event('pwp:intro-text'));
    document.dispatchEvent(new Event('pwp:intro-done'));
  }

  if (!root.classList.contains('intro-on') || !el.animate) { done(); return; }
  try { sessionStorage.setItem('pwp_intro', '1'); } catch (e) {}

  var word = el.querySelector('.intro-word');
  var by = el.querySelector('.intro-by');
  var panels = el.querySelectorAll('.intro-panel');
  var anims = [];
  function go(node, frames, opt) {
    opt.fill = opt.fill || 'both';
    var a = node.animate(frames, opt);
    anims.push(a);
    return a;
  }

  /* build the letters */
  var lines = (word.getAttribute('data-lines') || '').split('|');
  var letters = [];
  lines.forEach(function (txt, li) {
    var row = document.createElement('span');
    row.className = 'iw-line iw-l' + (li + 1);
    txt.split('').forEach(function (ch) {
      var b = document.createElement('b');
      b.textContent = ch;
      row.appendChild(b);
      letters.push(b);
    });
    word.appendChild(row);
  });

  var EASE_OUT = 'cubic-bezier(.16,1,.3,1)';
  var EASE_IO = 'cubic-bezier(.76,0,.24,1)';
  var seed = 7;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

  /* 1. letters fly in from scattered points and settle */
  letters.forEach(function (b, i) {
    var dx = (rnd() - .5) * 220, dy = (rnd() - .5) * 160;
    go(b, [
      { opacity: 0, transform: 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(.15)' },
      { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }
    ], { duration: 650, delay: 120 + i * 26 + rnd() * 120, easing: EASE_OUT });
  });
  go(by, [{ opacity: 0, transform: 'translate3d(0,6px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }],
     { duration: 600, delay: 650, easing: EASE_OUT });

  /* 2. hold, then 3. the window opens (four edge panels shrink toward the screen edges) */
  var T0 = 1650, DUR = 1200;
  var c0 = 1;                                  // panels fully cover the screen; the window grows out of the centre
  var axes = ['scaleY', 'scaleY', 'scaleX', 'scaleX'];
  Array.prototype.forEach.call(panels, function (p, i) {
    go(p, [{ transform: axes[i] + '(' + c0 + ')' }, { transform: axes[i] + '(0)' }],
       { duration: DUR, delay: T0, easing: EASE_IO });
  });
  go(word, [{ opacity: 1 }, { opacity: 0 }], { duration: 320, delay: T0 - 40, easing: 'ease-in' });
  go(by, [{ opacity: 1 }, { opacity: 0 }], { duration: 320, delay: T0 - 40, easing: 'ease-in' });

  var stage = document.querySelector('.hero-stage');
  if (stage && stage.animate) {
    go(stage, [{ transform: 'scale(1.14)' }, { transform: 'scale(1)' }],
       { duration: DUR + 250, delay: T0, easing: EASE_IO, fill: 'backwards' });
  }

  /* hero video starts as the window opens; page text starts a moment later */
  setTimeout(function () { if (!finished) { root.classList.add('intro-reveal'); document.dispatchEvent(new Event('pwp:intro-reveal')); } }, T0);
  setTimeout(function () { if (!finished) document.dispatchEvent(new Event('pwp:intro-text')); }, T0 + 420);
  setTimeout(done, T0 + DUR + 120);

  /* safety net + tap to skip */
  setTimeout(done, 6000);
  el.addEventListener('click', function () { anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); done(); });
})();
