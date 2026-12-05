/**
 * ===================================================================
 * PROGRESS WITH PURPOSE - INTERACTIVE APP SIMULATOR
 * Powers the interactive mobile app demo recreating the exact screens
 * shown in the client's mobile app.
 * ===================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  initAppSimulator();
});

function initAppSimulator() {
  const simNavBtns = document.querySelectorAll('.phone-nav-btn');
  const simViews = document.querySelectorAll('.app-sim-view');

  if (!simNavBtns.length || !simViews.length) return;

  simNavBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetView = btn.getAttribute('data-view');

      simNavBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      simViews.forEach(view => {
        if (view.id === targetView) {
          view.classList.add('active');
        } else {
          view.classList.remove('active');
        }
      });
    });
  });

  // Chat message simulator inside the phone mockup
  const chatForm = document.getElementById('phoneChatForm');
  const chatInput = document.getElementById('phoneChatInput');
  const chatMessages = document.getElementById('phoneChatMessages');

  if (chatForm && chatInput && chatMessages) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;

      // Add user bubble
      const userBubble = document.createElement('div');
      userBubble.className = 'chat-bubble-row user-row';
      userBubble.innerHTML = `
        <div class="chat-bubble-msg user-side">${escapeHtml(text)}</div>
      `;
      chatMessages.appendChild(userBubble);
      chatInput.value = '';
      chatMessages.scrollTop = chatMessages.scrollHeight;

      // Coach automated response after 800ms
      setTimeout(() => {
        const coachReplies = [
          "Thanks for the update. I'll review it and get back to you.",
          "Great. Send a short video of your next working set so we can check technique.",
          "Noted. We'll look at this in your weekly check-in.",
          "Nice work staying consistent. Keep logging your sessions."
        ];
        const randomReply = coachReplies[Math.floor(Math.random() * coachReplies.length)];

        const coachBubble = document.createElement('div');
        coachBubble.className = 'chat-bubble-row';
        coachBubble.innerHTML = `
          <img src="../assets/images/coach-avatar.jpg" alt="Coach Mohamed Hany" class="chat-bubble-avatar" onerror="this.src='../assets/images/coach-avatar.jpg'">
          <div class="chat-bubble-msg">${randomReply}</div>
        `;
        chatMessages.appendChild(coachBubble);
        chatMessages.scrollTop = chatMessages.scrollHeight;
      }, 900);
    });
  }

  // Food log demo (sample data)
  const logBtn = document.getElementById('simLogFoodBtn');
  if (logBtn) {
    logBtn.addEventListener('click', () => {
      const values = { simLogCalories: '620', simLogP: '52', simLogC: '75', simLogF: '12', simLogFib: '6' };
      Object.keys(values).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = values[id];
      });
      const box = document.getElementById('simEmptyFoodBox');
      if (box) {
        box.innerHTML = '<div style="text-align: left; font-size: 0.78rem;">' +
          '<div style="color: #fff; font-weight: 700; margin-bottom: 4px;">Meal 1: Grilled Chicken &amp; Jasmine Rice</div>' +
          '<div style="color: var(--text-secondary); font-family: var(--font-mono); font-size: 0.72rem;">620 kcal &middot; 52g P &middot; 75g C &middot; 12g F</div></div>';
      }
      logBtn.textContent = 'Meal Logged ✓';
      logBtn.disabled = true;
    });
  }

  // Unit switcher simulation (kg/cm vs lb/in)
  const unitBtn = document.getElementById('simUnitToggle');
  if (unitBtn) {
    unitBtn.addEventListener('click', () => {
      const value = unitBtn.querySelector('span:last-child');
      if (!value) return;
      value.textContent = value.textContent.includes('kg') ? 'lb · in ›' : 'kg · cm ›';
    });
  }
}

function escapeHtml(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}
