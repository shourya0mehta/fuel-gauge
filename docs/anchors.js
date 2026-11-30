/* In-page links scroll the whole way, smoothly, using the browser's own smooth scroll (it runs off the main
   thread, so it stays fluid while the page animates). The target is measured under the sticky nav; if
   something above it changed size during the trip, one short smooth correction follows when the scroll ends. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const stuck = (el) => el && getComputedStyle(el).position === 'sticky' && el.offsetWidth > innerWidth * 0.8 ? el.offsetHeight : 0;
  // the nav always counts; the step rail only sticks inside the tour, so it counts only for targets there
  const offset = (el) => {
    const nav = document.getElementById('nav'), rail = document.querySelector('.rail');
    return stuck(nav) + (el && rail && rail.parentElement.contains(el) ? stuck(rail) : 0) + 16;
  };
  const topOf = (el) => Math.max(0, Math.min(root.scrollHeight - innerHeight, el.getBoundingClientRect().top + scrollY - offset(el)));
  const targetOf = (hash) => { try { return hash && hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch (e) { return null; } };
  const setPad = () => { root.style.scrollPaddingTop = offset() + 'px'; };

  let pending = null, touched = false;
  ['wheel', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, () => { touched = true; }, { passive: true }));
  const settle = () => {
    const el = pending; pending = null;
    if (!el || touched) return;
    const want = topOf(el);
    if (Math.abs(want - scrollY) > 2) scrollTo({ top: want, behavior: 'smooth' });
  };
  addEventListener('scrollend', settle);

  function go(el, smooth) {
    setPad(); touched = false;
    const want = topOf(el);
    if (!smooth || Math.abs(want - scrollY) < 2) { scrollTo({ top: want, behavior: 'instant' }); return; }
    pending = el;
    scrollTo({ top: want, behavior: 'smooth' });
    if (!('onscrollend' in window)) setTimeout(settle, 1100);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    const el = targetOf(url.hash); if (!el) return;
    e.preventDefault();
    if (location.hash !== url.hash) history.pushState(null, '', url.hash);
    go(el, !reduce.matches);
  });
  addEventListener('popstate', () => { const el = targetOf(location.hash); if (el) go(el, false); });
  addEventListener('resize', setPad);
  setPad();
  if (location.hash) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const land = () => { const el = targetOf(location.hash); if (el) go(el, false); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', land); else land();
    addEventListener('load', land, { once: true });
  }
})();
