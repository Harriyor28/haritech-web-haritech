/**
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *  Haritech Exclusive Services — Global Client JS
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *  Features:
 *   1. Theme management (dark / light)
 *   2. Mobile navigation
 *   3. Sticky header scroll effect
 *   4. Intersection-Observer scroll reveal
 *   5. Animated stat counters
 *   6. Subtle parallax on hero glows
 *   7. Perspective tilt on category cards
 *   8. Active nav-link highlight
 */

document.addEventListener('DOMContentLoaded', () => {

  /* ──────────────────────────────────────────────
   * 1. THEME MANAGEMENT
   * ────────────────────────────────────────────── */
  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const THEME_KEY = 'haritech-theme';

  /** Apply a theme string to the document and persist it. */
  const applyTheme = (theme) => {
    root.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
  };

  // Initialise — default to 'dark' when no preference is stored
  const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = root.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  /* ──────────────────────────────────────────────
   * 2. MOBILE NAVIGATION
   * ────────────────────────────────────────────── */
  const menuToggle = document.getElementById('menu-toggle');
  const navMenu = document.getElementById('nav-menu');

  if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('open');
      menuToggle.textContent = isOpen ? '✕' : '☰';
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    // Close the menu when any nav link is tapped
    navMenu.querySelectorAll('.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('open');
        menuToggle.textContent = '☰';
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ──────────────────────────────────────────────
   * 3. STICKY HEADER SCROLL EFFECT
   * ────────────────────────────────────────────── */
  const header = document.getElementById('header');

  const handleHeaderScroll = () => {
    if (!header) return;
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };

  // Fire once on load so the class is correct if the page loads mid-scroll
  handleHeaderScroll();
  window.addEventListener('scroll', handleHeaderScroll, { passive: true });

  /* ──────────────────────────────────────────────
   * 4. INTERSECTION OBSERVER — SCROLL REVEAL
   * ────────────────────────────────────────────── */
  const revealElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');

  if (revealElements.length) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            el.classList.add('active');

            // Stagger children that opt-in
            const staggerChildren = el.querySelectorAll('.reveal-stagger');
            staggerChildren.forEach((child, i) => {
              child.style.transitionDelay = `${i * 120}ms`;
              child.classList.add('active');
            });

            // No need to keep watching once revealed
            revealObserver.unobserve(el);
          }
        });
      },
      { threshold: 0.12, rootMargin: '-40px' }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  }

  /* ──────────────────────────────────────────────
   * 5. ANIMATED COUNTERS
   * ────────────────────────────────────────────── */

  /**
   * Parse a display string like "500+", "1k+", "99%", "350+"
   * and return { value: <number>, suffix: <string> }.
   */
  const parseStatText = (raw) => {
    const text = raw.trim();

    // Handle "1k+" style
    const kMatch = text.match(/^([\d.]+)\s*k\+?$/i);
    if (kMatch) {
      return { value: parseFloat(kMatch[1]) * 1000, suffix: 'k+', divisor: 1000 };
    }

    // Handle percentage "99%"
    const pctMatch = text.match(/^([\d.]+)\s*%$/);
    if (pctMatch) {
      return { value: parseFloat(pctMatch[1]), suffix: '%', divisor: 1 };
    }

    // Handle plain number with optional "+"
    const numMatch = text.match(/^([\d,]+)\s*(\+?)$/);
    if (numMatch) {
      return {
        value: parseFloat(numMatch[1].replace(/,/g, '')),
        suffix: numMatch[2] || '',
        divisor: 1,
      };
    }

    // Fallback — try to grab any leading number
    const fallback = parseFloat(text);
    return { value: isNaN(fallback) ? 0 : fallback, suffix: '', divisor: 1 };
  };

  /** easeOutQuart easing function */
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

  /**
   * Animate a single counter element from 0 to its target over `duration` ms.
   */
  const animateCounter = (el, duration = 2000) => {
    const { value, suffix, divisor } = parseStatText(el.textContent);
    if (value === 0) return;

    let start = null;

    const step = (timestamp) => {
      if (!start) start = timestamp;
      const elapsed = timestamp - start;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutQuart(progress);
      const current = easedProgress * value;

      // Format output to match the original style
      if (divisor === 1000) {
        // "1k+" style — show as e.g. "1k+"
        const kVal = current / 1000;
        el.textContent = `${kVal >= 1 ? Math.floor(kVal) : kVal.toFixed(1)}k+`;
      } else if (suffix === '%') {
        el.textContent = `${Math.round(current)}%`;
      } else {
        el.textContent = `${Math.round(current).toLocaleString()}${suffix}`;
      }

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  };

  const statNumbers = document.querySelectorAll('.stat-number');

  if (statNumbers.length) {
    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 }
    );

    statNumbers.forEach((el) => counterObserver.observe(el));
  }

  /* ──────────────────────────────────────────────
   * 6. SUBTLE PARALLAX ON HERO GLOWS
   * ────────────────────────────────────────────── */
  const heroGlows = document.querySelectorAll('.hero-bg-glows');
  let parallaxTicking = false;

  if (heroGlows.length) {
    const handleParallax = () => {
      const scrollY = window.scrollY;
      heroGlows.forEach((glow) => {
        // Move at 30 % of the scroll speed for a subtle depth effect
        glow.style.transform = `translateY(${scrollY * 0.3}px)`;
      });
      parallaxTicking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!parallaxTicking) {
          requestAnimationFrame(handleParallax);
          parallaxTicking = true;
        }
      },
      { passive: true }
    );
  }

  /* ──────────────────────────────────────────────
   * 7. PERSPECTIVE TILT ON CATEGORY CARDS
   * ────────────────────────────────────────────── */
  const categoryCards = document.querySelectorAll('.category-card');

  categoryCards.forEach((card) => {
    let tiltRAF = null;

    card.addEventListener(
      'mousemove',
      (e) => {
        if (tiltRAF) cancelAnimationFrame(tiltRAF);

        tiltRAF = requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          const x = e.clientX - rect.left; // cursor X relative to card
          const y = e.clientY - rect.top;  // cursor Y relative to card
          const midX = rect.width / 2;
          const midY = rect.height / 2;

          // Subtle rotation — max ±6 degrees
          const rotateY = ((x - midX) / midX) * 6;
          const rotateX = ((midY - y) / midY) * 6;

          card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
          tiltRAF = null;
        });
      },
      { passive: true }
    );

    card.addEventListener(
      'mouseleave',
      () => {
        if (tiltRAF) cancelAnimationFrame(tiltRAF);
        card.style.transform = 'perspective(800px) rotateX(0) rotateY(0) scale3d(1,1,1)';
      },
      { passive: true }
    );
  });

  /* ──────────────────────────────────────────────
   * 8. ACTIVE NAV LINK HIGHLIGHT
   * ────────────────────────────────────────────── */
  const currentPath = window.location.pathname.replace(/\/$/, '') || '/';

  document.querySelectorAll('.nav-link').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;

    // Normalise the href for comparison
    const linkPath = href.replace(/\/$/, '') || '/';

    if (linkPath === currentPath) {
      link.classList.add('active');
    }
  });
});
