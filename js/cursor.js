/**
 * cursor.js — Custom cursor + glow + card tilt + particle trail
 * Subtle and tasteful, matching the warm modern aesthetic
 */
const cursorFX = (() => {
  let mouseX = 0, mouseY = 0;
  let cursorX = 0, cursorY = 0;
  const particles = [];

  /* ---- Create DOM elements ---- */
  function createElements() {
    // Inject global cursor-hide style (covers ALL elements including links/buttons)
    const hideStyle = document.createElement('style');
    hideStyle.id = 'cursor-hide-style';
    hideStyle.textContent = `html.cursor-hidden, html.cursor-hidden * { cursor: none !important; }`;
    document.head.appendChild(hideStyle);

    // Custom cursor dot
    const dot = document.createElement('div');
    dot.className = 'cursor-dot';
    document.body.appendChild(dot);

    // Cursor ring
    const ring = document.createElement('div');
    ring.className = 'cursor-ring';
    document.body.appendChild(ring);

    // Ambient glow
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    document.body.appendChild(glow);

    // Particle container
    const particleBox = document.createElement('div');
    particleBox.className = 'cursor-particles';
    document.body.appendChild(particleBox);

    return { hideStyle, dot, ring, glow, particleBox };
  }

  /* ---- Update cursor position ---- */
  function updateCursor(els) {
    // Smooth interpolation
    cursorX += (mouseX - cursorX) * 0.2;
    cursorY += (mouseY - cursorY) * 0.2;

    els.dot.style.transform = `translate(${mouseX - 4}px, ${mouseY - 4}px)`;
    els.ring.style.transform = `translate(${cursorX - 16}px, ${cursorY - 16}px)`;
    els.glow.style.transform = `translate(${mouseX - 200}px, ${mouseY - 200}px)`;
  }

  /* ---- Particles ---- */
  function spawnParticle(box) {
    const p = document.createElement('div');
    p.className = 'cursor-particle';
    const size = 2 + Math.random() * 3;
    p.style.width = size + 'px';
    p.style.height = size + 'px';
    p.style.left = mouseX + 'px';
    p.style.top = mouseY + 'px';
    p.style.opacity = 0.6;
    p.style.transition = `all ${0.4 + Math.random() * 0.3}s ease-out`;
    box.appendChild(p);

    requestAnimationFrame(() => {
      p.style.opacity = '0';
      p.style.transform = `translate(${(Math.random() - 0.5) * 30}px, ${(Math.random() - 0.5) * 30}px) scale(0)`;
    });

    setTimeout(() => p.remove(), 800);
  }

  /* ---- Card tilt effect ---- */
  function initCardTilt() {
    document.querySelectorAll('.glass-card, .skill-card, .proj-card, .stat, .contact-card, .file-item').forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(600px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-3px)`;
        card.style.transition = 'transform 0.1s ease-out, box-shadow 0.25s';
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
        card.style.transition = 'transform 0.4s ease, box-shadow 0.3s';
      });
    });
  }

  /* ---- Init ---- */
  function init() {
    const els = createElements();

    // Enable class to hide all system cursors globally
    document.documentElement.classList.add('cursor-hidden');

    document.addEventListener('mousemove', e => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    // Particle spawn on move
    let lastParticle = 0;
    document.addEventListener('mousemove', () => {
      const now = Date.now();
      if (now - lastParticle > 40 && Math.random() > 0.5) {
        spawnParticle(els.particleBox);
        lastParticle = now;
      }
    });

    // Cursor state on interactive elements
    document.querySelectorAll('a, button, .btn-file, .btn-entry, input[type="file"], select, input[type="text"], input[type="number"], [data-action]').forEach(el => {
      el.addEventListener('mouseenter', () => els.ring.classList.add('hover'));
      el.addEventListener('mouseleave', () => els.ring.classList.remove('hover'));
    });

    // Card tilt
    initCardTilt();

    // Hide custom cursor when leaving window, restore system cursor
    document.addEventListener('mouseleave', () => {
      els.dot.style.opacity = '0';
      els.ring.style.opacity = '0';
      els.glow.style.opacity = '0';
      document.documentElement.classList.remove('cursor-hidden');
    });
    document.addEventListener('mouseenter', () => {
      els.dot.style.opacity = '1';
      els.ring.style.opacity = '1';
      els.glow.style.opacity = '1';
      document.documentElement.classList.add('cursor-hidden');
    });

    // Animation loop
    function loop() {
      updateCursor(els);
      requestAnimationFrame(loop);
    }
    loop();
  }

  return { init };
})();

// Auto-init
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => cursorFX.init());
} else {
  cursorFX.init();
}
