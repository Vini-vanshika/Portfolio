# Student accounts prototype

A clickable, mobile-first prototype that helps newcomer international students choose and open a student bank account. It has no build step and doesn't use or change any other part of the portfolio.

- `index.html`: the colour version
- `wireframes.html`: the same screens in greyscale, also clickable
- `examples.js`: the made-up banks, fees, offers and ID rules. Edit the wording and numbers here
- `screens.js`: the content and layout of each screen
- `app.js`: moving between screens and matching accounts to answers
- `style.css`, `wireframe.css`: the two looks
- `screenshots/`: every screen in both versions, plus one overview image of each

To open one screen directly, add its name to the address, such as `index.html#accounts`. The names are `start`, `check`, `accounts`, `bring`, `details`, `visit`, `review` and `done`. Screens opened this way use sample answers.

## What came from the interviews

| Finding | In the prototype |
| --- | --- |
| Banks were hard to compare | Each bank has a card with the fee, offer and ID in the same place. Perks and offer conditions open underneath, and the cards sit side by side on wide screens |
| Sign-up offers were missed | Each offer shows an example end date, whether it's still open to the student, and what they must do to get it |
| Accepted ID was unclear, and a student card didn't work | "Won't be accepted" gets as much space as "Bring these", and choosing only a student card shows a warning. The cards and "What to bring" read the same ID list, and a reminder names anything still missing |
| Students wanted this early | "Not there yet" is an answer, and an airport desk is one of the places to go |

## Example content only

Every bank, fee, offer and ID rule is made up. The sign-up fields are filled with a sample person and locked. Nothing is stored or sent, and a refresh clears everything.

Font: Overpass, SIL Open Font License (`fonts/OFL-Overpass.txt`).
