/* Example data. Every bank, fee, card, offer, branch and ID rule here is made up for the prototype.
   Edit this file to change what the screens say. Bank names and codes appear nowhere else. */

const TIMES = {
  notYet:  { label: 'Not there yet',   summary: 'not in Canada yet',        months: 0 },
  under6:  { label: 'Under 6 months',  summary: 'under 6 months in Canada', months: 1 },
  under12: { label: '6 to 12 months',  summary: '6 to 12 months in Canada', months: 7 },
  over12:  { label: 'Over a year',     summary: 'over a year in Canada',    months: 13 },
};

const PROGRAMS = {
  university: { label: 'University or college',    summary: 'university or college', icon: 'school' },
  language:   { label: 'Language course',          summary: 'language course',       icon: 'speech' },
  exchange:   { label: 'Exchange or short course', summary: 'exchange or short course', icon: 'plane' },
};

/* getLater: a student without this still matches, and is reminded to get it */
const IDS = {
  passport:    { label: 'Passport',                icon: 'passport', note: 'It must not be expired.' },
  permit:      { label: 'Study permit',            icon: 'permit',   note: 'The paper you get when you arrive in Canada.' },
  letter:      { label: 'Letter from your school', icon: 'letter',   note: 'It shows your name and program. An acceptance letter is fine.', getLater: true },
  studentCard: { label: 'Student card',            icon: 'card' },
};

const REFUSED = [
  { id: 'studentCard', label: 'Student card',     icon: 'card',    note: 'It shows your school, but it isn’t government ID.' },
  { id: 'copies',      label: 'Photos or copies', icon: 'copies',  note: 'Staff need to see the original papers.' },
  { id: 'expired',     label: 'Expired passport', icon: 'expired', note: 'Renew it before you go.' },
];

/* code:   the short name used on most screens
   mark:   the bank's symbol, drawn in pictures.js
   ids:    everything the bank asks for. The comparison and "What to bring" both read this one list
   months: how long after arriving a student can still get the offer (null means any time)
   ends:   when the offer ends, in months from today. It lands on the last day of that month and
           moves forward by itself, so the example dates never look out of date */
const BANKS = [
  {
    id: 'lks', code: 'LKS', full: 'Lakeside Bank', mark: 'waves', shade: '#0B70A8',
    fee: '$4', feeNote: 'or $0 if you keep $1,000',
    perks: ['Free savings account', 'Phone help in 8 languages'],
    offer: { amount: '$100', months: null, ends: 4, task: 'Set up a monthly deposit' },
    programs: ['university', 'language'], programNote: 'It doesn’t take exchange or short-course students.',
    ids: ['passport', 'permit'],
  },
  {
    id: 'mpl', code: 'MPL', full: 'Maple Trust', mark: 'mapleKey', shade: '#17327A',
    fee: '$0', feeNote: 'while you study',
    perks: ['Unlimited payments', 'Free transfers in Canada'],
    offer: { amount: '$50', months: 12, ends: 3, task: 'Make 3 card payments in 60 days' },
    programs: ['university', 'language'], programNote: 'It doesn’t take exchange or short-course students.',
    ids: ['passport', 'permit', 'letter'],
  },
  {
    id: 'nlb', code: 'NLB', full: 'Northern Lights Bank', mark: 'aurora', shade: '#1A6CDB',
    fee: '$0', feeNote: 'for 1 year, then\u00a0$6',
    perks: ['2 free transfers abroad a month', 'Bill reminders in the app'],
    offer: { amount: '$150', months: 6, ends: 2, task: 'Pay 2 bills online in 90 days' },
    programs: ['university', 'exchange'], programNote: 'It doesn’t take language students.',
    ids: ['passport', 'permit', 'letter'],
  },
  {
    id: 'pne', code: 'PNE', full: 'Pine Credit Union', mark: 'pine', shade: '#4A689F',
    fee: '$3', feeNote: 'every month',
    perks: ['Cash machines on campus', 'Cash back on transit'],
    offer: { amount: '$20', months: null, ends: 6, task: 'Keep $100 in it for 30 days' },
    programs: ['university', 'language', 'exchange'], programNote: '',
    ids: ['passport', 'letter'],
  },
];

