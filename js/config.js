/* ===================================================================
   SITE SETTINGS  -  edit this one file, nothing else.
   playStoreUrl : the client's Google Play link. Every "Get the App"
                  button on the site opens it in a new tab.
                  (Leave empty and the buttons open the app preview page.)
   appStoreUrl  : optional Apple App Store link (shows a 2nd button).
   whatsappNumber : digits only, with country code, no + or spaces.
   instagramUrl : the client's current business account.
   waLink(msg)  : builds a wa.me link with a prefilled message.
   =================================================================== */
/* Language helper: pages under /ar/ are Arabic (lang="ar", dir="rtl"). */
window.PWP_AR = (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('ar') === 0;
window.PWP_T = function (en, ar) { return window.PWP_AR && ar ? ar : en; };
window.PWP_CONFIG = {
  playStoreUrl: "https://play.google.com/store/apps/details?id=com.lvlupapp.progresspurpose",
  appStoreUrl: "https://apps.apple.com/ae/app/progress-with-purpose/id6766448277",
  whatsappNumber: "971524462082",
  instagramUrl: "https://www.instagram.com/mohamedhany_pro",
  /* Pre-filled WhatsApp message for each route. Use data-wa="<key>" on a link. */
  waMessages: {
    orientation: "Hi Coach Mohamed, I\u2019d like to book my free orientation session for 1:1 Personal Training in Dubai.",
    packages: "Hi Coach Mohamed, I\u2019d like to know more about your coaching packages.",
    online: "Hi Coach Mohamed, I\u2019m interested in Online Coaching and would like to know how to get started.",
    general: "Hi Coach Mohamed, I have a question about your coaching."
  },
  /* Arabic version (used on the /ar/ pages) */
  waMessagesAr: {
    orientation: "مرحبًا كوتش محمد، أرغب في حجز جلسة التعريف المجانية للتدريب الشخصي 1:1 في دبي.",
    online: "مرحبًا كوتش محمد، أرغب في التدريب أونلاين وأريد معرفة كيفية البدء.",
    packages: "مرحبًا كوتش محمد، أرغب في معرفة المزيد عن باقات التدريب التي تقدّمها.",
    general: "مرحبًا كوتش محمد، لدي استفسار بخصوص التدريب."
  },
  msg: function (key) {
    var m = (window.PWP_AR && this.waMessagesAr) ? this.waMessagesAr : this.waMessages;
    return m[key] || m.general;
  },
  waLink: function (msg) {
    return 'https://wa.me/' + this.whatsappNumber + (msg ? '?text=' + encodeURIComponent(msg) : '');
  }
};
document.addEventListener('DOMContentLoaded', function () {
  var cfg = window.PWP_CONFIG;

  Array.prototype.forEach.call(document.querySelectorAll('[data-wa]'), function (a) {
    if (!cfg.whatsappNumber) return;
    a.href = cfg.waLink(cfg.msg(a.getAttribute('data-wa')));
    a.target = '_blank';
    a.rel = 'noopener';
  });

  var c = window.PWP_CONFIG || {};
  /* Highlight the store that matches the visitor's device. Both stay visible; no redirect. */
  var ua = navigator.userAgent || '';
  var platform = /android/i.test(ua) ? 'android' : (/iphone|ipad|ipod/i.test(ua) ? 'ios' : '');
  if (platform) document.querySelectorAll('[data-app-link="' + platform + '"]').forEach(function (a) { a.classList.add('is-platform'); });
  document.querySelectorAll('[data-app-link="android"]').forEach(function (a) {
    if (c.playStoreUrl) { a.href = c.playStoreUrl; a.target = '_blank'; a.rel = 'noopener'; }
  });
  document.querySelectorAll('[data-app-link="ios"]').forEach(function (a) {
    if (c.appStoreUrl) { a.href = c.appStoreUrl; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false; }
  });
});

/* Route buttons open a small chooser: WhatsApp (message prefilled) or Instagram. */
(function () {
  'use strict';
  var TITLES = { online: PWP_T('Start Online Coaching', 'ابدأ التدريب أونلاين'), packages: PWP_T('Packages & Coaching Options', 'الباقات وخيارات التدريب') };
  var INSTAGRAM = 'https://www.instagram.com/mohamedhany_pro';
  var box, opener;
  function close() { if (!box) return; box.classList.remove('on'); document.documentElement.classList.remove('no-scroll'); if (opener) opener.focus(); }
  function build() {
    var base = (location.pathname.indexOf('/pages/') > -1 || location.pathname.indexOf('/ar/') > -1) ? '../' : '';
    box = document.createElement('div');
    box.className = 'chooser';
    box.innerHTML = '<div class="chooser-panel" role="dialog" aria-modal="true" aria-labelledby="chooser-title">' +
      '<button type="button" class="chooser-x" aria-label="' + PWP_T('Close', 'إغلاق') + '">&times;</button><h2 id="chooser-title"></h2>' +
      '<p>' + PWP_T('Contact me directly to discuss the best option for your goal.', 'تواصل معي مباشرة لنناقش الخيار الأنسب لهدفك.') + '</p>' +
      '<a class="contact-btn" data-c="wa" target="_blank" rel="noopener"><img src="' + base + 'assets/social/whatsapp.png" alt="" width="30" height="30"><span>WhatsApp</span></a>' +
      '<a class="contact-btn" data-c="ig" target="_blank" rel="noopener"><img src="' + base + 'assets/social/instagram.png" alt="" width="30" height="30"><span>' + PWP_T('Instagram', 'إنستغرام') + '</span></a></div>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.chooser-x, .contact-btn')) close(); });
    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('on')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        var f = box.querySelectorAll('button, a'), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-wa]') : null;
    var key = a && a.getAttribute('data-wa');
    if (!key || !TITLES[key]) return;
    e.preventDefault();
    var cfg = window.PWP_CONFIG;
    if (!box) build();
    opener = a;
    box.querySelector('h2').textContent = TITLES[key];
    box.querySelector('[data-c="wa"]').href = (cfg && cfg.waLink) ? cfg.waLink(cfg.msg(key)) : 'https://wa.me/971524462082';
    box.querySelector('[data-c="ig"]').href = cfg.instagramUrl || INSTAGRAM;
    document.documentElement.classList.add('no-scroll');
    requestAnimationFrame(function () { box.classList.add('on'); box.querySelector('.chooser-x').focus(); });
  });
})();


/* Remember the language the visitor picked with the header switch */
document.addEventListener('click', function (e) {
  var a = e.target.closest ? e.target.closest('[data-lang-switch]') : null;
  if (!a) return;
  try { localStorage.setItem('pwp_lang', a.getAttribute('data-lang-switch')); } catch (err) {}
});
