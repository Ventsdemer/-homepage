/**
 * main.js — Navigation, scroll effects, animations
 * Warm Modern edition
 */
(() => {
  const nav = document.getElementById('nav');
  const navMenu = document.getElementById('navMenu');
  const menuBtn = document.getElementById('menuBtn');
  const langToggle = document.getElementById('langToggle');
  const navLinks = navMenu.querySelectorAll('a');

  /* ---- i18n ---- */
  i18n.init();
  langToggle.addEventListener('click', () => i18n.toggle());

  /* ---- Mobile menu ---- */
  menuBtn.addEventListener('click', () => {
    const open = navMenu.classList.toggle('open');
    menuBtn.classList.toggle('open', open);
  });

  navLinks.forEach(a => {
    a.addEventListener('click', () => {
      navMenu.classList.remove('open');
      menuBtn.classList.remove('open');
    });
  });

  /* ---- Nav scroll state ---- */
  function updateNav() {
    nav.classList.toggle('scrolled', window.scrollY > 32);
  }

  /* ---- Active nav link (IntersectionObserver) ---- */
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const id = e.target.id;
        navLinks.forEach(a => {
          a.classList.toggle('active', a.getAttribute('href') === `#${id}`);
        });
      }
    });
  }, { rootMargin: '-30% 0px -65% 0px', threshold: 0 });

  document.querySelectorAll('section[id]').forEach(s => sectionObserver.observe(s));

  /* ---- Smooth scroll for anchor links ---- */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  /* ---- Scroll Reveal ---- */
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) e.target.classList.add('in-view');
    });
  }, { rootMargin: '0px 0px -40px 0px', threshold: 0.1 });

  document.querySelectorAll('.skill-card, .proj-card, .stat, .contact-card, .dropzone').forEach(el => {
    el.classList.add('reveal');
    revealObs.observe(el);
  });

  document.querySelectorAll('.skills-grid, .proj-grid, .about-stats, .contact-cards, .file-list').forEach(el => {
    el.classList.add('reveal-stagger');
    revealObs.observe(el);
  });

  /* ---- File sharing — now on standalone page, no homepage init needed ---- */

  /* ---- Combined scroll handler ---- */
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => { updateNav(); ticking = false; });
      ticking = true;
    }
  }, { passive: true });

  updateNav();
})();
