/* One function per screen. Each returns HTML and reads the shared `state` in app.js. */

const list = words => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
const lower = text => text[0].toLowerCase() + text.slice(1);
const plain = text => text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); // for anything a person typed
const wide = matchMedia('(min-width: 900px)'); // room for the cards side by side

const back = to => `<a class="back" href="#${to}">${icon('back')}Back</a>`;
const bullets = items => `<ul class="dots">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const example = '<span class="example">Example</span>';
const bankTop = (bank, tag = 'h2') => `<div class="bank-top">${mark(bank)}<${tag} class="names"><span class="code">${bank.code}</span> <span class="full">${bank.full}</span></${tag}>${example}</div>`;
const bankLine = (bank, extra = '') => `<p class="bank-line">${mark(bank, 'small')}<span><strong>${bank.code}</strong> ${bank.full}</span>${extra}</p>`;
const conditions = bank => [
  `Open the account by ${offerEnds(bank)}`,
  ...(bank.offer.months ? [`Open it within ${bank.offer.months} months of arriving`] : []),
  bank.offer.task,
];

/* A list of choices. `row` draws the inside of each label */
const choices = (type, name, options, chosen, row) => Object.entries(options).map(([value, option]) => `
  <label class="option">
    <input type="${type}" name="${name}" value="${value}" id="${name}-${value}"${[].concat(chosen).includes(value) ? ' checked' : ''}>
    ${row(option, value)}
  </label>`).join('');
const question = (id, title, body, hint = '') => `
  <fieldset id="${id}">
    <legend>${title}</legend>
    ${hint ? `<p class="hint">${hint}</p>` : ''}
    <p class="error" role="alert"></p>
    ${body}
  </fieldset>`;

const compareSwitch = now => `
  <nav class="switch" aria-label="What to compare">
    <a href="#accounts"${now === 'accounts' ? ' aria-current="page"' : ''}>Accounts</a>
    <a href="#cards"${now === 'cards' ? ' aria-current="page"' : ''}>Credit cards</a>
  </nav>`;

/* The unfinished sign-up, if there is one */
const resumeCard = () => state.saved ? `<a class="resume" href="#${state.saved.step}">${mark(bankById(state.saved.bank))}<span><strong>Continue your sign-up</strong>${bankById(state.saved.bank).code}, step ${stepNumber(state.saved.step)} of 3</span>${icon('next')}</a>` : '';

/* Saves an account, card or pair of cards to the profile, or takes it out again */
const keepButton = (kind, id, name, label = 'Save') => {
  const kept = state.saves[kind].includes(id);
  return `<button class="button second keep" type="button" data-keep="${kind}:${id}" data-label="${label}" aria-pressed="${kept}">${icon('bookmark')}<span>${kept ? 'Saved' : label}</span><span class="hidden"> ${name}</span></button>`;
};
const cardName = card => `${bankById(card.bank).code} ${card.name}`;

/* Links to each bank's own booking page. The banks are made up, so these open an example page */
const bankPages = banks => `
  <ul class="links">${banks.map(b => `<li><a href="#bank-page" data-page="${b.id}">${mark(b, 'small')}<span><strong>${b.code} booking page</strong>Example link</span>${icon('next')}</a></li>`).join('')}</ul>`;

const SCREENS = {

  /* ---------- Home ---------- */
  home: () => ({
    title: 'Student accounts',
    html: `
    <div class="hero">
      <p class="brand">Student accounts</p>
      <p class="hellos">Bonjour, namaste, hola, ni hao, salaam</p>
      <h1 tabindex="-1">Hello, and welcome!</h1>
      <p>Let’s find a bank account that fits you, and the ID you need to open it.</p>
      ${picture('arrival', 'Picture: welcome')}
    </div>
    <div class="sheet">
      ${resumeCard()}
      <a class="button" href="#check">Check what I need</a>
      <p class="hint centre">3 questions. You can do this before you fly.</p>
      <h2>Good to know</h2>
      <a class="tip" href="#accounts">${picture('papers', 'Picture')}<span><strong>A student card won’t open an account</strong>See the ID each bank needs</span></a>
      <h2>More help</h2>
      <ul class="tiles">
        <li><a href="#cards">${icon('credit')}Credit cards</a></li>
        <li><a href="#nearby">${icon('pin')}Find a branch</a></li>
        <li><a href="#helper">${icon('chat')}Ask the helper</a></li>
        <li><a href="#book">${icon('calendar')}Book a chat</a></li>
      </ul>
      <button class="link replay" type="button" data-replay-tour>Replay tour</button>
    </div>`,
  }),

  /* ---------- Quick check ---------- */
  check: () => {
    const { time, program, ids } = state.answers;
    return {
      title: 'Quick check',
      html: `
      ${back('home')}
      <form class="pad" id="check-form" novalidate>
        <div class="intro"><h1 tabindex="-1">Quick check</h1><p>3 questions. Your answers stay on this page.</p></div>
        ${question('q-time', 'How long have you been in Canada?',
          `<div class="pairs">${choices('radio', 'time', TIMES, time, o => `<span>${o.label}</span>`)}</div>`)}
        ${question('q-program', 'What are you studying?',
          choices('radio', 'program', PROGRAMS, program, o => `${icon(o.icon, 'doc')}<span>${o.label}</span>`))}
        ${question('q-ids', 'Which of these do you have?',
          `${choices('checkbox', 'ids', { ...IDS, unsure: { label: 'I’m not sure yet' } }, ids, o => `${o.icon ? icon(o.icon, 'doc') : ''}<span>${o.label}</span>`)}
          <div class="heads-up" role="status">${cardWarning()}</div>`, 'Choose all that you have.')}
        <button class="button" type="submit">See matching accounts</button>
      </form>`,
    };
  },

  /* ---------- Compare accounts ---------- */
  accounts: () => {
    const { time, program, ids } = state.answers;
    const results = BANKS.map(bank => ({ bank, problem: answered() ? findProblem(bank) : '' }));
    const fits = results.filter(r => !r.problem).map(r => r.bank);
    const misses = results.filter(r => r.problem);
    const have = ids.includes('unsure') ? 'not sure about ID' : list(ids.map(id => lower(IDS[id].label)));
    const idLine = id => ({
      have: `<li>${icon('tick', 'yes')}<span>${IDS[id].label}<span class="hidden"> (you have this)</span></span></li>`,
      onArrival: `<li>${icon('alert', 'no')}<span class="split">${IDS[id].label} <span class="tag">On arrival</span></span></li>`,
      missing: `<li>${icon('alert', 'no')}<span class="split">${IDS[id].label} <span class="tag no">Missing</span></span></li>`,
      unsure: `<li>${icon(IDS[id].icon, 'doc')}<span>${IDS[id].label}</span></li>`,
    })[idStatus(id)];
    const offerTag = b => !answered() ? '' : offerOpen(b)
      ? `<span class="tag yes">${icon('tick')}Still open</span>`
      : `<span class="tag no">${icon('cross')}Too late<span class="hidden"> for you</span></span>`;
    const card = b => `
      <li class="card account">
        ${bankTop(b)}
        <dl>
          <div class="fee"><dt>Monthly fee</dt><dd><strong class="big">${b.fee}</strong>${b.feeNote}</dd></div>
          <div class="offer"><dt>Welcome offer</dt><dd><strong class="big${answered() && !offerOpen(b) ? ' missed' : ''}">${b.offer.amount}</strong>Ends ${offerEnds(b)}${offerTag(b)}</dd></div>
          <div class="ids"><dt>ID you need</dt><dd><ul>${b.ids.map(idLine).join('')}</ul></dd></div>
        </dl>
        <details${wide.matches ? ' open' : ''}>
          <summary>Perks and offer conditions<span class="hidden"> for ${b.code}</span></summary>
          <h3>Perks</h3>${bullets(b.perks)}
          <h3>To get the ${b.offer.amount}</h3>${bullets(conditions(b))}
        </details>
        <div class="actions"><button class="button" type="button" data-choose="${b.id}">Choose ${b.code}</button>${keepButton('accounts', b.id, b.code)}</div>
      </li>`;
    const title = !answered() ? 'Compare accounts'
      : fits.length ? `${fits.length} ${fits.length === 1 ? 'account fits' : 'accounts fit'} you` : 'You need a passport first';
    return {
      title,
      html: `
      ${compareSwitch('accounts')}
      <div class="pad">
        <h1 tabindex="-1">${title}</h1>
        ${answered()
          ? `<p>You said: ${TIMES[time].summary}, ${PROGRAMS[program].summary}, ${have}. <a class="link" href="#check">Change answers</a></p>`
          : `<a class="prompt" href="#check"><span><strong>Which ones fit you?</strong>Answer 3 quick questions</span>${icon('next')}</a>`}
        ${fits.length ? `
        <p class="hint">Example accounts and dates, listed A to Z</p>
        <ul class="cards">${fits.map(card).join('')}</ul>` : `
        <p>None of these banks can open an account with the ID you chose. A passport is the one they all ask for.</p>
        <a class="button" href="#check">Change my answers</a>`}
        ${misses.length ? `
        <h2>Not a match right now</h2>
        <ul class="misses">${misses.map(({ bank, problem }) => `<li>${mark(bank, 'small')}<span><strong>${bank.code}</strong>${problem}</span></li>`).join('')}</ul>` : ''}
      </div>`,
    };
  },

  /* ---------- What to bring ---------- */
  bring: () => {
    const bank = bankById(state.bank);
    const { ids } = state.answers;
    const status = id => ({
      have: `<span class="tag yes">${icon('tick')}You have this</span>`,
      onArrival: '<span class="tag">You get this when you arrive</span>',
      missing: `<span class="tag no">${icon('alert')}You still need this</span>`,
      unsure: '',
    })[idStatus(id)];
    const meanings = [
      ['have', 'You have this', 'bring the original.'],
      ['onArrival', 'You get this when you arrive', 'you don’t need it yet.'],
      ['missing', 'You still need this', 'get it before your visit.'],
    ].filter(([name]) => bank.ids.some(id => idStatus(id) === name)); // only the ones on this screen
    const toGet = bank.ids.filter(id => ['missing', 'onArrival'].includes(idStatus(id)));
    const reminder = idStatus('passport') === 'unsure' ? 'Not sure what you have?'
      : toGet.length ? `Still needed: ${list(toGet.map(id => lower(IDS[id].label)))}.` : '';
    const item = (doc, tag) => `<li>${icon(doc.icon, 'doc')}<div><strong>${doc.label}</strong><p>${doc.note}</p>${tag}</div></li>`;
    return {
      title: 'What to bring',
      html: `
      ${back('accounts')}
      <div class="pad">
        ${bankLine(bank, example)}
        <h1 tabindex="-1">What to bring</h1>
        <section class="docs yes" aria-labelledby="bring-title">
          <h2 id="bring-title">${icon('tick', 'badge')}Bring these</h2>
          <ul>${bank.ids.map(id => item(IDS[id], status(id))).join('')}</ul>
        </section>
        ${meanings.length ? `<ul class="hint meanings">${meanings.map(([, label, meaning]) => `<li><strong>${label}:</strong> ${meaning}</li>`).join('')}</ul>` : ''}
        <section class="docs no" aria-labelledby="refused-title">
          <h2 id="refused-title">${icon('cross', 'badge')}Won’t be accepted</h2>
          <ul>${REFUSED.map(doc => item(doc, ids.includes(doc.id) ? `<span class="tag no">${icon('cross')}Yours won’t work here</span>` : '')).join('')}</ul>
        </section>
        ${reminder ? `<p class="reminder" id="reminder">${icon('alert', 'badge')}<span><strong>${reminder}</strong> You can sign up now, but have everything ready for your visit.</span></p>` : ''}
        <a class="button" href="#details"${reminder ? ' aria-describedby="reminder"' : ''}>Start sign-up</a>
        <a class="button second" href="#nearby">Find a branch</a>
        <p class="hint">These are example rules. Always check the ID list with the real bank.</p>
      </div>`,
    };
  },

  /* ---------- Sign-up ---------- */
  details: () => signUp('details', 'Your details', `
    <p class="notice">These are sample details and they’re locked. This prototype never asks for real information.</p>
    <div class="field"><label for="name">Full name, as on your passport</label><input id="name" value="${PERSON.name}" readonly autocomplete="off"></div>
    <div class="field"><label for="email">Email</label><input id="email" value="${PERSON.email}" readonly autocomplete="off"></div>
    <div class="field"><label for="address">Where you’re staying in Canada</label><input id="address" value="${PERSON.address}" readonly autocomplete="off" aria-describedby="address-hint"><p class="hint" id="address-hint">A student residence or a friend’s place is fine.</p></div>`,
    'Continue'),

  visit: () => signUp('visit', 'Show your ID',
    question('q-place', 'Where would you like to go?',
      choices('radio', 'place', PLACES, state.place, o => `${icon(o.icon, 'doc')}<span><strong>${o.label}</strong>${o.note}</span>`),
      'Staff will check your ID there.'),
    'Continue'),

  review: () => {
    const bank = bankById(state.bank);
    const line = (term, value, to, what) => `<div><dt>${term}</dt><dd>${value}</dd>${to ? `<dd class="change"><a class="link" href="#${to}" aria-label="Change ${what}">Change</a></dd>` : ''}</div>`;
    return signUp('review', 'Check and send', `
    <dl class="answers">
      ${line('Bank', `${bank.code}, ${bank.full}`, 'accounts', 'bank')}
      ${line('Name', PERSON.name, 'details', 'name')}
      ${line('Email', PERSON.email, 'details', 'email')}
      ${line('Where to go', PLACES[state.place].label, 'visit', 'where to go')}
      ${line('What to bring', list(bank.ids.map((id, i) => i ? lower(IDS[id].label) : IDS[id].label)))}
    </dl>
    <p class="hint centre">Nothing will be sent</p>`,
    'Finish demo');
  },

  done: () => {
    const bank = bankById(state.bank);
    return {
      title: 'You’re ready to go',
      html: `
      <div class="pad">
        ${picture('ready', 'Picture: ready to go')}
        <h1 tabindex="-1">You’re ready to go!</h1>
        <p>Take your ${list(bank.ids.map(id => lower(IDS[id].label)))} to the ${lower(PLACES[state.place].label)}.</p>
        ${!answered() || offerOpen(bank) ? `
        <section class="reward" aria-labelledby="reward-title">
          <h2 id="reward-title">Don’t miss your ${bank.offer.amount} from ${bank.code}</h2>
          ${bullets(conditions(bank))}
        </section>` : ''}
        <button class="button" type="button" data-restart>Start again</button>
        <a class="button second" href="#cards">See credit cards</a>
        <p class="hint centre">This is a prototype. Nothing was sent.</p>
      </div>`,
    };
  },

  /* ---------- Credit cards ---------- */
  cards: () => ({
    title: 'Credit cards',
    html: `
    ${compareSwitch('cards')}
    <div class="pad">
      <h1 tabindex="-1">Credit cards</h1>
      <p>Example cards for students and newcomers. Pick 2 to compare.</p>
      <fieldset class="chips"><legend class="hidden">Show cards for</legend>
        ${choices('radio', 'group', { all: 'All', ...GROUPS }, state.group, o => `<span>${o}</span>`)}
      </fieldset>
      <ul class="cards" id="card-list">${cardList()}</ul>
      <p class="hint">Interest is what you pay when you don’t pay your full bill on time.</p>
    </div>
    <div class="tray" id="tray" role="status">${tray()}</div>`,
  }),

  'card-compare': () => {
    const picks = state.picks.map(id => CARDS.find(c => c.id === id));
    const row = (heading, cell, why = '') => `
      <tbody>
        <tr><th colspan="2" scope="rowgroup">${heading}${why ? `<span>${why}</span>` : ''}</th></tr>
        <tr>${picks.map(c => `<td>${cell(c)}</td>`).join('')}</tr>
      </tbody>`;
    return {
      title: 'Compare 2 cards',
      html: `
      ${back('cards')}
      <div class="pad">
        <h1 tabindex="-1">Compare 2 cards</h1>
        ${picks.length < 2 ? `
        <p>Choose 2 credit cards first, then compare them here.</p>
        <a class="button" href="#cards">Choose cards</a>` : `
        <div class="card"><table>
          <caption>Example cards. Check real details with the bank.</caption>
          <thead><tr>${picks.map(c => `<th scope="col">${plastic(c)}<span class="card-name">${cardName(c)}</span></th>`).join('')}</tr></thead>
          ${row('Made for', c => `${GROUPS[c.group]}s`)}
          ${row('Yearly fee', c => `<strong class="big">${c.fee}</strong>${c.feeNote}`)}
          ${row('Interest', c => `<strong class="big">${c.rate}</strong>`, 'If you don’t pay the full bill on time')}
          ${row('Credit limit', c => c.limit, 'The most you can owe at once')}
          ${row('Credit history', c => c.history, 'Your record of paying money back')}
          ${row('Perk', c => c.perk)}
          ${row('You also need', c => c.need)}
        </table></div>
        <a class="button" href="#book">Book a chat about cards</a>
        ${keepButton('pairs', [...state.picks].sort().join('+'), 'this comparison', 'Save comparison')}
        <a class="button second" href="#cards">Choose other cards</a>`}
      </div>`,
    };
  },

  /* ---------- Nearby ---------- */
  nearby: () => ({
    title: 'Find a branch',
    html: `
    <div class="pad top">
      <h1 tabindex="-1">Find a branch</h1>
      <form id="postal-form" class="search" novalidate>
        <label for="postal">Postal code</label>
        <p class="hint" id="postal-hint">Like A1A 1A1. Not in Canada yet? Use your school’s.</p>
        <p class="error" id="postal-error" role="alert"></p>
        <div class="search-row"><input id="postal" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="postal-hint postal-error"><button class="button" type="submit">Search</button></div>
        <button class="link" type="button" data-example-postal>Use an example postal code</button>
      </form>
      <div id="branches">${branches()}</div>
    </div>`,
  }),

  /* ---------- Chat ---------- */
  chat: () => ({
    title: 'Chat',
    html: `
    <div class="pad top">
      <h1 tabindex="-1">How can we help?</h1>
      ${picture('hello', 'Picture: chat')}
      <a class="choice" href="#helper"><span class="bubble">${icon('chat')}</span><span><strong>Ask the AI helper</strong>A demo with prepared answers about ID, accounts and credit</span>${icon('next')}</a>
      <a class="choice" href="#book"><span class="bubble">${icon('calendar')}</span><span><strong>Book a chat about banking</strong>Pick a bank, a topic and a time</span>${icon('next')}</a>
      <p class="notice">Please don’t share personal details here. No bank should ask for your PIN or password in a chat.</p>
    </div>`,
  }),

  helper: () => ({
    title: 'AI helper demo',
    html: `
    ${back('chat')}
    <div class="pad">
      <div class="helper-top">${picture('face', '')}<div><h1 tabindex="-1">AI helper</h1><span class="example">Demo</span></div></div>
      <p class="notice"><strong>This is a demo, not a live AI.</strong> It has a few prepared answers and can’t see your accounts. Please don’t type personal details.</p>
      <div class="thread" id="thread">${thread()}</div>
      <div id="suggestions">${suggestions()}</div>
      <form id="ask-form" class="search" novalidate>
        <label for="ask">Or type a question</label>
        <p class="error" id="ask-error" role="alert"></p>
        <div class="search-row"><input id="ask" maxlength="140" autocomplete="off" aria-describedby="ask-error"><button class="button" type="submit" aria-label="Send question">${icon('send')}</button></div>
      </form>
    </div>`,
  }),

  book: () => {
    const { bank, topic, day, hour } = state.booking;
    const byKey = items => Object.fromEntries(items.map(i => [i, i]));
    return {
      title: 'Book a chat',
      html: `
      ${back('chat')}
      <form class="pad" id="book-form" novalidate>
        <div class="intro"><h1 tabindex="-1">Book a chat</h1><p class="notice"><strong>This is a demo booking.</strong> It sends nothing and asks for no personal details.</p></div>
        ${question('q-bank', 'Which bank?', `<div class="pairs">${choices('radio', 'bank', Object.fromEntries(BANKS.map(b => [b.id, b])), bank, b => `${mark(b, 'small')}<span>${b.code}</span>`)}</div>`)}
        ${question('q-topic', 'What would you like to talk about?', choices('radio', 'topic', TOPICS, topic, o => `<span>${o}</span>`))}
        ${question('q-day', 'Which day?', `<div class="pairs">${choices('radio', 'day', byKey(nextDays()), day, o => `<span>${o}</span>`)}</div>`)}
        ${question('q-hour', 'What time?', `<div class="pairs three">${choices('radio', 'hour', byKey(HOURS), hour, o => `<span>${o}</span>`)}</div>`)}
        <button class="button" type="submit">Book demo chat</button>
      </form>`,
    };
  },

  booked: () => {
    const { bank, topic, day, hour } = state.bookings.find(b => b.id === state.latest)
      || { bank: BANKS[0].id, topic: 'account', day: nextDays()[0], hour: HOURS[0] }; // opened straight from a link
    const b = bankById(bank);
    return {
      title: 'Demo chat booked',
      html: `
      ${back('book')}
      <div class="pad">
        ${picture('ready', 'Picture: booked')}
        <h1 tabindex="-1">Your demo chat is booked</h1>
        <div class="card">
          ${bankTop(b)}
          <p class="when">${icon('calendar')}<strong>${day} at ${hour}</strong></p>
          <p class="when">${icon('chat')}${TOPICS[topic]}</p>
        </div>
        <p class="notice"><strong>Nothing was sent.</strong> No one will call you, because this is only a prototype.</p>
        <a class="button" href="#appointments">See my appointments</a>
        <h2>Book for real</h2>
        ${bankPages([b])}
      </div>`,
    };
  },

  'bank-page': () => {
    const b = bankById(state.page || BANKS[0].id);
    return {
      title: `${b.code} booking page`,
      html: `
      ${back('book')}
      <div class="pad">
        ${bankLine(b, example)}
        <h1 tabindex="-1">${b.code}’s own page would open here</h1>
        <p>${b.code} is a made-up bank, so there’s no real page to visit. In the finished service, this link opens the bank’s official booking page.</p>
        <p class="notice"><strong>Stay safe.</strong> Check the web address before you share anything, and never give your PIN or password.</p>
        <a class="button" href="#book">Back to booking</a>
      </div>`,
    };
  },
};

Object.assign(SCREENS, PROFILE_SCREENS);

/* ---------- Parts that change without reloading the screen ---------- */

const plastic = card => {
  const bank = bankById(card.bank);
  return `<span class="plastic" style="--shade:${bank.shade}" aria-hidden="true"><span>${mark(bank, 'small')}${bank.code}</span><i></i><b>Example</b></span>`;
};

function cardList() {
  return CARDS.filter(c => state.group === 'all' || c.group === state.group).map(c => {
    const picked = state.picks.includes(c.id);
    return `
    <li class="card credit" id="card-${c.id}">
      <div class="credit-top">${plastic(c)}<div><h2 tabindex="-1">${cardName(c)}</h2><span class="tag">${GROUPS[c.group]}</span></div></div>
      <dl>
        <div><dt>Yearly fee</dt><dd><strong class="big">${c.fee}</strong>${c.feeNote}</dd></div>
        <div><dt>Interest</dt><dd><strong class="big">${c.rate}</strong>a year</dd></div>
      </dl>
      <ul class="facts"><li>${icon('tick', 'yes')}<span>${c.perk}</span></li><li>${icon('clock')}<span>Credit history: ${lower(c.history)}</span></li></ul>
      <div class="actions"><button class="button second pick" type="button" data-pick="${c.id}" aria-pressed="${picked}">${picked ? `${icon('tick')}Chosen` : 'Compare'}<span class="hidden"> ${cardName(c)}</span></button>${keepButton('cards', c.id, cardName(c))}</div>
    </li>`;
  }).join('');
}

function tray(full) {
  if (full) return '<p><strong>You can compare 2 at a time.</strong> Take one out first.</p>';
  if (!state.picks.length) return '';
  return state.picks.length === 1 ? '<p><strong>1 card chosen.</strong> Pick 1 more to compare.</p>' : '<a class="button" href="#card-compare">Compare 2 cards</a>';
}

function branches() {
  const chosen = BRANCHES.find(b => b.id === state.branch) || BRANCHES[0];
  const bank = bankById(chosen.bank);
  const pin = b => `<button class="pin" type="button" data-branch="${b.id}" aria-pressed="${b === chosen}" aria-label="${bankById(b.bank).code} ${b.name}" style="left:${b.x}%;top:${b.y}%">${mark(bankById(b.bank), 'small')}<span>${bankById(b.bank).code}</span></button>`;
  return `
    <div class="map">${picture('map', 'Illustrated map')}${state.searched ? BRANCHES.map(pin).join('') : ''}<span class="example">Example map</span></div>
    ${state.searched ? `
    <p class="forgot" id="found" tabindex="-1"><strong>${BRANCHES.length} example branches.</strong> They’re the same for every postal code. Yours was cleared and isn’t saved.</p>
    <section class="card" aria-live="polite" aria-label="Chosen branch">
      ${bankTop(bank)}
      <h3>${chosen.name}</h3>
      <ul class="facts"><li>${icon('pin')}<span>${chosen.where}</span></li><li>${icon('walk')}<span>${chosen.away}</span></li><li>${icon('clock')}<span>${chosen.hours}</span></li></ul>
      <button class="button" type="button" data-choose="${bank.id}">See what to bring</button>
      <a class="button second" href="#book" data-book="${bank.id}">Book a chat</a>
    </section>
    <h2>All example branches</h2>
    <ul class="links">${BRANCHES.map(b => `<li><button type="button" data-branch="${b.id}" aria-pressed="${b === chosen}">${mark(bankById(b.bank), 'small')}<span><strong>${bankById(b.bank).code} ${b.name}</strong>${b.away}</span></button></li>`).join('')}</ul>` : `
    <p class="hint">Search to see example branches on the map.</p>`}`;
}

const bubble = m => m.from === 'you'
  ? `<p class="said you"><span class="hidden">You asked: </span>${plain(m.text)}</p>`
  : `<div class="said${m.unsure ? ' unsure' : ''}" tabindex="-1">${m.closest ? `<p class="hint">Closest answer: ${m.closest}</p>` : ''}<p>${m.text}</p>${(m.links || []).map(([to, label]) => `<a class="link" href="${to}">${label}</a>`).join('')}</div>`;
const thread = () => bubble({ text: 'Hi! I can help with ID, accounts and credit. What would you like to know?' }) + state.thread.map(bubble).join('');

function suggestions() {
  const topics = [...new Set(ANSWERS.map(a => a.topic))];
  return `
    <fieldset class="chips"><legend>Suggested questions</legend>
      ${choices('radio', 'subject', Object.fromEntries(topics.map(t => [t, t])), state.subject, o => `<span>${o}</span>`)}
    </fieldset>
    <ul class="asks">${ANSWERS.map((a, i) => a.topic === state.subject ? `<li><button type="button" data-ask="${i}">${a.ask}</button></li>` : '').join('')}</ul>`;
}

/* The frame shared by the three sign-up steps */
const STEPS = { details: 'Details', visit: 'Visit', review: 'Review' };
const stepNumber = step => Object.keys(STEPS).indexOf(step) + 1;

function signUp(step, title, body, next) {
  const order = Object.keys(STEPS);
  const now = order.indexOf(step);
  return {
    title: `${title}, step ${now + 1} of 3`,
    html: `
    ${back(now ? order[now - 1] : 'bring')}
    <form class="pad" id="sign-up-form" data-step="${step}" novalidate>
      <ol class="steps" aria-label="Sign-up progress">
        ${order.map((s, i) => `<li class="${i < now ? 'past' : i === now ? 'now' : ''}"${i === now ? ' aria-current="step"' : ''}>${STEPS[s]}${i < now ? '<span class="hidden"> (finished)</span>' : ''}</li>`).join('')}
      </ol>
      ${bankLine(bankById(state.bank), `<span class="step">Step ${now + 1} of 3</span>`)}
      <h1 tabindex="-1">${title}</h1>
      ${body}
      <button class="button" type="submit">${next}</button>
      <button class="button second" type="button" data-save>Save for later</button>
    </form>`,
  };
}

const savedDialog = () => `
  <h2 id="saved-title">Saved for later</h2>
  <p>You’re on step ${stepNumber(state.saved.step)} of 3 with ${bankById(state.saved.bank).code}. You’ll find it in your profile and on Home.</p>
  <p class="notice">In this prototype, your place is forgotten when you close or refresh the page.</p>
  <button class="button" type="button" data-go-home>Go to home</button>
  <button class="button second" type="button" data-keep-going>Keep going</button>`;

/* ---------- Bottom navigation ---------- */
const TABS = [
  { to: 'home',     label: 'Home',    icon: 'home',    screens: ['home', 'check', 'done'] },
  { to: 'accounts', label: 'Compare', icon: 'compare', screens: ['accounts', 'bring', 'cards', 'card-compare'] },
  { to: 'nearby',   label: 'Nearby',  icon: 'pin',     screens: ['nearby'] },
  { to: 'chat',     label: 'Chat',    icon: 'chat',    screens: ['chat', 'helper', 'book', 'booked', 'bank-page'] },
  { to: 'profile',  label: 'Profile', icon: 'person',  screens: Object.keys(PROFILE_SCREENS) },
];
const tabs = name => TABS.map(t => `<a href="#${t.to}"${t.screens.includes(name) ? ` aria-current="${t.to === name ? 'page' : 'true'}"` : ''}>${icon(t.icon)}${t.label}</a>`).join('');
