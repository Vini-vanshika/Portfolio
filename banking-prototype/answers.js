/* The helper's prepared answers. It is a demo: it only picks from this list, and never writes its own.
   ask:   the suggested question
   words: if a typed question contains one of these, this answer is the closest match
   say:   the answer. The ones that mention fees or ID read them from examples.js, so they stay in step */

const codes = banks => list(banks.map(b => b.code));

const ANSWERS = [
  { topic: 'ID', ask: 'Can I use my student card?', words: ['student card', 'school card', 'campus card'],
    say: () => 'Not to open an account. A student card shows your school, but it isn’t government ID. Every example bank here asks for a passport.',
    link: ['#accounts', 'See the ID each bank needs'] },
  { topic: 'ID', ask: 'What if I don’t have a study permit yet?', words: ['permit', 'visa'],
    say: () => `${codes(BANKS.filter(b => b.ids.includes('permit')))} ask for one, and ${codes(BANKS.filter(b => !b.ids.includes('permit')))} doesn’t. If you haven’t landed yet, you get your permit when you arrive, so bring it to your visit.`,
    link: ['#accounts', 'Compare accounts'] },
  { topic: 'ID', ask: 'Can I show a photo of my ID?', words: ['photo', 'copy', 'copies', 'scan', 'picture', 'original'],
    say: () => 'No. Bring the original papers, because staff need to see them in person.',
    link: ['#nearby', 'Find an example branch'] },

  { topic: 'Accounts', ask: 'Which account has the lowest fee?', words: ['fee', 'cost', 'cheap', 'price', 'monthly'],
    say: () => `Here are the example monthly fees. ${BANKS.map(b => `${b.code}: ${b.fee} ${b.feeNote}`).join('. ')}.`,
    link: ['#accounts', 'Compare accounts'] },
  { topic: 'Accounts', ask: 'How do I get a welcome offer?', words: ['offer', 'bonus', 'welcome', 'free money'],
    say: () => 'Open the account before the end date, then finish the task the bank sets, such as making a few card payments. Some offers are only for your first months in Canada, so check early.',
    link: ['#accounts', 'See offers and end dates'] },
  { topic: 'Accounts', ask: 'Can I start before I arrive?', words: ['before', 'arrive', 'airport', 'fly', 'land', 'abroad'],
    say: () => 'Yes. Choose “Not there yet” in the quick check, then start your sign-up. You show your ID once you’re in Canada, for example at an airport desk.',
    link: ['#check', 'Do the quick check'] },

  { topic: 'Credit', ask: 'What is a credit history?', words: ['credit history', 'credit score', 'history', 'score'],
    say: () => 'It’s a record of how you borrow money and pay it back. Many newcomers start without one in Canada. Most of the example cards here don’t need one.',
    link: ['#cards', 'See example cards'] },
  { topic: 'Credit', ask: 'How do I build credit?', words: ['build', 'improve', 'good credit'],
    say: () => 'Spend a little, then pay it back on time every month. Pay the full amount if you can, so you aren’t charged interest.',
    link: ['#cards', 'Compare credit cards'] },
  { topic: 'Credit', ask: 'Do I need a credit card?', words: ['need a credit card', 'get a credit card', 'debit'],
    say: () => 'No, you can open a bank account without one. A card can help you build a credit history, but only if you can pay it back on time.',
    link: ['#cards', 'Browse example cards'] },
  { topic: 'Credit', ask: 'Will my card be approved?', words: [], unsure: true },
];

/* Questions only a bank can answer. These always get the "not sure" reply */
const ONLY_THE_BANK = ['approve', 'approved', 'approval', 'eligible', 'guarantee', 'my limit', 'reject', 'refuse', 'tax', 'mortgage', 'loan', 'invest', 'legal'];

const UNSURE = 'I’m not sure, and I don’t want to guess. Please ask the bank directly. They can look at your situation.';
