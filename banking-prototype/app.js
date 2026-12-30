/* Moves between screens and works out which accounts match.
   Everything lives in `state` below. None of it is stored or sent, and a refresh clears it. */

const emptyState = () => ({
  answers: { time: '', program: '', ids: [] }, bank: '', place: '', saved: null, // finding and opening an account
  group: 'all', picks: [],                                   // credit cards: the filter, and up to 2 to compare
  searched: false, branch: '',                               // nearby: the postal code itself is never kept
  booking: { bank: '', topic: '', day: '', hour: '' }, page: '',
  thread: [], subject: 'ID',                                 // the helper
  user: '', bookings: [], latest: '', moving: '',            // profile: who is using it, their demo chats, the newest and the one being moved
  saves: { accounts: [], cards: [], pairs: [] }, look: '',   // what they saved, and a saved card to scroll to
  message: '',                                               // said once at the top of the next screen
});
let state = emptyState();

const screen = document.getElementById('screen');
const dialog = document.getElementById('saved');
const tabBar = document.getElementById('tabs');
const bankById = id => BANKS.find(b => b.id === id);

/* ---------- Matching ---------- */

/* Why an account doesn't fit, or '' if it does */
function findProblem(bank) {
  if (!bank.programs.includes(state.answers.program)) return bank.programNote;
  const missing = bank.ids.filter(id => idStatus(id) === 'missing');
  return missing.some(id => !IDS[id].getLater) ? `You still need a ${missing.map(id => lower(IDS[id].label)).join(' and a ')}.` : '';
}

