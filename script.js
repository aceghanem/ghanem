// Minimal progressive-enhancement helper (zero dependencies, zero runtime overhead)
(() => {
  'use strict';

  const THEME_KEY = 'ghanem-theme';
  const copyTimers = new WeakMap();
  let toastEl = null;
  let toastTimer = null;
  let themeTransitionTimer = null;

  /* ------------------------------------------------------------------------
     1. Morphing Email Copy + Floating Toast
     ------------------------------------------------------------------------ */
  function getOrCreateToast() {
    if (toastEl && toastEl.isConnected) return toastEl;
    const el = document.createElement('div');
    el.className = 'copy-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML =
      '<span class="copy-toast__dot" aria-hidden="true">' +
      '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M2.5 6.2 5 8.7 9.5 3.5"/>' +
      '</svg>' +
      '</span>' +
      '<span class="copy-toast__text">Email copied to clipboard</span>';
    document.body.appendChild(el);
    toastEl = el;
    return el;
  }

  function showCopyToast(message) {
    const el = getOrCreateToast();
    const textEl = el.querySelector('.copy-toast__text');
    if (textEl) {
      textEl.textContent = message || 'Email copied to clipboard';
    }

    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }

    // Force reflow if re-triggered while hidden so transition runs cleanly
    if (!el.classList.contains('is-visible')) {
      void el.offsetWidth;
    }
    el.classList.add('is-visible');

    toastTimer = window.setTimeout(() => {
      el.classList.remove('is-visible');
      toastTimer = null;
    }, 2200);
  }

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const btn = target.closest('[data-copy], [data-copy-user]');
    if (!btn) return;

    let text = btn.getAttribute('data-copy');
    const isEmail = !text && btn.hasAttribute('data-copy-user');
    if (!text) {
      const user = btn.getAttribute('data-copy-user');
      const domain = btn.getAttribute('data-copy-domain');
      if (user && domain) {
        text = `${user}@${domain}`;
      }
    }
    if (!text) return;

    const labelEl = btn.querySelector('.btn-copy__label') || btn;
    if (!btn.dataset.originalLabel) {
      btn.dataset.originalLabel = labelEl.textContent || 'Copy';
    }
    const original = btn.dataset.originalLabel;

    const markCopied = () => {
      const prevTimer = copyTimers.get(btn);
      if (prevTimer) {
        window.clearTimeout(prevTimer);
      }

      labelEl.textContent = 'Copied';
      btn.classList.add('is-copied');
      showCopyToast(
        btn.getAttribute('data-copy-toast') ||
          (isEmail ? 'Email copied to clipboard' : 'Copied to clipboard')
      );

      const timer = window.setTimeout(() => {
        labelEl.textContent = original;
        btn.classList.remove('is-copied');
        copyTimers.delete(btn);
      }, 1800);
      copyTimers.set(btn, timer);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied).catch(() => {});
    } else {
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.setAttribute('readonly', '');
      temp.style.position = 'absolute';
      temp.style.left = '-9999px';
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand('copy');
        markCopied();
      } catch {
        // Ignore fallback copy failure
      }
      document.body.removeChild(temp);
    }
  });

  /* ------------------------------------------------------------------------
     2. Light / Dark Reading Mode Toggle
     ------------------------------------------------------------------------ */
  function syncThemeToggles(isDark) {
    const toggles = document.querySelectorAll('[data-theme-toggle]');
    toggles.forEach((toggle) => {
      toggle.setAttribute('aria-pressed', String(isDark));
      toggle.setAttribute(
        'aria-label',
        isDark ? 'Switch to light reading mode' : 'Switch to dark reading mode'
      );
      toggle.setAttribute('title', isDark ? 'Light mode' : 'Dark mode');
    });
  }

  const root = document.documentElement;
  syncThemeToggles(root.getAttribute('data-theme') === 'dark');

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const toggle = target.closest('[data-theme-toggle]');
    if (!toggle) return;

    const isDarkNow = root.getAttribute('data-theme') === 'dark';
    const next = isDarkNow ? 'light' : 'dark';

    if (themeTransitionTimer) {
      window.clearTimeout(themeTransitionTimer);
    }
    root.classList.add('theme-transitioning');
    root.setAttribute('data-theme', next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage errors (private browsing / restricted storage)
    }
    syncThemeToggles(next === 'dark');

    themeTransitionTimer = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
      themeTransitionTimer = null;
    }, 260);
  });

  /* ------------------------------------------------------------------------
     3. Research Project Filter Tabs
     ------------------------------------------------------------------------ */
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const tab = target.closest('.filter-bar [data-filter]');
    if (!tab) return;

    const bar = tab.closest('.filter-bar');
    if (!bar) return;

    const filter = (tab.getAttribute('data-filter') || 'all').trim();
    const grid =
      document.querySelector('[data-filter-grid]') ||
      bar.parentElement?.querySelector('.project-list');
    if (!grid) return;

    bar.querySelectorAll('[data-filter]').forEach((btn) => {
      const active = btn === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const cards = grid.querySelectorAll('.project-card');
    cards.forEach((card) => {
      const categories = (card.dataset.category || '').trim().split(/\s+/).filter(Boolean);
      const match = filter === 'all' || categories.includes(filter);

      if (match) {
        const wasHidden = card.classList.contains('is-hidden');
        card.classList.remove('is-hidden');
        if (wasHidden) {
          card.classList.remove('is-revealing');
          void card.offsetWidth;
          card.classList.add('is-revealing');
        }
      } else {
        card.classList.add('is-hidden');
        card.classList.remove('is-revealing');
      }
    });
  });

  /* ------------------------------------------------------------------------
     4. Sticky Navbar Scroll Shadow (0-CPU IntersectionObserver)
     ------------------------------------------------------------------------ */
  const banner = document.querySelector('.site-banner');
  const navBar = document.querySelector('.site-nav-bar');

  if (banner && navBar) {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          navBar.classList.toggle('is-stuck', !entry.isIntersecting);
        },
        { threshold: 0 }
      );
      observer.observe(banner);
    } else {
      const updateStuck = () => {
        navBar.classList.toggle('is-stuck', banner.getBoundingClientRect().bottom <= 0);
      };
      window.addEventListener('scroll', updateStuck, { passive: true });
      updateStuck();
    }
  }

  /* ------------------------------------------------------------------------
     5. Whisper-Soft Cursor-Tracking Card Highlight
     ------------------------------------------------------------------------ */
  const canHoverGlow =
    window.matchMedia &&
    window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches;

  if (canHoverGlow) {
    const GLOW_SELECTOR =
      '.edu-item, .project-card, .course-row, .contact-card, .callout-box, .portrait-card';
    let activeCard = null;
    let pendingEvent = null;
    let rafId = 0;

    const applyGlow = () => {
      rafId = 0;
      if (!pendingEvent) return;
      const { clientX, clientY, card } = pendingEvent;
      pendingEvent = null;
      if (!card || !card.isConnected) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(clientY - rect.top).toFixed(1)}px`);
    };

    document.addEventListener(
      'pointermove',
      (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const card = target ? target.closest(GLOW_SELECTOR) : null;

        if (activeCard && activeCard !== card) {
          activeCard.style.removeProperty('--mx');
          activeCard.style.removeProperty('--my');
        }
        activeCard = card;

        if (!card) return;
        pendingEvent = { clientX: event.clientX, clientY: event.clientY, card };
        if (!rafId) {
          rafId = window.requestAnimationFrame(applyGlow);
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'pointerleave',
      () => {
        if (activeCard) {
          activeCard.style.removeProperty('--mx');
          activeCard.style.removeProperty('--my');
          activeCard = null;
        }
        pendingEvent = null;
      },
      { passive: true }
    );
  }
})();


/* Mobile hamburger menu */
(function () {
  const bar = document.querySelector('.site-nav-bar');
  const list = bar && bar.querySelector('.site-nav');
  if (!bar || !list) return;
  const active = list.querySelector('.is-active');
  const label = document.createElement('span');
  label.className = 'site-nav__current';
  label.textContent = active ? active.textContent : 'Menu';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'site-nav__burger';
  btn.setAttribute('aria-label', 'Open menu');
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<span></span><span></span><span></span>';
  list.id = list.id || 'site-menu';
  btn.setAttribute('aria-controls', list.id);
  bar.insertBefore(label, bar.firstChild);
  bar.appendChild(btn);
  bar.classList.add('has-menu');
  const set = (open) => {
    bar.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  btn.addEventListener('click', () => set(!bar.classList.contains('is-open')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  document.addEventListener('click', (e) => { if (!bar.contains(e.target)) set(false); });
  list.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  window.addEventListener('pageshow', () => set(false));
})();
