/* One function per screen. Each returns HTML and reads the shared `state` in app.js. */

const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  cross: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  alert: '<path d="M12 4v10M12 18.5v.5"/>',
  passport: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><circle cx="12" cy="10" r="3.6"/><path d="M8.4 10h7.2M12 6.4c-2 2.2-2 5 0 7.2 2-2.2 2-5 0-7.2M9 17.5h6"/>',
  permit: '<path d="M5 2.5h10l4 4v15H5z"/><path d="M15 2.5v4h4M8 11h8M8 14.5h4"/><circle cx="15" cy="17" r="1.6"/>',
  letter: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M3 6.5l9 7 9-7"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="7.8" cy="10.6" r="1.9"/><path d="M5 16c.4-2 5.2-2 5.6 0M14 10h5M14 14h5"/>',
  copies: '<rect x="3" y="7" width="12" height="14" rx="1.5"/><path d="M8 7V3h13v14h-6"/>',
  expired: '<path d="M19 11V4.5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h4"/><circle cx="17.5" cy="17.5" r="4.5"/><path d="M17.5 15v2.7l1.7 1"/><circle cx="12" cy="8.5" r="2.5"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

/* Three trees, one per made-up bank */
const TREES = {
  aldermoor: '<circle cx="16" cy="12.5" r="7.5"/><rect x="14.6" y="17" width="2.8" height="9" rx="1"/>',
  birchwick: '<ellipse cx="16" cy="12.5" rx="4.8" ry="8.5"/><rect x="14.6" y="19" width="2.8" height="7" rx="1"/>',
  cedarloft: '<path d="M16 4l5.5 8h-2.7l4.7 8.5h-15l4.7-8.5h-2.7z"/><rect x="14.6" y="19" width="2.8" height="7" rx="1"/>',
};
const logo = bank => `<svg class="logo ${bank.id}" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7"/><g>${TREES[bank.id]}</g></svg>`;

const list = words => words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
const lower = text => text[0].toLowerCase() + text.slice(1);
const back = (to, label = 'Back') => `<a class="back" href="#${to}">${icon('back')}${label}</a>`;
const conditions = bank => [
  `Open the account by ${offerEnds(bank)}`,
  ...(bank.offer.months ? [`Open it within ${bank.offer.months} months of arriving`] : []),
  bank.offer.task,
];
const wide = matchMedia('(min-width: 900px)'); // room for the cards side by side

const ART = `
<svg class="art" viewBox="28 8 322 230" role="img" aria-label="A passport and a study permit are accepted. A student card is not.">
  <g transform="rotate(5 210 110)">
    <rect class="shade" x="153" y="26" width="128" height="172" rx="4"/>
    <path class="sheet" d="M146 18h104l24 24v148H146z"/>
    <path class="fold" d="M250 18v24h24z"/>
    <path class="rule" d="M164 46h62M164 64h84M164 78h84M164 92h52"/>
    <circle class="seal" cx="244" cy="118" r="13"/>
  </g>
  <g transform="rotate(-8 110 130)">
    <rect class="shade" x="51" y="42" width="128" height="178" rx="9"/>
    <rect class="cover" x="43" y="33" width="128" height="178" rx="9"/>
    <path class="spine" d="M53 33v178"/>
    <g class="gilt"><circle cx="110" cy="104" r="29"/><path d="M81 104h58M110 75c-17 18-17 40 0 58M110 75c17 18 17 40 0 58M86 89h48M86 119h48M88 164h44M96 176h28"/></g>
  </g>
  <g transform="rotate(4 258 180)">
    <rect class="shade" x="197" y="143" width="134" height="86" rx="9"/>
    <rect class="sheet" x="190" y="135" width="134" height="86" rx="9"/>
    <path class="band" d="M190 156v-12a9 9 0 0 1 9-9h116a9 9 0 0 1 9 9v12z"/>
    <rect class="photo" x="202" y="167" width="34" height="42" rx="3"/>
    <circle class="face" cx="219" cy="182" r="7"/><path class="face" d="M206 209c0-20 26-20 26 0z"/>
    <path class="rule" d="M248 176h60M248 190h42"/>
  </g>
  <g class="yes" transform="translate(52 48)"><circle r="21"/><path d="M-9 1l6 6 12-13"/></g>
  <g class="yes" transform="translate(286 34)"><circle r="21"/><path d="M-9 1l6 6 12-13"/></g>
  <g class="no" transform="translate(324 140)"><circle r="21"/><path d="M-7-7l14 14M7-7l-14 14"/></g>
</svg>`;

