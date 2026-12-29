/* The size of the screen, and keeping the page still.
   On a Home Screen iPhone app the page can be told it's a few points taller than what shows. The extra then lets the
   whole page be dragged up and down a little. This finds the extra by trying to scroll, takes it off the height, and
   stops every drag that isn't inside something meant to scroll.
   It never zooms either. On an iPhone the smallest pinch turns double-tap zoom on, for anything that isn't a button. */
const Screen = (() => {
  let slack = 0, at = 0, tell = () => {};
  const typing = () => { const e = document.activeElement; return !!e && /^(INPUT|TEXTAREA)$/.test(e.tagName) && e.type !== 'file'; };
  const found = (y) => { if (y > 0.5 && y <= 80 && (at !== innerHeight || Math.ceil(y) > slack)) { slack = Math.ceil(y); at = innerHeight; tell(); } };
  const settle = () => { if (typing()) return; const v = window.visualViewport, y = Math.max(window.scrollY, v ? v.pageTop : 0); if (y > 0) { found(y); window.scrollTo(0, 0); } };
  const look = () => {
    if (typing()) return;
    const v = window.visualViewport;
    if (v && Math.abs(v.scale - 1) < 0.01) found(innerHeight - v.height);
    window.scrollTo(0, 100); settle();
  };
  const soon = () => [0, 250, 900].forEach((t) => setTimeout(look, t));
  addEventListener('scroll', settle, { passive: true });
  if (window.visualViewport) visualViewport.addEventListener('scroll', settle, { passive: true });
  addEventListener('resize', soon); addEventListener('pageshow', soon);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon(); });
  document.addEventListener('focusout', () => setTimeout(settle, 150));   // the keyboard can leave the page pushed up

  let free = false;
  const moves = (e) => { for (let n = e.target; n && n.nodeType === 1 && n !== document.body; n = n.parentElement) { if (n === document.activeElement && typing()) return true; if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return true; if (n.dataset.side && n.scrollWidth > n.clientWidth + 1) return true; } return false; };
  document.addEventListener('touchstart', (e) => { free = moves(e); }, { passive: true });
  document.addEventListener('touchmove', (e) => { if (!free && e.cancelable) e.preventDefault(); }, { passive: false });
  let last = 0;   // the second of two quick taps does nothing, except on something that can be tapped
  document.addEventListener('touchend', (e) => { const quick = e.timeStamp - last < 400; last = e.timeStamp; if (quick && e.cancelable && !e.target.closest('button, a, input, label, [data-drag], [data-tap]')) e.preventDefault(); }, { passive: false });

  return {
    onChange: (f) => { tell = f; },
    // top: the clock strip. h: what's left below it. under: room for the home bar, which some versions of iOS forget to report
    size: () => {
      const s = getComputedStyle(document.getElementById('safe')), top = parseFloat(s.paddingTop) || 0, bar = parseFloat(s.paddingBottom) || (navigator.standalone && Math.max(screen.width, screen.height) >= 780 ? 34 : 0);
      return { top, h: innerHeight - top - (at === innerHeight ? slack : 0), under: Math.max(0, bar - 14) };
    }
  };
})();
