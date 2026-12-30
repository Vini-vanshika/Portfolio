# Student accounts prototype

A clickable, mobile-first prototype that helps newcomer international students choose and open a student bank account. It has no build step and doesn't use or change any other part of the portfolio.

- `index.html`: the colour version
- `wireframes.html`: the same screens in greyscale, also clickable
- `examples.js`: the made-up banks, fees, offers, ID rules, credit cards and branches, and what the sample student Sam has saved. Edit names and numbers here
- `answers.js`: the AI helper's prepared answers
- `pictures.js`: the illustrations, icons and bank symbols
- `screens.js`: the content and layout of each screen
- `profile.js`: the Profile tab, with the demo login, appointments, saved items, ID checklist and settings
- `tour.js`: the 4-step tour for first-time visitors
- `app.js`: moving between screens, matching accounts and the small interactions
- `style.css`, `wireframe.css`: the two looks
- `screenshots/`: every screen in both versions, plus four overview images of each

To open one screen directly, add its name to the address, such as `index.html#accounts`.

- Finding and opening an account: `home`, `check`, `accounts`, `bring`, `details`, `visit`, `review`, `done`
- Credit cards: `cards`, `card-compare`
- Branches: `nearby`
- Chat: `chat`, `helper`, `book`, `booked`, `bank-page`
- Profile: `login`, `profile`, `appointments`, `reschedule`, `saved-items`, `checklist`, `profile-settings`. These show the demo login until someone picks Sam or guest

## What came from the interviews

| Finding | In the prototype |
| --- | --- |
| Banks were hard to compare | Each bank has a card with the fee, offer and ID in the same place. Perks and offer conditions open underneath |
| Sign-up offers were missed | Each offer shows an example end date, whether it's still open to the student, and what they must do to get it |
| Accepted ID was unclear, and a student card didn't work | The home screen says a student card won't open an account. "Won't be accepted" gets as much space as "Bring these". The bank cards and "What to bring" read the same ID list, and a reminder names anything still missing |
| Students wanted this early | "Not there yet" is an answer, and an airport desk is one of the places to go |

Credit cards, Nearby, the AI helper, Book a chat and Profile were added after the interviews, so they still need testing with students.

## Example content only

- **Banks:** MPL, NLB, LKS and PNE are made up, and so are their fees, offers, cards, branches and ID rules. Some of the names are close to real institutions, so check them before using this outside a case study.
- **Postal code:** it's checked for the right format, then cleared. It isn't stored or sent, and every code shows the same example branches.
- **AI helper:** it isn't a live AI. It picks from the prepared answers, and sends people to the bank when it has no match. Messages that look like personal details are removed.
- **Booking:** the demo sends nothing. The "booking page" links open an example page, because these banks have no real one.
- **Profile:** the login is two buttons, with no password or email. Appointments, saved items and the checklist last only until the page is closed or refreshed.
- **Sign-up:** the fields are filled with a sample person and locked.

The browser remembers one thing: that the tour has been shown, so it only opens on the first visit. "Replay tour" on Home opens it again. Nothing else is stored, nothing is sent, and a refresh clears everything.

Fonts: Gabarito and Figtree, SIL Open Font License (`fonts/OFL-Gabarito.txt`, `fonts/OFL-Figtree.txt`).
