/* The Profile tab: demo login, appointments, saved things, the ID checklist and settings.
   It all lives in `state` (app.js), so it lasts only until the page is closed or refreshed. */

const DEMO_NOTE = '<p class="notice"><strong>This is a demo.</strong> Nothing here is real or sent anywhere. It all clears when you close or refresh the page.</p>';
const message = () => state.message ? `<p class="done" id="message" tabindex="-1">${icon('tick')}<span>${state.message}</span></p>` : '';

const upcoming = () => state.bookings.filter(b => b.status === 'upcoming')
  .sort((a, b) => nextDays().indexOf(a.day) - nextDays().indexOf(b.day) || HOURS.indexOf(a.hour) - HOURS.indexOf(b.hour));
const time = booking => `${booking.day} at ${booking.hour}`;

/* The ID the example banks ask for. A student card is never on it */
const checklistIds = () => Object.keys(IDS).filter(id => BANKS.some(b => b.ids.includes(id)));

const PROFILE_SCREENS = {

  login: () => ({
    title: 'Demo login',
    html: `
    <div class="pad top">
      ${message()}
      ${picture('name-tag', 'Picture: sample student')}
      <h1 tabindex="-1">Try a demo profile</h1>
      <p>See your chats, saved accounts and ID checklist in one place.</p>
      <button class="button" type="button" data-log-in="sam">Continue as Sam (sample student)</button>
      <button class="button second" type="button" data-log-in="guest">Browse as guest</button>
      <p class="notice"><strong>This is a demo login.</strong> There’s no password or email. Nothing is real or sent anywhere, and it all clears when you close or refresh the page.</p>
      <p class="hint">Sam comes with example chats and saves. A guest starts empty.</p>
    </div>`,
  }),

  profile: () => {
    const sam = state.user === 'sam';
    const [next] = upcoming();
    const saved = Object.values(state.saves).flat().length;
    const ready = checklistIds().filter(id => idStatus(id) === 'have').length;
    const row = (to, picture, title, text) => `<li><a href="#${to}">${icon(picture, 'doc')}<span><strong>${title}</strong>${text}</span>${icon('next')}</a></li>`;
    return {
      title: 'Profile',
      html: `
      <div class="pad top">
        <div class="me"><span class="avatar" aria-hidden="true">${sam ? 'S' : icon('person')}</span><div><h1 tabindex="-1">${sam ? 'Hi, Sam!' : 'Hi there!'}</h1><span class="example">${sam ? 'Sample student' : 'Guest'}</span></div></div>
        ${DEMO_NOTE}
        <ul class="links">
          ${row('appointments', 'calendar', 'Appointments', next ? `Next: ${time(next)}` : 'Nothing coming up')}
          ${row('saved-items', 'bookmark', 'Saved', [saved ? `${saved} saved` : '', state.saved ? '1 sign-up to finish' : ''].filter(Boolean).join(', ') || 'Nothing saved yet')}
          ${row('checklist', 'list', 'My ID checklist', `${ready} of ${checklistIds().length} ready`)}
          ${row('profile-settings', 'sliders', 'Settings', `Tour, reset and ${sam ? 'log out' : 'leave guest mode'}`)}
        </ul>
      </div>`,
    };
  },

  /* ---------- Appointments ---------- */
  appointments: () => {
    const soon = upcoming();
    const past = state.bookings.filter(b => b.status !== 'upcoming').reverse();
    const card = b => `
      <li class="card">
        ${bankTop(bankById(b.bank), 'h3')}
        <div><p class="when">${icon('calendar')}<strong>${time(b)}</strong></p><p class="when">${icon('chat')}${TOPICS[b.topic]}</p></div>
        <div class="actions small">
          <a class="button second" href="#reschedule" data-move="${b.id}">Reschedule<span class="hidden"> ${bankById(b.bank).code} chat</span></a>
          <button class="button second" type="button" data-cancel="${b.id}">Cancel<span class="hidden"> ${bankById(b.bank).code} chat</span></button>
        </div>
      </li>`;
    const pastRow = b => `
      <li class="static">${mark(bankById(b.bank), 'small')}<span><strong>${bankById(b.bank).code}, ${lower(TOPICS[b.topic])}</strong>${time(b)}</span>
        ${b.status === 'cancelled' ? '<span class="tag no">Cancelled</span>' : '<span class="tag">Finished</span>'}</li>`;
    return {
      title: 'Appointments',
      html: `
      ${back('profile')}
      <div class="pad">
        <div class="intro"><h1 tabindex="-1">Appointments</h1><p>Demo chats only. Nothing here is real or sent to a bank.</p></div>
        ${message()}
        ${soon.length ? `
        <h2>Coming up</h2>
        <ul class="stack">${soon.map(card).join('')}</ul>
        <a class="button" href="#book">Book another chat</a>` : `
        ${picture('calendar', 'Picture: empty calendar')}
        <div class="intro"><h2>Nothing coming up</h2><p>Have a question about ID, accounts or cards? Book a demo chat and it will show up here.</p></div>
        <a class="button" href="#book">Book a chat</a>`}
        ${past.length ? `<h2>Past</h2><ul class="links">${past.map(pastRow).join('')}</ul>` : ''}
      </div>`,
    };
  },

  reschedule: () => {
    const booking = state.bookings.find(b => b.id === state.moving && b.status === 'upcoming');
    if (!booking) return PROFILE_SCREENS.appointments(); // opened straight from a link
    const byKey = items => Object.fromEntries(items.map(i => [i, i]));
    return {
      title: 'Pick a new time',
      html: `
      ${back('appointments')}
      <form class="pad" id="move-form" novalidate>
        ${bankLine(bankById(booking.bank), example)}
        <div class="intro"><h1 tabindex="-1">Pick a new time</h1><p>Your chat is on ${time(booking)}.</p></div>
        ${question('q-new-day', 'Which day?', `<div class="pairs">${choices('radio', 'newDay', byKey(nextDays()), booking.day, o => `<span>${o}</span>`)}</div>`)}
        ${question('q-new-hour', 'What time?', `<div class="pairs three">${choices('radio', 'newHour', byKey(HOURS), booking.hour, o => `<span>${o}</span>`)}</div>`)}
        <button class="button" type="submit">Save new time</button>
        <a class="button second" href="#appointments">Keep the old time</a>
      </form>`,
    };
  },

  /* ---------- Saved ---------- */
  'saved-items': () => {
    const { accounts, cards, pairs } = state.saves;
    const cardById = id => CARDS.find(c => c.id === id);
    const row = (kind, id, link, picture, name, text) => `
      <li class="with-remove"><a ${link}>${picture}<span><strong>${name}</strong>${text}</span></a>
        <button class="remove" type="button" data-remove="${kind}:${id}" aria-label="Remove ${name}">${icon('cross')}</button></li>`;
    const group = (title, rows) => rows.length ? `<h2>${title}</h2><ul class="links">${rows.join('')}</ul>` : '';
    return {
      title: 'Saved',
      html: `
      ${back('profile')}
      <div class="pad">
        <h1 tabindex="-1">Saved</h1>
        ${resumeCard()}
        ${group('Accounts', accounts.map(bankById).map(b => row('accounts', b.id, `href="#bring" data-bank="${b.id}"`, mark(b, 'small'), b.code, `${b.fee} ${b.feeNote}`)))}
        ${group('Credit cards', cards.map(cardById).map(c => row('cards', c.id, `href="#cards" data-card="${c.id}"`, mark(bankById(c.bank), 'small'), cardName(c), `${c.fee} ${c.feeNote}, ${c.rate} interest`)))}
        ${group('Comparisons', pairs.map(p => row('pairs', p, `href="#card-compare" data-pair="${p}"`, icon('compare', 'doc'), p.split('+').map(id => cardName(cardById(id))).join(' and '), '2 credit cards')))}
        ${accounts.length + cards.length + pairs.length ? '' : `
        <p>${state.saved ? 'You haven’t saved any accounts or cards yet.' : 'Nothing saved yet.'} Tap ${icon('bookmark', 'inline')} Save on an account or credit card to keep it here.</p>
        <a class="button" href="#accounts">Compare accounts</a>
        <a class="button second" href="#cards">See credit cards</a>`}
        <p class="hint">Saved for this visit only. All details are examples.</p>
      </div>`,
    };
  },

  /* ---------- My ID checklist ---------- */
  checklist: () => {
    const all = checklistIds();
    const have = all.filter(id => idStatus(id) === 'have');
    const missing = all.filter(id => idStatus(id) !== 'have');
    const item = (id, extra) => `<li>${icon(IDS[id].icon, 'doc')}<div><strong>${IDS[id].label}</strong><p>${IDS[id].note}</p>${extra}</div></li>`;
    const bankNote = b => {
      if (answered() && !b.programs.includes(state.answers.program)) return b.programNote;
      const needs = b.ids.filter(id => idStatus(id) !== 'have');
      return needs.length ? `Still needed: ${list(needs.map(id => lower(IDS[id].label)))}` : 'You have everything';
    };
    return {
      title: 'My ID checklist',
      html: `
      ${back('profile')}
      <div class="pad">
        <h1 tabindex="-1">My ID checklist</h1>
        <div class="count"><p><strong class="big">${have.length} of ${all.length}</strong> ready</p><div class="parts" aria-hidden="true">${all.map((id, i) => `<i${i < have.length ? ' class="on"' : ''}></i>`).join('')}</div></div>
        ${answered() ? '' : `<a class="prompt" href="#check"><span><strong>Not sure what you have?</strong>Answer 3 quick questions</span>${icon('next')}</a>`}
        ${have.length ? `
        <section class="docs yes" aria-labelledby="have-title">
          <h2 id="have-title">${icon('tick', 'badge')}You have</h2>
          <ul>${have.map(id => item(id, `<button class="link" type="button" data-id="${id}">I don’t have this<span class="hidden">: ${IDS[id].label}</span></button>`)).join('')}</ul>
        </section>` : ''}
        ${missing.length ? `
        <section class="docs no" aria-labelledby="missing-title">
          <h2 id="missing-title">${icon('alert', 'badge')}Still missing</h2>
          <ul>${missing.map(id => item(id, `${idStatus(id) === 'onArrival' ? '<span class="tag">You get this when you arrive</span>' : ''}<button class="button second" type="button" data-id="${id}">I have this now<span class="hidden">: ${IDS[id].label}</span></button>`)).join('')}</ul>
        </section>` : '<p class="notice"><strong>You’re ready!</strong> You have everything these example banks ask for.</p>'}
        <p class="hint">A student card isn’t on this list, because it won’t open an account.</p>
        <h2>What each bank needs</h2>
        <ul class="links">${BANKS.map(b => `<li><a href="#bring" data-bank="${b.id}">${mark(b, 'small')}<span><strong>${b.code}</strong>${bankNote(b)}</span>${icon('next')}</a></li>`).join('')}</ul>
        <p class="hint">These are example rules. Always check the ID list with the real bank.</p>
      </div>`,
    };
  },

  /* ---------- Settings ---------- */
  'profile-settings': () => {
    const row = (action, picture, title, text) => `<li><button type="button" data-${action}>${icon(picture, 'doc')}<span><strong>${title}</strong>${text}</span></button></li>`;
    return {
      title: 'Settings',
      html: `
      ${back('profile')}
      <div class="pad">
        <h1 tabindex="-1">Settings</h1>
        <ul class="links">
          ${row('show-tour', 'replay', 'Replay tour', 'See the 4 tips on Home again')}
          ${row('reset', 'bin', 'Reset demo', 'Clear everything and start like a first visit')}
          ${state.user === 'sam' ? row('log-out', 'leave', 'Log out', 'Clear this profile and go back to the demo login')
            : row('log-out', 'leave', 'Leave guest mode', 'Clear this visit and go back to the demo login')}
        </ul>
        ${DEMO_NOTE}
      </div>`,
    };
  },
};

