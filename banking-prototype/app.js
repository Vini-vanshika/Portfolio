/* Moves between screens and works out which accounts match.
   Everything lives in `state` below. Nothing is stored or sent, and a refresh clears it. */

const emptyState = () => ({ answers: { time: '', program: '', ids: [] }, bank: '', place: '', saved: null });
let state = emptyState();

const screen = document.getElementById('screen');
const dialog = document.getElementById('saved');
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
  if (ids.includes('unsure')) return 'unsure';
  if (ids.includes(id)) return 'have';
  return id === 'permit' && time === 'notYet' ? 'onArrival' : 'missing';
}

function offerEnds(bank) {
  const today = new Date();
  const lastDay = new Date(today.getFullYear(), today.getMonth() + bank.offer.ends + 1, 0);
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][lastDay.getMonth()];
  return `${month}\u00a0${lastDay.getDate()},\u00a0${lastDay.getFullYear()}`;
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
  const name = SCREENS[location.hash.slice(1)] ? location.hash.slice(1) : 'start';
  // A later screen opened straight from a link gets sample answers
  if (!['start', 'check'].includes(name)) {
    if (!answered()) state.answers = structuredClone(SAMPLE_ANSWERS);
    if (name !== 'accounts' && !state.bank) state.bank = 'aldermoor';
    if (['review', 'done'].includes(name) && !state.place) state.place = 'airport';
  }
  const { title, html } = SCREENS[name]();
  screen.innerHTML = html;
  screen.dataset.name = name;
  document.title = `${title} (prototype)`;
  if (dialog.open) dialog.close();
  if (moveFocus) {
    scrollTo(0, 0);
    screen.querySelector('h1').focus({ preventScroll: true });
  }
}
const go = name => { location.hash = name; };

addEventListener('hashchange', () => show(true));

/* ---------- Answers ---------- */

function setError(fieldsetId, message) {
  const fieldset = document.getElementById(fieldsetId);
  fieldset.querySelector('.error').textContent = message;
  fieldset.classList.toggle('wrong', !!message);
}

screen.addEventListener('change', ({ target }) => {
  if (target.name === 'time' || target.name === 'program') state.answers[target.name] = target.value;
  if (target.name === 'place') state.place = target.value;
  if (target.name === 'ids') {
    const boxes = [...screen.querySelectorAll('[name=ids]')];
    // "Not sure" clears the others, and the others clear "not sure"
    if (target.checked) boxes.forEach(b => { if ((b.value === 'unsure') !== (target.value === 'unsure')) b.checked = false; });
    state.answers.ids = boxes.filter(b => b.checked).map(b => b.value);
    screen.querySelector('.heads-up').innerHTML = cardWarning();
  }
  const fieldset = target.closest('fieldset');
  if (fieldset) setError(fieldset.id, '');
});

screen.addEventListener('submit', event => {
  event.preventDefault();
  if (event.target.id === 'check-form') {
    const missing = [
      ['q-time', !state.answers.time, 'Choose how long you’ve been in Canada'],
      ['q-program', !state.answers.program, 'Choose what you’re studying'],
      ['q-ids', !state.answers.ids.length, 'Choose at least one, or “I’m not sure yet”'],
    ].filter(([id, isMissing, message]) => { setError(id, isMissing ? message : ''); return isMissing; });
    if (missing.length) return document.querySelector(`#${missing[0][0]} input`).focus();
    return go('accounts');
  }
  const step = event.target.dataset.step;
  if (step === 'visit' && !state.place) {
    setError('q-place', 'Choose where you’d like to go');
    return document.querySelector('#q-place input').focus();
  }
  if (step === 'review') state.saved = null;
  go({ details: 'visit', visit: 'review', review: 'done' }[step]);
});

screen.addEventListener('click', ({ target }) => {
  const button = target.closest('button');
  if (!button) return;
  if (button.dataset.choose) { state.bank = button.dataset.choose; go('bring'); }
  if ('restart' in button.dataset) { state = emptyState(); go('start'); }
  if ('save' in button.dataset) {
    state.saved = { step: button.form.dataset.step, bank: state.bank };
    dialog.innerHTML = savedDialog();
    dialog.showModal();
  }
});

// The resume link reopens the bank that was saved, even if another was chosen since
screen.addEventListener('click', ({ target }) => {
  if (target.closest('.resume')) state.bank = state.saved.bank;
});

dialog.addEventListener('click', ({ target }) => {
  if ('goStart' in target.dataset) { dialog.close(); go('start'); }
  if ('keepGoing' in target.dataset) dialog.close();
});

show(false);
