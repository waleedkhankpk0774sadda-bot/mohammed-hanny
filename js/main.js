/**
 * ===================================================================
 * PROGRESS WITH PURPOSE - MAIN APPLICATION LOGIC
 * Navigation, Micro-Interactions, Calculator, Accordions
 * ===================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  initStickyHeader();
  initMobileDrawer();
  initMacroCalculator();
  initFAQAccordion();
});

/* ===================================================================
   1. STICKY HEADER
   =================================================================== */
function initStickyHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const handleScroll = () => {
    if (window.scrollY > 20) {
      header.classList.add('header-scrolled');
    } else {
      header.classList.remove('header-scrolled');
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();
}

/* ===================================================================
   2. MOBILE DRAWER NAVIGATION
   =================================================================== */
function initMobileDrawer() {
  const toggleBtn = document.querySelector('.mobile-toggle');
  const drawer = document.querySelector('.mobile-drawer');
  const closeBtn = document.querySelector('.mobile-drawer-close');
  const overlay = document.querySelector('.mobile-drawer-overlay');
  const navLinks = document.querySelectorAll('.mobile-nav-link');

  if (!toggleBtn || !drawer) return;

  const openDrawer = () => {
    drawer.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  const closeDrawer = () => {
    drawer.classList.remove('open');
    document.body.style.overflow = '';
  };

  toggleBtn.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (overlay) overlay.addEventListener('click', closeDrawer);

  navLinks.forEach(link => {
    link.addEventListener('click', closeDrawer);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      closeDrawer();
    }
  });
}

/* ===================================================================
   4. INTERACTIVE MACRO & CALORIE CALCULATOR
   Matching the Food Log screen in Coach Mohamed Hany's app
   =================================================================== */
function initMacroCalculator() {
  const weightInput = document.getElementById('calcWeight');
  const activitySelect = document.getElementById('calcActivity');
  const goalButtons = document.querySelectorAll('.calc-goal-btn');
  
  const kcalDisplay = document.getElementById('calcResultKcal');
  const proteinDisplay = document.getElementById('calcResultProtein');
  const carbsDisplay = document.getElementById('calcResultCarbs');
  const fatDisplay = document.getElementById('calcResultFat');
  const fiberDisplay = document.getElementById('calcResultFiber');

  if (!weightInput || !kcalDisplay) return;

  let currentGoal = 'fat-loss';

  goalButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      goalButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentGoal = btn.getAttribute('data-goal');
      calculate();
    });
  });

  weightInput.addEventListener('input', calculate);
  if (activitySelect) activitySelect.addEventListener('change', calculate);

  function calculate() {
    const weight = parseFloat(weightInput.value) || 80;
    const activityMult = activitySelect ? parseFloat(activitySelect.value) : 1.4;

    // Basal Metabolic Rate estimate (Katch-McArdle approx)
    const bmr = 24 * weight;
    const tdee = bmr * activityMult;

    let targetKcal = tdee;
    let proteinPerKg = 2.2; // 2.2g/kg standard athletic target
    let fatRatio = 0.25;

    if (currentGoal === 'fat-loss') {
      targetKcal = tdee * 0.8; // 20% deficit
      proteinPerKg = 2.4; // preserve lean mass
      fatRatio = 0.22;
    } else if (currentGoal === 'muscle-gain') {
      targetKcal = tdee * 1.12; // 12% surplus
      proteinPerKg = 2.0;
      fatRatio = 0.25;
    } else if (currentGoal === 'recomp') {
      targetKcal = tdee * 0.95; // maintenance / slight deficit
      proteinPerKg = 2.3;
      fatRatio = 0.25;
    }

    const proteinGrams = Math.round(weight * proteinPerKg);
    const proteinKcal = proteinGrams * 4;

    const fatKcal = targetKcal * fatRatio;
    const fatGrams = Math.round(fatKcal / 9);

    const remainingKcal = Math.max(0, targetKcal - (proteinKcal + fatKcal));
    const carbsGrams = Math.round(remainingKcal / 4);

    const fiberGrams = Math.round((targetKcal / 1000) * 14);

    animateCounter(kcalDisplay, Math.round(targetKcal));
    animateCounter(proteinDisplay, proteinGrams);
    animateCounter(carbsDisplay, carbsGrams);
    animateCounter(fatDisplay, fatGrams);
    if (fiberDisplay) animateCounter(fiberDisplay, fiberGrams);
  }

  function animateCounter(element, target) {
    if (!element) return;
    const current = parseInt(element.textContent, 10) || 0;
    const diff = target - current;
    const steps = 15;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      const val = Math.round(current + (diff * (step / steps)));
      element.textContent = val;
      if (step >= steps) {
        element.textContent = target;
        clearInterval(timer);
      }
    }, 20);
  }

  // Run initial calculation
  calculate();
}

/* ===================================================================
   6. FAQ ACCORDION
   =================================================================== */
function initFAQAccordion() {
  const items = document.querySelectorAll('.faq-item');
  if (!items.length) return;

  const header = document.querySelector('.site-header');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  const setOpen = (item, open) => {
    item.classList.toggle('active', open);
    const btn = item.querySelector('.faq-question-btn');
    if (btn) btn.setAttribute('aria-expanded', String(open));
  };

  const stopHolding = () => cancelAnimationFrame(frame);
  ['wheel', 'touchstart'].forEach(type => window.addEventListener(type, stopHolding, { passive: true }));

  // When a folder above closes, don't let the clicked question slide up under the sticky header.
  const keepVisible = (btn, startTop) => {
    stopHolding();
    const end = performance.now() + (reduceMotion.matches ? 50 : 800);
    const step = (now) => {
      const limit = Math.min(startTop, (header ? header.getBoundingClientRect().bottom : 0) + 12);
      const diff = btn.getBoundingClientRect().top - limit;
      if (diff < -1) window.scrollBy({ top: diff, behavior: 'instant' });
      if (now < end) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  items.forEach(item => {
    const btn = item.querySelector('.faq-question-btn');
    if (!btn) return;

    btn.addEventListener('click', () => {
      const open = !item.classList.contains('active');
      const startTop = btn.getBoundingClientRect().top;
      items.forEach(other => { if (other !== item) setOpen(other, false); });   // one folder open at a time
      setOpen(item, open);
      keepVisible(btn, startTop);
    });

    item.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !item.classList.contains('active')) return;
      setOpen(item, false);
      btn.focus();
    });
  });
}
