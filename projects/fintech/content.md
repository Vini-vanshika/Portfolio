# Helping new students open a bank account
Category: Fintech · Product design concept

I designed a mobile concept that helps international students see which bank account fits them and what ID to bring, before they visit a bank.

## Facts
- My role: research, product decisions and design direction. I built the prototype with Claude Code.
- Timeline: 1 week
- Team: solo
- Tools: interviews, Claude and Claude Code
- Outcome: a clickable prototype, ready for user testing
- Type: self-directed concept with made-up banks, not affiliated with any real bank

## The problem
New students have to choose a bank and prove who they are while the information is hard to find.
I interviewed 3 international students in Ottawa: two came for a master's and one for a diploma.

### P1
What got in the way: felt the bank for their GIC was chosen for them, and wanted to compare student accounts.
Quote: "I wish at the airport they would give us something that tells us about student accounts and what all banks offer."

### P2
What got in the way: visited several banks; a student card did not work as ID.
Quote: "I wish the websites were clear about what ID's as an international student within 6-month range is valid."

### P3
What got in the way: did not know about welcome offers.
Quote: "I wish that universities or colleges that we are attending, they would tell us about resources."

## The question
How might we show newcomer students which accounts they can open, what to bring and what they will get, before they visit a bank?

## Design decisions
1. ID rules are unclear -> a three-question check, then a "Bring these" list. Image: screens/02-quick-check.png
2. A student card did not work -> a "Won't be accepted" list that flags items the student already has. Image: screens/09-wont-be-accepted.png
3. Banks are hard to compare -> one card per bank with fee, offer and ID up front. Image: screens/03-matching-accounts.png
4. Offers get missed -> welcome offers with end dates and conditions. Image: screens/03-matching-accounts.png

## Main flow
1. Start with "Check what I need".
2. Answer three questions.
3. Compare matching accounts.
4. See what to bring and what is missing.
5. Fill in a short sign-up, with "Save for later".

## Carousel
- screens/01-home.png | Home
- screens/02-quick-check.png | Quick check
- screens/03-matching-accounts.png | Matching accounts
- screens/04-what-to-bring.png | What to bring
- screens/05-credit-cards.png | Credit cards
- screens/06-find-a-branch.png | Find a branch
- screens/07-ai-helper.png | AI helper (demo, prepared answers)
- screens/08-profile.png | Profile (sample student)
- screens/09-wont-be-accepted.png | Won't be accepted

## How it changed
The first version worked, but it was hard to scan and felt generic. These changes came from design reviews.

| Before | After |
|---|---|
| Three narrow columns of small text | One card per bank, with extra details that open on tap |
| ID rules differed between two screens | The same rules on both |
| Easy to miss a missing document | A reminder above "Start sign-up" |
| Offers marked only "Still open" | An end date on each offer |
| Plain yellow and black screens | Warm blues, a friendly greeting and a goose illustration |
| Heavy, bold text | Lighter type |

I also added credit card comparison, nearby branches, a demo AI helper, demo booking, a short skippable tour and a Profile tab.
Profile includes appointments, so students can see the ones they have booked and what is coming up.

## Walkthrough
A review of the prototype, with no users, found that the main tasks are supported. It also raised three risks.
- Student card rule may be hard to find: can students find it without help?
- Document status may be unclear: added a short explanation of each status. Still to check with students.
- "Send sign-up" sounded like a real application: renamed to "Finish demo".

## Limits and next steps
This is a concept based on a small sample.
- Banks, fees, offers and ID rules are made-up examples.
- The AI helper uses prepared answers, and booking sends nothing.
- Next, I would test the prototype with students, interview more of them and check real ID rules with banks.

## What I learned
There are often gaps in the information international students get. Working on this showed me that if I had had a tool like this, I would definitely have used it.

It also helped me understand banking fees and interest rates. Many students arrive at 18 or 19 with no prior knowledge of banking, so this information needs to be simple and easy to find.
