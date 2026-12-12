/* KosUNNES motion behavior: one-time reveals, nav depth and progressive enhancement. */
(function () {
  'use strict';

  const reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealSelector = [
    '.section-header',
    '.guide-table-wrap',
    '.guide-tips-row',
    '.search-layout',
    '.detail-gallery',
    '.booking-stepper',
    '.stats-grid',
    '.admin-card',
    '.chat-shell',
    '.admin-chat-layout'
  ].join(',');
  let revealObserver = null;
  let scrollFrame = false;

  function markReveal(element, index) {
    if (!element || element.dataset.kxReveal) return;
    element.dataset.kxReveal = element.matches('.kos-card') ? 'card' : 'section';
    element.style.setProperty('--kx-stagger', Math.min(index, 6) * 58 + 'ms');

    if (!revealObserver || reduceMotion) {
      element.classList.add('is-in-view');
      return;
    }
    revealObserver.observe(element);
  }

  function refresh(root) {
    const scope = root && root.querySelectorAll ? root : document;
    const nodes = [];
    if (scope.matches && (scope.matches(revealSelector) || scope.matches('.kos-card'))) nodes.push(scope);
    nodes.push.apply(nodes, scope.querySelectorAll(revealSelector));
    nodes.push.apply(nodes, scope.querySelectorAll('.reveal-stagger > .kos-card, .kos-grid > .kos-card'));

    const seen = new Set();
    nodes.forEach(function (element, index) {
      if (seen.has(element)) return;
      seen.add(element);
      markReveal(element, index);
    });
  }

  function updateHeaderDepth() {
    scrollFrame = false;
    const header = document.querySelector('#app-navbar .navbar');
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  }

  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = true;
    window.requestAnimationFrame(updateHeaderDepth);
  }

  function initRevealObserver() {
    if (!reduceMotion && 'IntersectionObserver' in window) {
      revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in-view');
          observer.unobserve(entry.target);
        });
      }, {
        threshold: 0.12,
        rootMargin: '0px 0px -36px 0px'
      });
      document.documentElement.classList.add('kx-motion-ready');
    }
    refresh(document);

    // Dynamic cards and dashboard rows receive the same entrance choreography.
    if ('MutationObserver' in window && document.body) {
      const mutations = new MutationObserver(function (records) {
        records.forEach(function (record) {
          record.addedNodes.forEach(function (node) {
            if (node.nodeType === 1) refresh(node);
          });
        });
      });
      mutations.observe(document.body, { childList: true, subtree: true });
    }
  }

  function init() {
    initRevealObserver();
    updateHeaderDepth();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    // Inputs announce focus through the same state rather than a separate visual language.
    document.addEventListener('focusin', function (event) {
      const form = event.target.closest('.hero-search-form');
      if (form) form.classList.add('has-focus');
    });
    document.addEventListener('focusout', function (event) {
      const form = event.target.closest('.hero-search-form');
      if (form && !form.contains(event.relatedTarget)) form.classList.remove('has-focus');
    });
  }

  window.KosExperienceMotion = { refresh: refresh };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
