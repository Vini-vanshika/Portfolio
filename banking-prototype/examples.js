/* Example data. Every bank, fee, perk, offer and ID rule here is made up for the prototype.
   Edit this file to change what the screens say. */

const TIMES = {
  notYet:  { label: 'Not there yet',   summary: 'not in Canada yet',             months: 0 },
  under6:  { label: 'Under 6 months',  summary: 'under 6 months in Canada',      months: 1 },
  under12: { label: '6 to 12 months',  summary: '6 to 12 months in Canada',      months: 7 },
  over12:  { label: 'Over a year',     summary: 'over a year in Canada',         months: 13 },
};

const PROGRAMS = {
  university: { label: 'University or college',    summary: 'university or college' },
  language:   { label: 'Language course',          summary: 'language course' },
  exchange:   { label: 'Exchange or short course', summary: 'exchange or short course' },
};

/* getLater: a student without this still matches, and is reminded to get it */
const IDS = {
  passport:    { label: 'Passport',                icon: 'passport', note: 'It must not be expired.' },
  permit:      { label: 'Study permit',            icon: 'permit',   note: 'The paper you get when you arrive in Canada.' },
  letter:      { label: 'Letter from your school', icon: 'letter',   note: 'It shows your name and program. An acceptance letter is fine.', getLater: true },
  studentCard: { label: 'Student card',            icon: 'card' },
};

const REFUSED = [
  { id: 'studentCard', label: 'Student card',         icon: 'card',     note: 'It shows your school, but it isn’t government ID.' },
  { id: 'copies',      label: 'Photos or copies',     icon: 'copies',   note: 'Staff need to see the original papers.' },
  { id: 'expired',     label: 'Expired passport',     icon: 'expired',  note: 'Renew it before you go.' },
];

/* ids:    everything the bank asks for. The comparison and "What to bring" both read this one list
   months: how long after arriving a student can still get the offer (null means any time)
   ends:   when the offer ends, in months from today. It lands on the last day of that month and
           moves forward by itself, so the example dates never look out of date */
const BANKS = [
  {
    id: 'aldermoor', name: 'Aldermoor', full: 'Aldermoor Bank',
    fee: '$0', feeNote: 'while you study',
    perks: ['Unlimited payments', 'Free transfers in Canada'],
    offer: { amount: '$50', months: 12, ends: 3, task: 'Make 3 card payments in 60 days' },
    programs: ['university', 'language'], programNote: 'It doesn’t take exchange or short-course students.',
    ids: ['passport', 'permit', 'letter'],
  },
  {
    id: 'birchwick', name: 'Birchwick', full: 'Birchwick Bank',
    fee: '$0', feeNote: 'for 1 year, then\u00a0$6',
    perks: ['2 free transfers abroad a month', 'No-fee credit card'],
    offer: { amount: '$150', months: 6, ends: 2, task: 'Pay 2 bills online in 90 days' },
    programs: ['university', 'exchange'], programNote: 'It doesn’t take language students.',
    ids: ['passport', 'permit', 'letter'],
  },
  {
    id: 'cedarloft', name: 'Cedarloft', full: 'Cedarloft Credit Union',
    fee: '$3', feeNote: 'every month',
    perks: ['Cash machines on campus', 'Cash back on transit'],
    offer: { amount: '$20', months: null, ends: 6, task: 'Keep $100 in it for 30 days' },
    programs: ['university', 'language', 'exchange'], programNote: '',
    ids: ['passport', 'letter'],
  },
];

const PLACES = {
  airport:  { label: 'Airport desk',    note: 'Arrivals hall, open until 11 pm' },
  campus:   { label: 'Campus branch',   note: 'Student centre, Monday to Friday' },
  downtown: { label: 'Downtown branch', note: 'Main Street, open Saturdays' },
};

/* The sign-up form is filled with this person and locked, so nobody types real details. */
const PERSON = { name: 'Sam Sample', email: 'sam@example.com', address: 'Room 101, Example Residence' };

/* Used when a later screen is opened directly from a link. */
const SAMPLE_ANSWERS = { time: 'under6', program: 'university', ids: ['passport', 'permit', 'studentCard'] };