const CARDS = [
  { id: 'lks-study',   bank: 'lks', name: 'Study Card',       group: 'student',  fee: '$0',  feeNote: 'every year',            rate: '19.99%', limit: 'Up to $1,000',         perk: 'No extra fee when you pay abroad', history: 'None needed',       need: 'Proof that you’re enrolled' },
  { id: 'mpl-campus',  bank: 'mpl', name: 'Campus Card',      group: 'student',  fee: '$0',  feeNote: 'every year',            rate: '20.99%', limit: '$500 to $1,000',       perk: '1% back on groceries',             history: 'None needed',       need: 'An MPL student account' },
  { id: 'pne-coop',    bank: 'pne', name: 'Co-op Card',       group: 'student',  fee: '$12', feeNote: 'every year',            rate: '14.99%', limit: 'Up to $750',           perk: 'Lower interest rate',              history: 'None needed',       need: 'A PNE account' },
  { id: 'mpl-fresh',   bank: 'mpl', name: 'Fresh Start Card', group: 'newcomer', fee: '$0',  feeNote: 'every year',            rate: '20.99%', limit: 'Up to $1,500',         perk: '1% back on everything',            history: '3 months or more',  need: 'A job or study permit' },
  { id: 'nlb-arrival', bank: 'nlb', name: 'Arrival Card',     group: 'newcomer', fee: '$0',  feeNote: 'for 1 year, then\u00a0$30', rate: '20.99%', limit: 'Up to $2,000',     perk: '2% back on transit',               history: 'None needed',       need: 'Under 1 year in Canada' },
  { id: 'pne-secured', bank: 'pne', name: 'Safe Start Card',  group: 'newcomer', fee: '$0',  feeNote: 'every year',            rate: '17.99%', limit: 'Same as your deposit', perk: 'Easier to get',                    history: 'None needed',       need: 'A $300 deposit you get back later' },
];
const GROUPS = { student: 'Student', newcomer: 'Newcomer' };

/* x and y place the pin on the map, in percent */
const BRANCHES = [
  { id: 'campus',  bank: 'mpl', name: 'Campus branch',   where: 'Student centre',  away: '5 minute walk',     hours: 'Mon to Fri, 10 to 5', x: 31, y: 24 },
  { id: 'library', bank: 'pne', name: 'Library branch',  where: 'Beside the library', away: '8 minute walk',  hours: 'Mon to Fri, 9 to 4',  x: 60, y: 45 },
  { id: 'main',    bank: 'nlb', name: 'Main Street',     where: 'Main and Third',  away: '12 minute walk',    hours: 'Mon to Sat, 9 to 5',  x: 22, y: 64 },
  { id: 'shore',   bank: 'lks', name: 'Harbour branch',  where: 'By the ferry',    away: '10 minutes by bus', hours: 'Tue to Sat, 10 to 6', x: 62, y: 72 },
  { id: 'airport', bank: 'nlb', name: 'Airport desk',    where: 'Arrivals hall',   away: '35 minutes by train', hours: 'Every day, 6 am to 11 pm', x: 80, y: 20 },
];

/* Where a student can show ID at the end of sign-up */
const PLACES = {
  airport:  { label: 'Airport desk',    note: 'Arrivals hall, open until 11 pm', icon: 'plane' },
  campus:   { label: 'Campus branch',   note: 'Student centre, Monday to Friday', icon: 'school' },
  downtown: { label: 'Downtown branch', note: 'Main Street, open Saturdays', icon: 'bank' },
};

const TOPICS = { account: 'Opening an account', id: 'My ID', credit: 'Credit cards', other: 'Something else' };
const HOURS = ['10:00 am', '1:30 pm', '4:00 pm'];

/* What "Continue as Sam" fills in, so the profile isn't empty. Accounts are bank ids, cards are card ids,
   and a pair is two card ids joined with "+". inDays counts weekdays from today, and daysAgo is in the past */
const SAM = {
  answers: { time: 'under6', program: 'university', ids: ['passport', 'permit'] },
  saves: { accounts: ['mpl', 'pne'], cards: ['mpl-campus'], pairs: ['mpl-campus+nlb-arrival'] },
  signUp: { step: 'visit', bank: 'mpl' },
  bookings: [
    { bank: 'mpl', topic: 'id', inDays: 2, hour: '1:30 pm' },
    { bank: 'pne', topic: 'account', daysAgo: 14, hour: '10:00 am' },
  ],
};

/* The sign-up form is filled with this person and locked, so nobody types real details. */
const PERSON = { name: 'Sam Sample', email: 'sam@example.com', address: 'Room 101, Example Residence' };
