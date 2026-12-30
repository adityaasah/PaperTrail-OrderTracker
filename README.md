# PaperTrail order tracker

An order-tracking app for a team that helps people get official documents. The team sees what is late or at risk, moves orders along and gets a suggested list for the day. Customers can check their own order.

Built with Next.js, TypeScript, SQLite and Prisma.

## Run it

You need Node.js 22.12 or newer (or Node.js 24). After cloning:

```
npm install
npm test
npm run dev
```

`npm run dev` creates the database and loads the sample orders the first time. Then open:

- http://localhost:3000 for the order list
- http://localhost:3000/today for Today's 10
- http://localhost:3000/status for the customer page (try `PT-1003` with `mei.tanaka@example.com`)

`npm run db:reset` puts the sample orders back and clears the history.

To change the date the app treats as today, edit `FIXED_TODAY` in `src/lib/config.ts`. The tests expect 11 January 2027.

## Where things are

| Path | What it does |
| --- | --- |
| `src/lib/order-rules.ts` | Due dates, late and at risk, and which moves are allowed |
| `src/lib/orders.ts` | Loads orders, and saves each change with its history |
| `src/lib/daily-picks.ts` | Chooses Today's 10 |
| `src/lib/customer-status.ts` | Decides what a customer can see |
| `src/app/api` | The API. Every change goes through the rules here |

To change an order through the API, send `POST /api/orders/PT-1003/actions` with a body like this. `action` is `ADVANCE`, `HOLD` (which also needs a `reason`) or `RELEASE`.

```json
{ "action": "ADVANCE", "by": "Ravi", "fromStage": "RECEIVED" }
```

## Choices I made where things were unclear

**Rules**

- A hold doesn't stop the clock. The customer is still waiting, so an order on hold can be late.
- Late and at risk use our own due date, as the brief defines them. If the customer needs the document sooner, the order list says so, and Today's 10 uses the customer's date.
- When a hold ends, "in this stage since" becomes the day the hold ended, because that is when the order re-entered the stage.
- A delivered order is never shown as late, even if it was delivered after its due date.
- Each change must say which stage the person saw. If the order has moved since, the server refuses, so a double click can't skip a stage.
- History times use the app's date with the real time of day.

**Data**

- Emails are trimmed and lowercased when loaded and when a customer types one. PT-1003 needed this.
- PT-1007 and PT-1008 look like the same order entered twice. Both are kept and marked "Possible duplicate", because a person should decide.
- PT-1009 is on hold with no reason. The app shows "No reason recorded" instead of making one up. New holds must have a reason.
- PT-1006 was received on a Saturday, so its day 1 is Monday.

**Customer page**

- Customers don't see staff names, the history, the "needed by" date we hold, late or at risk labels, or the hold reason. Staff type hold reasons freely, so they could contain something private.
- A wrong email and an unknown reference give the same message, so nobody can use the page to find out which orders exist.
- Late and paused orders don't show an expected date, because we couldn't promise it.

## Part 2: which 10 orders?

Today's 10 sorts the open orders and shows the top ten, each with a task and a reason.

1. **Orders we can move forward come first.** At Received, Documents checked and Issued, the next step is ours. Submitted orders are with the authority and on-hold orders are blocked, so an hour spent there may change nothing.
2. **Then the earliest deadline.** This is our due date, or the customer's date if that is sooner. PT-1011 looks fine for our target of 22 January, but the customer needs it by 14 January.
3. **Ties go to the order closest to finished.**

**Where it picks badly:** if ten orders are already late, they fill the list. An order that could still be saved today, for someone travelling tomorrow, wouldn't appear.

**What I'd ask her before building more:**

- Is it worse to leave a late order later, or to let a new one become late?
- How long does each task take? Ten quick checks aren't ten submissions.
- Does chasing the authority actually speed things up?
- How do you choose today, and when did that last go wrong?

## The tool that was new to me

Prisma, which describes the database in a schema file and generates a typed client from it.

- **How I learned it:** TODO
- **One thing that confused me:** TODO

## How I used AI

I used Claude Code. It wrote most of the code, the tests and the first draft of this README from the brief.

- **What I checked:** TODO
- **One thing it got wrong, or that I changed:** TODO

## What is unfinished

- There is no login. Anyone who can open the app can use the team pages and API, so it isn't ready for real customer data.
- The customer page has no limit on repeated attempts.
- Duplicate orders are marked but can't be merged or cancelled.
- `npm audit` reports problems in packages used by Prisma 7's command-line tool. The suggested fix is Prisma 8, which had no matching stable `@prisma/client` when I built this.

**What I'd do next:** add a login first, so history shows real accounts instead of typed names. Then I'd show Today's 10 to the operations lead and compare it with her own picks.

**Time spent:** TODO
