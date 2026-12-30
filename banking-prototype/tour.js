/* A 4-step tour of Home for first-time visitors.
   The browser remembers only that the tour has been shown, nothing about the person. */

const TOUR = [
  { target: '.sheet > .button', title: 'Check what I need', text: 'Answer 3 questions to see your ID list.' },
  { target: '#tabs [href="#accounts"]', title: 'Compare', text: 'View accounts and credit cards side by side.' },
  { target: '#tabs [href="#nearby"]', title: 'Nearby', text: 'Find example branches by postal code.' },
  { target: '#tabs [href="#chat"]', title: 'Chat', text: 'Ask the demo helper or try booking a chat.' },
];
const TOUR_KEY = 'student-accounts-tour';
const GAP = 20;  // between the target and the tooltip
const EDGE = 12; // between the tooltip and the side of the screen

let tourStep = 0;
let tourShown = false; // also covers browsers that block storage: then it shows once per page load
try { tourShown = localStorage.getItem(TOUR_KEY) === 'shown'; } catch {}

/* A modal dialog keeps the keyboard and screen readers inside the tour, and Escape closes it */
const tour = document.createElement('dialog');
tour.className = 'tour';
tour.setAttribute('aria-labelledby', 'tour-title');
tour.setAttribute('aria-describedby', 'tour-count tour-text');
tour.innerHTML = `
  <div class="spot"></div>
  <div class="tooltip">
    <div role="status">
      <p class="hint" id="tour-count"></p>
      <h2 id="tour-title" tabindex="-1"></h2>
      <p id="tour-text"></p>
    </div>
    <div class="tooltip-buttons">
      <button class="link" type="button" data-tour="skip">Skip</button>
      <button class="button second" type="button" data-tour="back">Back</button>
      <button class="button" type="button" data-tour="next"></button>
    </div>
  </div>`;
document.body.append(tour);

const spot = tour.querySelector('.spot');
const tooltip = tour.querySelector('.tooltip');
const tourTarget = () => document.querySelector(TOUR[tourStep].target);
const between = (value, low, high) => Math.max(low, Math.min(value, high));

/* The next visit to Home counts as the first one again */
function forgetTour() {
  tourShown = false;
  try { localStorage.removeItem(TOUR_KEY); } catch {}
}

function startTour() {
  tourShown = true;
  try { localStorage.setItem(TOUR_KEY, 'shown'); } catch {}
  tour.showModal();
  showTourStep(0);
  document.getElementById('tour-title').focus({ preventScroll: true });
}

function showTourStep(step) {
  tourStep = step;
  const { title, text } = TOUR[step];
  document.getElementById('tour-count').textContent = `${step + 1} of ${TOUR.length}`;
  document.getElementById('tour-title').textContent = title;
  document.getElementById('tour-text').textContent = text;
  const next = tour.querySelector('[data-tour=next]');
  next.textContent = step === TOUR.length - 1 ? 'Done' : 'Next';
  if (!step && document.activeElement.dataset.tour === 'back') next.focus(); // Back is about to be turned off
  tour.querySelector('[data-tour=back]').disabled = !step;
  showTarget();
}

/* On short screens, scrolls so the target is in view with room for the tooltip above it */
function showTarget() {
  if (!tour.open) return;
  const { top, bottom } = tourTarget().getBoundingClientRect();
  const room = tooltip.offsetHeight + GAP + EDGE;
  const inNav = tourTarget().closest('#tabs');
  if (!inNav && (top < room || bottom > document.getElementById('tabs').getBoundingClientRect().top)) scrollBy(0, top - room);
  placeTour();
}

/* Puts the highlight around the target, and the tooltip above it (or below, if there's no room) */
function placeTour() {
  if (!tour.open) return;
  const target = tourTarget().getBoundingClientRect();
  const app = document.querySelector('.app').getBoundingClientRect();
  const around = 6;
  const left = Math.max(target.left - around, app.left + 2);
  Object.assign(spot.style, {
    left: `${left}px`,
    top: `${target.top - around}px`,
    width: `${Math.min(target.right + around, app.right - 2) - left}px`,
    height: `${Math.min(target.bottom + around, innerHeight - 2) - target.top + around}px`,
  });
  const middle = (target.left + target.right) / 2;
  const { offsetWidth: width, offsetHeight: height } = tooltip;
  const above = target.top - GAP - height;
  const below = above < EDGE && target.bottom + GAP + height <= innerHeight - EDGE;
  const tipLeft = between(middle - width / 2, app.left + EDGE, app.right - EDGE - width);
  tooltip.classList.toggle('below', below);
  tooltip.style.left = `${tipLeft}px`;
  tooltip.style.top = `${Math.max(EDGE, below ? target.bottom + GAP : above)}px`;
  tooltip.style.setProperty('--arrow', `${between(middle - tipLeft, 30, width - 30)}px`);
}
addEventListener('resize', showTarget);
addEventListener('scroll', placeTour);
document.fonts.ready.then(showTarget);

tour.addEventListener('click', ({ target }) => {
  if (target === spot) { // tapping the highlighted button uses it
    const button = tourTarget();
    tour.close();
    button.click();
  }
  const action = target.dataset.tour;
  if (action === 'skip' || (action === 'next' && tourStep === TOUR.length - 1)) tour.close();
  else if (action) showTourStep(tourStep + (action === 'next' ? 1 : -1));
});
