/* In-page links that land once, smoothly, right under the nav.
   The target's position is re-read on every frame, so an image or chart that finishes loading mid-scroll
   can't send the page to the wrong section. Long jumps cut to just before the target and glide the last
   stretch, so whole sections never stream past. Any wheel, touch or key from the reader takes over at once. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const stuck = (el) => el && getComputedStyle(el).position === 'sticky' && el.offsetWidth > innerWidth * 0.8 ? el.offsetHeight : 0;
  // the nav always counts; the step rail only sticks inside the tour, so it counts only for targets there
  const offset = (el) => {
    const nav = document.getElementById('nav'), rail = document.querySelector('.rail');
    return stuck(nav) + (rail && rail.parentElement.contains(el) ? stuck(rail) : 0) + 16;
  };
  const maxY = () => root.scrollHeight - innerHeight;
  const topOf = (el) => Math.max(0, Math.min(maxY(), el.getBoundingClientRect().top + scrollY - offset(el)));
  const targetOf = (hash) => { try { return hash && hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch (e) { return null; } };
  const setPad = () => { root.style.scrollPaddingTop = offset() + 'px'; };

  let raf = 0;
  const cancel = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
  ['wheel', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, cancel, { passive: true }));

  function go(el, smooth) {
    cancel(); setPad();
    let want = topOf(el);
    let from = scrollY;
    const lead = innerHeight * 0.6;
    if (smooth && Math.abs(want - from) > lead) { from = want - Math.sign(want - from) * lead; scrollTo(0, from); }
    const D = smooth ? 460 : 0, t0 = performance.now();
    let arrived = 0;
    const frame = (now) => {
      want = topOf(el);
      const k = D ? Math.min(1, (now - t0) / D) : 1;
      const e = 1 - Math.pow(1 - k, 3);
      scrollTo(0, from + (want - from) * e);
      if (k < 1) { raf = requestAnimationFrame(frame); return; }
      // hold the spot briefly in case something above it is still settling, then let go
      if (!arrived) arrived = now;
      raf = now - arrived < 500 ? requestAnimationFrame(frame) : 0;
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