const SCREENS = {

  start: () => ({
    title: 'Student accounts',
    html: `
    <div class="start">
      <div class="sign">
        <h1 tabindex="-1">Student accounts</h1>
        <p>New to Canada? See which banks fit you, what ID they take and which offers you can still get.</p>
        <div class="picture">${ART}</div>
      </div>
      <div class="pad">
        ${state.saved ? `<a class="resume" href="#${state.saved.step}">${logo(bankById(state.saved.bank))}<span><strong>Continue your sign-up</strong>${bankById(state.saved.bank).full}, step ${stepNumber(state.saved.step)} of 3</span></a>` : ''}
        <a class="button" href="#check">Check what I need</a>
        <p class="small centre">3 questions. You can do this before you fly.</p>
      </div>
    </div>`,
  }),

  check: () => {
    const option = (type, name, value, label, checked, iconName) => `
      <label class="option">
        <input type="${type}" name="${name}" value="${value}" id="${name}-${value}"${checked ? ' checked' : ''}>
        ${iconName ? icon(iconName, 'doc') : ''}<span>${label}</span>
      </label>`;
    const { time, program, ids } = state.answers;
    return {
      title: 'Quick check',
      html: `
      ${back('start')}
      <form class="pad" id="check-form" novalidate>
        <h1 tabindex="-1">Quick check</h1>
        <p>Your answers stay on this page.</p>
        <fieldset id="q-time">
          <legend>How long have you been in Canada?</legend>
          <p class="error" role="alert"></p>
          <div class="pairs">${Object.entries(TIMES).map(([k, v]) => option('radio', 'time', k, v.label, time === k)).join('')}</div>
        </fieldset>
        <fieldset id="q-program">
          <legend>What are you studying?</legend>
          <p class="error" role="alert"></p>
          ${Object.entries(PROGRAMS).map(([k, v]) => option('radio', 'program', k, v.label, program === k)).join('')}
        </fieldset>
        <fieldset id="q-ids">
          <legend>Which of these do you have?</legend>
          <p class="hint">Choose all that you have.</p>
          <p class="error" role="alert"></p>
          ${Object.entries(IDS).map(([k, v]) => option('checkbox', 'ids', k, v.label, ids.includes(k), v.icon)).join('')}
          ${option('checkbox', 'ids', 'unsure', 'I’m not sure yet', ids.includes('unsure'))}
          <div class="heads-up" role="status">${cardWarning()}</div>
        </fieldset>
        <button class="button" type="submit">See matching accounts</button>
      </form>`,
    };
  },

  accounts: () => {
    const { time, program, ids } = state.answers;
    const results = BANKS.map(bank => ({ bank, problem: findProblem(bank) }));
    const fits = results.filter(r => !r.problem).map(r => r.bank);
    const misses = results.filter(r => r.problem);
    const have = ids.includes('unsure') ? 'not sure about ID' : list(ids.map(id => lower(IDS[id].label)));
    const bullets = items => `<ul class="dots">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
    const idLine = id => ({
      have: `<li>${icon('tick', 'yes')}${IDS[id].label}<span class="hidden"> (you have this)</span></li>`,
      onArrival: `<li>${icon('alert')}<span class="split">${IDS[id].label} <span class="tag">On arrival</span></span></li>`,
      missing: `<li>${icon('alert')}<span class="split">${IDS[id].label} <span class="tag need">Missing</span></span></li>`,
      unsure: `<li>${icon(IDS[id].icon, 'doc')}${IDS[id].label}</li>`,
    })[idStatus(id)];
    const card = b => `
      <li class="card">
        <h2>${logo(b)}${b.full}</h2>
        <dl>
          <div><dt>Monthly fee</dt><dd><strong class="big">${b.fee}</strong>${b.feeNote}</dd></div>
          <div><dt>Welcome offer</dt><dd><strong class="big${offerOpen(b) ? '' : ' missed'}">${b.offer.amount}</strong>Ends ${offerEnds(b)}
            ${offerOpen(b) ? `<span class="tag yes">${icon('tick')}Still open</span>` : `<span class="tag no">${icon('cross')}Too late for you</span>`}</dd></div>
          <div class="ids"><dt>ID you need</dt><dd><ul>${b.ids.map(idLine).join('')}</ul></dd></div>
        </dl>
        <details${wide.matches ? ' open' : ''}>
          <summary>Perks and offer conditions<span class="hidden"> for ${b.full}</span></summary>
          <h3>Perks</h3>${bullets(b.perks)}
          <h3>To get the ${b.offer.amount}</h3>${bullets(conditions(b))}
        </details>
        <button class="button" type="button" data-choose="${b.id}">Choose ${b.name}</button>
      </li>`;
    const title = fits.length ? `${fits.length} ${fits.length === 1 ? 'account fits' : 'accounts fit'} you` : 'You need a passport first';
    return {
      title,
      html: `
      ${back('check')}
      <div class="pad">
        <h1 tabindex="-1">${title}</h1>
        <p>You said: ${TIMES[time].summary}, ${PROGRAMS[program].summary}, ${have}. <a class="link" href="#check">Change answers</a></p>
        ${fits.length ? `
        <p class="hint">Example accounts and dates, listed A to Z</p>
        <ul class="cards">${fits.map(card).join('')}</ul>` : `
        <p>None of these banks can open an account with the ID you chose. A passport is the one they all ask for.</p>
        <a class="button" href="#check">Change my answers</a>`}
        ${misses.length ? `
        <h2>Not a match right now</h2>
        <ul class="misses">${misses.map(({ bank, problem }) => `<li>${logo(bank)}<span><strong>${bank.full}</strong>${problem}</span></li>`).join('')}</ul>` : ''}
      </div>`,
    };
  },

  bring: () => {
    const bank = bankById(state.bank);
    const { ids } = state.answers;
    const status = id => ({
      have: `<span class="tag yes">${icon('tick')}You have this</span>`,
      onArrival: '<span class="tag">You get this when you arrive</span>',
      missing: `<span class="tag need">${icon('alert')}You still need this</span>`,
      unsure: '',
    })[idStatus(id)];
    const toGet = bank.ids.filter(id => ['missing', 'onArrival'].includes(idStatus(id)));
    const reminder = ids.includes('unsure') ? 'Not sure what you have?'
      : toGet.length ? `Still needed: ${list(toGet.map(id => lower(IDS[id].label)))}.` : '';
    const item = (doc, tag) => `<li>${icon(doc.icon, 'doc')}<div><strong>${doc.label}</strong><p>${doc.note}</p>${tag}</div></li>`;
    return {
      title: 'What to bring',
      html: `
      ${back('accounts')}
      <div class="pad">
        <p class="bank">${logo(bank)}${bank.full}</p>
        <h1 tabindex="-1">What to bring</h1>
        <section class="docs yes" aria-labelledby="bring-title">
          <h2 id="bring-title">${icon('tick', 'badge')}Bring these</h2>
          <ul>${bank.ids.map(id => item(IDS[id], status(id))).join('')}</ul>
        </section>
        <section class="docs no" aria-labelledby="refused-title">
          <h2 id="refused-title">${icon('cross', 'badge')}Won’t be accepted</h2>
          <ul>${REFUSED.map(doc => item(doc, ids.includes(doc.id) ? `<span class="tag no">${icon('cross')}You have this, but it won’t work</span>` : '')).join('')}</ul>
        </section>
        ${reminder ? `<p class="reminder" id="reminder">${icon('alert', 'badge')}<span><strong>${reminder}</strong> You can sign up now, but have everything ready for your visit.</span></p>` : ''}
        <a class="button" href="#details"${reminder ? ' aria-describedby="reminder"' : ''}>Start sign-up</a>
        <p class="small">These are example rules. Always check the ID list with the real bank.</p>
      </div>`,
    };
  },

  details: () => signUp('details', 'Your details', `
    <p class="notice">These are sample details and they’re locked. This prototype never asks for real information.</p>
    <div class="field"><label for="name">Full name, as on your passport</label><input id="name" value="${PERSON.name}" readonly autocomplete="off"></div>
    <div class="field"><label for="email">Email</label><input id="email" value="${PERSON.email}" readonly autocomplete="off"></div>
    <div class="field"><label for="address">Where you’re staying in Canada</label><input id="address" value="${PERSON.address}" readonly autocomplete="off" aria-describedby="address-hint"><p class="hint" id="address-hint">A student residence or a friend’s place is fine.</p></div>`,
    'Continue'),

  visit: () => signUp('visit', 'Show your ID', `
    <fieldset id="q-place">
      <legend class="plain">Where would you like to go? Staff will check your ID there.</legend>
      <p class="error" role="alert"></p>
      ${Object.entries(PLACES).map(([k, v]) => `
      <label class="option tall">
        <input type="radio" name="place" value="${k}" id="place-${k}"${state.place === k ? ' checked' : ''}>
        <span><strong>${v.label}</strong>${v.note}</span>
      </label>`).join('')}
    </fieldset>`,
    'Continue'),

  review: () => {
    const bank = bankById(state.bank);
    const line = (term, value, to, what) => `<div><dt>${term}</dt><dd>${value}</dd>${to ? `<dd class="change"><a class="link" href="#${to}" aria-label="Change ${what}">Change</a></dd>` : ''}</div>`;
    return signUp('review', 'Check and send', `
    <dl class="answers">
      ${line('Bank', bank.full, 'accounts', 'bank')}
      ${line('Name', PERSON.name, 'details', 'name')}
      ${line('Email', PERSON.email, 'details', 'email')}
      ${line('Where to go', PLACES[state.place].label, 'visit', 'where to go')}
      ${line('What to bring', list(bank.ids.map((id, i) => i ? lower(IDS[id].label) : IDS[id].label)))}
    </dl>`,
    'Send sign-up');
  },

  done: () => {
    const bank = bankById(state.bank);
    return {
      title: 'You’re ready to go',
      html: `
      <div class="pad done">
        ${icon('tick', 'badge')}
        <h1 tabindex="-1">You’re ready to go</h1>
        <p>Take your ${list(bank.ids.map(id => lower(IDS[id].label)))} to the ${lower(PLACES[state.place].label)}.</p>
        ${offerOpen(bank) ? `
        <section class="offer" aria-labelledby="offer-title">
          <h2 id="offer-title">Don’t miss your ${bank.offer.amount}</h2>
          <ul class="dots">${conditions(bank).map(c => `<li>${c}</li>`).join('')}</ul>
        </section>` : ''}
        <button class="button" type="button" data-restart>Start again</button>
        <p class="small centre">This is the end of the prototype. Nothing was sent.</p>
      </div>`,
    };
  },
};

/* The frame shared by the three sign-up steps */
const STEPS = { details: 'Details', visit: 'Visit', review: 'Review' };
const stepNumber = step => Object.keys(STEPS).indexOf(step) + 1;

function signUp(step, title, body, next) {
  const order = Object.keys(STEPS);
  const now = order.indexOf(step);
  const bank = bankById(state.bank);
  return {
    title: `${title}, step ${now + 1} of 3`,
    html: `
    ${back(now ? order[now - 1] : 'bring')}
    <form class="pad" id="sign-up-form" data-step="${step}" novalidate>
      <ol class="steps" aria-label="Sign-up progress">
        ${order.map((s, i) => `<li class="${i < now ? 'past' : i === now ? 'now' : ''}"${i === now ? ' aria-current="step"' : ''}>${STEPS[s]}${i < now ? '<span class="hidden"> (finished)</span>' : ''}</li>`).join('')}
      </ol>
      <p class="bank">${logo(bank)}${bank.full}<span class="step">Step ${now + 1} of 3</span></p>
      <h1 tabindex="-1">${title}</h1>
      ${body}
      <button class="button" type="submit">${next}</button>
      <button class="button second" type="button" data-save>Save for later</button>
    </form>`,
  };
}

const savedDialog = () => `
  <h2 id="saved-title">Saved for later</h2>
  <p>You’re on step ${stepNumber(state.saved.step)} of 3 with ${bankById(state.saved.bank).full}. The finished service would email you a link to carry on.</p>
  <p class="notice">In this prototype, your place is forgotten when you close or refresh the page.</p>
  <button class="button" type="button" data-go-start>Go to start</button>
  <button class="button second" type="button" data-keep-going>Keep going</button>`;