const cancelDialog = booking => `
  <h2 id="saved-title">Cancel this chat?</h2>
  <p>${bankById(booking.bank).code}, ${time(booking)}</p>
  <button class="button" type="button" data-confirm-cancel="${booking.id}">Cancel chat</button>
  <button class="button second" type="button" data-keep-going>Keep it</button>`;
const resetDialog = () => `
  <h2 id="saved-title">Reset the demo?</h2>
  <p>This clears your demo chats, saved items, answers and sign-up. The tour will show again.</p>
  <button class="button" type="button" data-confirm-reset>Reset demo</button>
  <button class="button second" type="button" data-keep-going>Keep everything</button>`;

/* ---------- What the buttons do ---------- */

/* Anything the person did before logging in stays, and Sam's examples are added to it */
function logIn(user) {
  state.user = user;
  if (user === 'sam') {
    if (!answered()) state.answers = structuredClone(SAM.answers);
    state.saved = state.saved || { ...SAM.signUp };
    for (const kind in state.saves) state.saves[kind] = [...new Set([...state.saves[kind], ...SAM.saves[kind]])];
    SAM.bookings.forEach(({ inDays, daysAgo, ...booking }) => {
      const past = new Date();
      past.setDate(past.getDate() - (daysAgo || 0));
      while (!(past.getDay() % 6)) past.setDate(past.getDate() - 1); // never on a weekend
      addBooking(daysAgo ? { ...booking, day: dayLabel(past), status: 'finished' } : { ...booking, day: nextDays()[inDays - 1] });
    });
  }
  if (location.hash === '#login') go('profile');
  else show(true);
}