/* Where the student stands with one piece of ID: 'have', 'onArrival', 'missing' or 'unsure' */
function idStatus(id) {
  const { time, ids } = state.answers;
  if (!ids.length || ids.includes('unsure')) return 'unsure';
  if (ids.includes(id)) return 'have';
  return id === 'permit' && time === 'notYet' ? 'onArrival' : 'missing';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function offerEnds(bank) {
  const today = new Date();
  const lastDay = new Date(today.getFullYear(), today.getMonth() + bank.offer.ends + 1, 0);
  return `${MONTHS[lastDay.getMonth()]}\u00a0${lastDay.getDate()},\u00a0${lastDay.getFullYear()}`;
}

const dayLabel = day => `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day.getDay()]}, ${MONTHS[day.getMonth()]} ${day.getDate()}`;

/* The next 4 weekdays, for the demo booking. Skips the fixed-date holidays */
function nextDays() {
  const holidays = ['Jan 1', 'Jul 1', 'Dec 25', 'Dec 26'];
  const days = [];
  for (let day = new Date(); days.length < 4;) {
    day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    if (day.getDay() % 6 && !holidays.includes(dayLabel(day).slice(5))) days.push(dayLabel(day));
  }
  return days;
}

const offerOpen = bank => bank.offer.months === null || TIMES[state.answers.time].months < bank.offer.months;

function cardWarning() {
  const { ids } = state.answers;
  return ids.includes('studentCard') && !ids.includes('passport')
    ? `<p>${icon('alert', 'badge')}<span><strong>A student card won’t open an account.</strong> You’ll need your passport too.</span></p>` : '';
}

/* ---------- Moving between screens ---------- */

const answered = () => state.answers.time && state.answers.program && state.answers.ids.length;

function show(moveFocus) {
  const name = SCREENS[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
  // For later screens opened straight from a link
  if (!state.bank) state.bank = BANKS[1].id;
  if (['review', 'done'].includes(name) && !state.place) state.place = 'airport';
  const { title, html } = SCREENS[name in PROFILE_SCREENS && !state.user ? 'login' : name]();
  screen.innerHTML = html;
  screen.dataset.name = name;
  tabBar.innerHTML = tabs(name);
  tabBar.hidden = name in STEPS; // sign-up has its own Back and Save for later
  document.title = `${title} (prototype)`;
  if (dialog.open) dialog.close();
  if (tour.open) tour.close();
  if (moveFocus) {
    scrollTo(0, 0);
    (document.getElementById('message') || screen.querySelector('h1')).focus({ preventScroll: true });
    if (state.look) { // a card opened from Saved
      const card = document.getElementById(`card-${state.look}`);
      card.scrollIntoView();
      card.querySelector('h2').focus({ preventScroll: true });
    }
  }
  state.message = state.look = '';
  if (name === 'home' && !tourShown) startTour();
}
const go = name => { location.hash = name; };

addEventListener('hashchange', () => show(true));

/* ---------- Answers ---------- */

function setError(fieldsetId, message) {
  const fieldset = document.getElementById(fieldsetId);
  fieldset.querySelector('.error').textContent = message;
  fieldset.classList.toggle('wrong', !!message);
}

/* Shows each problem and moves to the first one. Returns true when there is nothing to fix */
function allAnswered(questions) {
  const missing = questions.filter(([id, value, message]) => { setError(id, value ? '' : message); return !value; });
  if (missing.length) document.querySelector(`#${missing[0][0]} input`).focus();
  return !missing.length;
}

screen.addEventListener('change', ({ target }) => {
  const { name, value } = target;
  if (name === 'time' || name === 'program') state.answers[name] = value;
  if (name === 'place') state.place = value;
  if (name in state.booking) state.booking[name] = value;
  if (name === 'ids') {
    const boxes = [...screen.querySelectorAll('[name=ids]')];
    // "Not sure" clears the others, and the others clear "not sure"
    if (target.checked) boxes.forEach(b => { if ((b.value === 'unsure') !== (value === 'unsure')) b.checked = false; });
    state.answers.ids = boxes.filter(b => b.checked).map(b => b.value);
    screen.querySelector('.heads-up').innerHTML = cardWarning();
  }
  if (name === 'group') { state.group = value; document.getElementById('card-list').innerHTML = cardList(); }
  if (name === 'subject') {
    state.subject = value;
    document.getElementById('suggestions').innerHTML = suggestions();
    document.getElementById(`subject-${value}`).focus();
  }
  const fieldset = target.closest('fieldset');
  if (fieldset && fieldset.querySelector('.error')) setError(fieldset.id, '');
});

screen.addEventListener('submit', event => {
  event.preventDefault();
  const { id, dataset } = event.target;
  if (id === 'check-form') {
    const { time, program, ids } = state.answers;
    if (allAnswered([
      ['q-time', time, 'Choose how long you’ve been in Canada'],
      ['q-program', program, 'Choose what you’re studying'],
      ['q-ids', ids.length, 'Choose at least one, or “I’m not sure yet”'],
    ])) go('accounts');
  }
  if (id === 'sign-up-form') {
    if (dataset.step === 'visit' && !allAnswered([['q-place', state.place, 'Choose where you’d like to go']])) return;
    if (dataset.step === 'review') state.saved = null;
    go({ details: 'visit', visit: 'review', review: 'done' }[dataset.step]);
  }
  if (id === 'book-form') {
    const { bank, topic, day, hour } = state.booking;
    if (allAnswered([['q-bank', bank, 'Choose a bank'], ['q-topic', topic, 'Choose a topic'], ['q-day', day, 'Choose a day'], ['q-hour', hour, 'Choose a time']])) {
      state.latest = addBooking({ bank, topic, day, hour });
      state.booking = emptyState().booking;
      go('booked');
    }
  }
  if (id === 'move-form') moveBooking(new FormData(event.target));
  if (id === 'postal-form') findBranches();
  if (id === 'ask-form') askTyped();
});

screen.addEventListener('click', ({ target }) => {
  const link = target.closest('a');
  if (link) {
    if (link.matches('.resume')) state.bank = state.saved.bank; // the saved bank, even if another was chosen since
    if (link.dataset.page) state.page = link.dataset.page;
    if (link.dataset.book) state.booking.bank = link.dataset.book;
    if (link.dataset.bank) state.bank = link.dataset.bank;
    if (link.dataset.pair) state.picks = link.dataset.pair.split('+');
    if (link.dataset.card) { state.look = link.dataset.card; state.group = 'all'; }
    if (link.dataset.move) state.moving = link.dataset.move;
  }
  const button = target.closest('button');
  if (!button) return;
  const { dataset } = button;
  if (dataset.choose) { state.bank = dataset.choose; go('bring'); }
  if (dataset.pick) pickCard(button);
  if (dataset.branch) chooseBranch(button);
  if (dataset.ask) ask(ANSWERS[dataset.ask]);
  if ('examplePostal' in dataset) { document.getElementById('postal').value = 'A1A 1A1'; findBranches(); }
  if ('replayTour' in dataset) startTour();
  if ('restart' in dataset) { // the profile and anything saved stay
    const { answers, bank, place } = emptyState();
    Object.assign(state, { answers, bank, place });
    go('home');
  }
  if (dataset.keep) keep(button);
  profileClick(button);
  if ('save' in dataset) {
    state.saved = { step: button.form.dataset.step, bank: state.bank };
    dialog.innerHTML = savedDialog();
    dialog.showModal();
  }
});

dialog.addEventListener('click', ({ target }) => {
  if ('goHome' in target.dataset) { dialog.close(); go('home'); }
  if ('keepGoing' in target.dataset) dialog.close();
  if (target.dataset.confirmCancel) { dialog.close(); cancelBooking(target.dataset.confirmCancel); }
  if ('confirmReset' in target.dataset) { dialog.close(); resetDemo(); }
});

/* ---------- Credit cards ---------- */

function pickCard(button) {
  const id = button.dataset.pick;
  const picked = state.picks.includes(id);
  const full = !picked && state.picks.length === 2;
  if (!full) state.picks = picked ? state.picks.filter(p => p !== id) : [...state.picks, id];
  document.getElementById('card-list').innerHTML = cardList();
  document.getElementById('tray').innerHTML = tray(full);
  screen.querySelector(`[data-pick="${id}"]`).focus({ preventScroll: true });
}

/* ---------- Nearby ---------- */

/* Checks the shape of the postal code, then clears it. It is never put in `state`, stored or sent */
function findBranches() {
  const field = document.getElementById('postal');
  const valid = /^[a-z]\d[a-z][ -]?\d[a-z]\d$/i.test(field.value.trim());
  document.getElementById('postal-error').textContent = valid ? '' : 'Enter a Canadian postal code, like A1A 1A1';
  field.setAttribute('aria-invalid', !valid);
  if (!valid) return field.focus();
  field.value = '';
  state.searched = true;
  document.getElementById('branches').innerHTML = branches();
  document.getElementById('found').focus({ preventScroll: true });
}

function chooseBranch(button) {
  state.branch = button.dataset.branch;
  const place = button.matches('.pin') ? '.pin' : '.links button';
  document.getElementById('branches').innerHTML = branches();
  screen.querySelector(`${place}[data-branch="${state.branch}"]`).focus({ preventScroll: true });
}

/* ---------- The helper ---------- */

const askBank = [['#book', 'Book a chat, or find the bank’s own page']];

function reply(question, answer) {
  state.thread.push({ from: 'you', text: question }, answer);
  document.getElementById('thread').innerHTML = thread();
  const said = document.querySelectorAll('.said');
  said[said.length - 1].focus({ preventScroll: true });
  said[said.length - 2].scrollIntoView({ block: 'start' });
}

function ask(answer, typed) {
  if (!answer || answer.unsure) return reply(typed || answer.ask, { text: UNSURE, unsure: true, links: askBank });
  reply(typed || answer.ask, { text: answer.say(), closest: typed ? answer.ask : '', links: [answer.link] });
}

function askTyped() {
  const field = document.getElementById('ask');
  const text = field.value.trim();
  document.getElementById('ask-error').textContent = text ? '' : 'Type a question first';
  if (!text) return field.focus();
  field.value = '';
  // Anything that looks like an email, a long number, a postal code or an ID number is dropped, not shown
  if (/@|(\d[\s-]?){5,}|[a-z]\d[a-z]\s?\d[a-z]\d|\b[a-z]{1,2}\d{4,}/i.test(text)) {
    return reply('(Message removed)', { text: 'That looked like personal details, so I removed it. Please ask again without names, numbers or addresses.', unsure: true });
  }
  const said = text.toLowerCase();
  const has = word => new RegExp(`\\b${word}`).test(said);
  if (ONLY_THE_BANK.some(has)) return ask(null, text);
  const best = ANSWERS.map(a => [a.words.filter(has).join('').length, a]).sort((a, b) => b[0] - a[0])[0];
  ask(best[0] ? best[1] : null, text);
}

show(false);
