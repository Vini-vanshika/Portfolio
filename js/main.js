// Pops a cottage's bubble, then follows its link.
// Without JavaScript the links still work; they just skip the pop.
(() => {
  const POP_MS = 480;
  const REDUCED_MS = 120; // no movement, just long enough to see the bubble vanish
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cottages = [...document.querySelectorAll('.cottage')];
  let leaving = 0;

  for (const cottage of cottages) {
    // Enter on a focused link also fires click, so keyboards are covered.
    cottage.addEventListener('click', (event) => {
      // Leave "open in new tab" and similar clicks to the browser.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (leaving) return;
      cottage.classList.add('popping');
      leaving = setTimeout(() => location.assign(cottage.href), reduced.matches ? REDUCED_MS : POP_MS);
    });
  }

  // Browsers may restore this page exactly as it was left: refill the bubbles.
  addEventListener('pageshow', () => {
    clearTimeout(leaving);
    leaving = 0;
    cottages.forEach((cottage) => cottage.classList.remove('popping'));

    // Back buttons link to index.html#gaming etc. Return focus to that place.
    if (location.hash) document.getElementById(location.hash.slice(1))?.focus({ preventScroll: true });
  });
})();
