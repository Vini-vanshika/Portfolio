// Case study pages: marks the current section in Contents, and runs the screen carousel.
// Without this Contents stays at the top of the page and the carousel still swipes.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const onFrame = (job) => { let waiting = false; return () => { if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; job(); }); } }; };

  /* ------------------------------------------------------------ Contents */

  const list = document.querySelector('.contents'), links = [...list.querySelectorAll('a')], sections = links.map((a) => document.querySelector(a.hash)), cover = document.querySelector('.cover');
  let current = null, picked = -1;
  const mark = () => {
    const box = list.getBoundingClientRect(), image = cover.getBoundingClientRect();
    list.classList.toggle('behind', image.top < box.bottom && image.bottom > box.top && image.right > box.left);
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const i = picked >= 0 ? picked : atEnd ? links.length - 1 : sections.findLastIndex((section) => section.getBoundingClientRect().top < innerHeight * 0.4);
    if (links[i] === current) return;
    current?.removeAttribute('aria-current');
    current = links[i] || null;
    current?.setAttribute('aria-current', 'true');
  };
  // The last sections are too short to reach the top, so a chosen one stays marked until the visitor scrolls on
  links.forEach((a, i) => a.addEventListener('click', () => { picked = i; mark(); }));
  for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(type, () => { picked = -1; }, { passive: true });
  addEventListener('scroll', onFrame(mark), { passive: true });
  addEventListener('resize', onFrame(mark));
  document.documentElement.classList.add('js');
  mark();

  /* ------------------------------------------------------------ Carousel */

  const box = document.querySelector('.carousel');
  if (!box) return;
  const track = box.querySelector('.track'), slides = [...track.children], controls = box.querySelector('.controls'), dots = box.querySelector('.dots'), status = box.querySelector('[role="status"]');
  const steps = [...controls.querySelectorAll('.step')], name = (slide) => slide.querySelector('.name').textContent;
  let stops = [], now = 0, going = false, rest;

  // Where the row can come to rest. Wide windows show several screens at once, so they need fewer stops (and dots).
  function measure() {
    const most = track.scrollWidth - track.clientWidth, first = slides[0].offsetLeft;
    const all = slides.map((slide) => Math.min(slide.offsetLeft - first, most)), last = all.findIndex((left) => left > most - 2);
    stops = last < 0 ? all : all.slice(0, last + 1);
    if (dots.children.length !== stops.length) dots.replaceChildren(...stops.map((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Show ${name(slides[i])}`);
      dot.addEventListener('click', () => go(i));
      return dot;
    }));
    now = Math.min(now, stops.length - 1);
    track.scrollTo({ left: stops[now], behavior: 'instant' });
    show(now);
  }
  function show(i) {
    now = i;
    [...dots.children].forEach((dot, k) => { if (k === i) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current'); });
    for (const step of steps) step.setAttribute('aria-disabled', String(!(i + Number(step.dataset.step) in stops)));
  }
  function go(i) {
    i = Math.max(0, Math.min(stops.length - 1, i));
    if (i === now) return;
    going = true; // ignore the screens passed on the way
    show(i);
    track.scrollTo({ left: stops[i], behavior: calm.matches ? 'instant' : 'smooth' });
    const inView = slides.filter((s) => s.offsetLeft >= stops[i] - 2 && s.offsetLeft + s.offsetWidth <= stops[i] + track.clientWidth + 2);
    status.textContent = inView.map(name).join(', ');
  }
  const nearest = () => stops.reduce((best, left, i) => (Math.abs(left - track.scrollLeft) < Math.abs(stops[best] - track.scrollLeft) ? i : best), 0);
  const settle = () => { going = false; show(nearest()); };
  for (const step of steps) step.addEventListener('click', () => go(now + Number(step.dataset.step)));
  track.addEventListener('scroll', onFrame(() => { if (!going) show(nearest()); clearTimeout(rest); rest = setTimeout(settle, 160); }), { passive: true });
  for (const type of ['pointerdown', 'wheel']) track.addEventListener(type, () => { going = false; }, { passive: true });
  controls.hidden = false;

  track.addEventListener('keydown', (e) => {
    const to = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: stops.length - 1 }[e.key];
    if (to === undefined || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    go(to);
  });
  new ResizeObserver(measure).observe(track);

  // The screens waiting off to the side load together, just before the carousel comes into view
  new IntersectionObserver(([seen], watch) => {
    if (!seen.isIntersecting) return;
    for (const img of track.querySelectorAll('img')) img.loading = 'eager';
    watch.disconnect();
  }, { rootMargin: '600px' }).observe(track);
})();
