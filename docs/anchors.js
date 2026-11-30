/* In-page links glide the whole distance to their section, frame by frame, with an ease-in-out curve.
   (Chrome's built-in smooth scroll jumps most of a long distance in one frame, which reads as a jump.)
   The target is re-read every frame, so it lands exactly under the sticky nav even if something above it
   changes size on the way. Any wheel, touch or key from the reader takes over at once. */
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
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  let raf = 0;
  const cancel = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
  ['wheel', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, cancel, { passive: true }));

  function go(el, smooth) {
    cancel(); setPad();
    const from = scrollY, dist = Math.abs(topOf(el) - from);
    if (!smooth || dist < 2) { scrollTo(0, topOf(el)); return; }
    const D = Math.min(1100, 520 + dist * 0.07), t0 = performance.now();
    const frame = (now) => {
      const k = Math.min(1, (now - t0) / D);
      scrollTo(0, from + (topOf(el) - from) * ease(k));
      raf = k < 1 ? requestAnimationFrame(frame) : 0;
    };
    raf = requestAnimationFrame(frame);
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
