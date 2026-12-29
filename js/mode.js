// Sunrise or sunset. Runs in <head> so the page never flashes the wrong one.
(() => {
  const root = document.documentElement, BAR = { sunrise: '#A9CCE4', sunset: '#171A45' };
  let mode = 'sunrise';
  try { if (localStorage.getItem('mode') === 'sunset') mode = 'sunset'; } catch { /* private mode */ }
  const show = () => {
    root.dataset.mode = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[mode]);
    for (const input of document.querySelectorAll('input[name="mode"]')) input.checked = input.value === mode;
  };
  show();
  document.addEventListener('DOMContentLoaded', show);
  addEventListener('pageshow', show); // browsers may restore the old choice when going back
  document.addEventListener('change', (e) => {
    if (e.target.name !== 'mode') return;
    mode = e.target.value;
    try { localStorage.setItem('mode', mode); } catch { /* private mode */ }
    show();
    dispatchEvent(new Event('modechange'));
  });
})();