function logOut() {
  state = emptyState();
  state.message = 'You’ve left the demo profile.';
  go('profile');
}

function resetDemo() {
  state = emptyState();
  forgetTour();
  go('home');
}

function addBooking(booking) {
  const id = `chat-${state.bookings.length + 1}`;
  state.bookings.push({ id, status: 'upcoming', ...booking });
  return id;
}

function cancelBooking(id) {
  const booking = state.bookings.find(b => b.id === id);
  booking.status = 'cancelled';
  state.message = `Your ${bankById(booking.bank).code} chat is cancelled. Nothing was sent.`;
  show(true);
}

function moveBooking(form) {
  const booking = state.bookings.find(b => b.id === state.moving);
  const [day, hour] = [form.get('newDay'), form.get('newHour')];
  if (!allAnswered([['q-new-day', day, 'Choose a day'], ['q-new-hour', hour, 'Choose a time']])) return;
  Object.assign(booking, { day, hour });
  state.message = `Your ${bankById(booking.bank).code} chat is now on ${time(booking)}. Nothing was sent.`;
  go('appointments');
}

/* Adds to, or takes out of, one of the saved lists */
function toggleSave(key) {
  const [kind, id] = key.split(':');
  const list = state.saves[kind];
  state.saves[kind] = list.includes(id) ? list.filter(i => i !== id) : [...list, id];
}

