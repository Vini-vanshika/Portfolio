// Without JavaScript the links still work; they just skip the pop and parallax.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Pop a cottage's bubble, then follow its link.
(() => {
  const POP_MS = 480;
  const REDUCED_MS = 120; // no movement, just long enough to see the bubble vanish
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

    // Back links point to index.html#gaming etc. Return focus to that place.
    if (location.hash) document.getElementById(location.hash.slice(1))?.focus({ preventScroll: true });
  });
})();

// Gentle parallax for mouse users. It sets one offset for the whole stage, so the
// photo, click areas, labels and bubbles always move together.
(() => {
  const scene = document.querySelector('.scene');
  const target = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let frame = 0;

  const step = () => {
    now.x += (target.x - now.x) * 0.06;
    now.y += (target.y - now.y) * 0.06;
    const settled = Math.abs(target.x - now.x) + Math.abs(target.y - now.y) < 0.004;
    scene.style.setProperty('--px', now.x.toFixed(4));
    scene.style.setProperty('--py', now.y.toFixed(4));
    frame = settled ? 0 : requestAnimationFrame(step);
  };
  const aim = (x, y) => {
    target.x = x;
    target.y = y;
    frame ||= requestAnimationFrame(step);
  };

  scene.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || reduced.matches) return;
    aim(1 - (2 * event.clientX) / innerWidth, 1 - (2 * event.clientY) / innerHeight);
  });
  document.documentElement.addEventListener('pointerleave', () => aim(0, 0));
})();