/* Changes only the button, so any open details stay open */
function keep(button) {
  toggleSave(button.dataset.keep);
  const kept = button.getAttribute('aria-pressed') === 'false';
  button.setAttribute('aria-pressed', kept);
  button.querySelector('span').textContent = kept ? 'Saved' : button.dataset.label;
}

function removeSaved(button) {
  const at = [...screen.querySelectorAll('.remove')].indexOf(button);
  toggleSave(button.dataset.remove);
  show(false);
  const left = [...screen.querySelectorAll('.remove')];
  (left[Math.min(at, left.length - 1)] || screen.querySelector('h1')).focus({ preventScroll: true });
}

function toggleId(id) {
  const had = state.answers.ids.includes(id);
  state.answers.ids = Object.keys(IDS).filter(i => i === id ? !had : state.answers.ids.includes(i));
  show(false);
  screen.querySelector(`[data-id="${id}"]`).focus();
}

function profileClick(button) {
  const { dataset } = button;
  if (dataset.logIn) logIn(dataset.logIn);
  if ('logOut' in dataset) logOut();
  if ('showTour' in dataset) { forgetTour(); go('home'); }
  if (dataset.remove) removeSaved(button);
  if (dataset.id) toggleId(dataset.id);
  if (dataset.cancel || 'reset' in dataset) {
    dialog.innerHTML = dataset.cancel ? cancelDialog(state.bookings.find(b => b.id === dataset.cancel)) : resetDialog();
    dialog.showModal();
  }
}
