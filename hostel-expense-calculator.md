# Hostel Expense Calculator

**Status:** Draft 2, hackathon build spec
**Date:** 17 December 2026
**Owner:** Siddharth Agrawal
**Builder:** Antigravity
**Time limit:** 2 hours

**How to use this file:** put it in the project's root folder, then give Antigravity the prompts in section 9 one at a time.

## 1. The idea

Hostel students split small costs every day, forget who owes what, and find it awkward to ask for money back.

**Pitch:** "Add an expense in seconds. See who hasn't paid and for how long. Remind them on WhatsApp with one tap."

**Main feature:** pending-payment alerts. Everything else supports it.

## 2. How this differs from Splitwise

**Do not tell judges that Splitwise has no reminders.** It has a "Send reminder" option on a friend's page, [under the More menu](https://splitwise.uservoice.com/forums/162446-general/suggestions/10691979-enhancement-to-reminders). It is easy to miss, which is a fair point to make.

What we do differently:

| Splitwise | Ours |
|---|---|
| Reminder sits inside a menu | Pending payments are the first thing on the home screen |
| Reminder goes through Splitwise | Reminder opens in WhatsApp, and the friend needs no account |
| Free plan allows [about 4 new expenses a day](https://www.moneycrashers.com/splitwise-review/) | No limit |

## 3. Scope

**Must have**

1. Add an expense: amount, category, UPI or cash, date, note
2. Split it equally with chosen friends
3. Net balance per friend, with "Settle up"
4. Pending alerts, for yourself and for friends
5. Monthly report by category, compared with last month

**Only if time is left, in this order**

1. One-tap repeats, such as "Chai 15"
2. Unequal splits
3. Typed entry, such as `240 dinner with Aman Riya`

**Not building:** login, server, database, bank SMS reading, in-app payments, automatic background notifications.

## 4. Technical decisions

| Decision | Choice | Why |
|---|---|---|
| Type | Mobile-first web app | Works on any phone through a link |
| Stack | React, Vite, TypeScript, Tailwind | Common tools that coding agents handle well |
| Storage | Browser localStorage | Saves the time login and a database would take |
| Hosting | Vercel or Netlify | Gives a live link for judges |
| Alerts | WhatsApp links plus an in-app pending panel | No API key or approval needed |

**Trade-off to admit if asked:** data stays on one phone, so each student keeps their own ledger and friends don't see a shared balance. The next step would be accounts and sync.

## 5. Screens

**Home**
- Pending panel at the top: "Rs 220 to collect from 1 friend" and "Rs 100 to pay to 1 friend"
- One row per friend with a balance: name, amount, days pending, and a button
  - They owe you: **Remind**
  - You owe them: **Settle up**
- This month's spending
- Large **Add expense** button

**Add expense**
- Amount is focused on open, with a number keypad
- Category chips, UPI or cash toggle, friend chips, "Paid by"
- Defaults: today, paid by me, no split
- Friends can be added here with a name and optional phone number

**Friend**
- Net balance, the expenses behind it, Remind, and Settle up (full or partial)

**Monthly report**
- Category table: last month, this month, change
- One summary sentence
- UPI and cash totals for expenses the user paid

**Settings**
- My name, my UPI ID, "Load demo data", "Clear all data"

**Categories:** Food, Groceries and snacks, Travel, Rent and fees, Recharge and subscriptions, Study, Fun, Health, Other.

## 6. Pending alerts

**Alert to a friend**

The Remind button opens WhatsApp with the message already typed, using the official [click-to-chat link](https://faq.whatsapp.com/5913398998672934/):

- With a phone number: `https://wa.me/<number>?text=<encoded message>`
- Without one: `https://wa.me/?text=<encoded message>`, which lets the user pick a contact

Numbers use the country code and digits only, for example `919876543210`. Add 91 to 10-digit numbers.

Message:

```
Hi Aman, a quick reminder that Rs 220 is pending.
- Dinner, 5 Dec: Rs 100 left of Rs 200
- Auto, 14 Dec: Rs 120
UPI ID: <my UPI ID>
```

Leave out the UPI line if no UPI ID is saved. Show "Last reminded: 2 days ago" after a reminder is opened.

**Alert to yourself**

- The pending panel shows every time the app opens.
- Amounts pending for 7 days or more are highlighted.

**Limits:** the user still presses Send in WhatsApp, and the app can't alert anyone while it is closed. Fully automatic alerts need a server, so they are future work.

## 7. Calculation rules

1. **Spending means your share.** You pay Rs 600 for three people: your spending is Rs 200, and two friends owe you Rs 200 each.
2. **If a friend pays,** your share counts as your spending and you owe them that share. Ignore debts between two other friends.
3. **Settling up is not spending.**
4. **Store money as whole paise.** Give leftover paise to the first people in the split. Rs 100 split three ways is 33.34, 33.33, 33.33.
5. **Days pending:** offsetting debts and settlements clear the oldest expenses first. Count from the oldest expense still unpaid.
6. **Compare equal periods.** On the 17th, compare days 1 to 17 of both months. If last month is shorter, stop at its last day.
7. **If last month was zero,** show "New", not a percentage.

**Data model**

```ts
type Friend = { id: string; name: string; phone?: string; lastRemindedAt?: string };

type Expense = {
  id: string;
  amountPaise: number;
  category: string;
  note: string;
  date: string;              // YYYY-MM-DD, local date
  method: "UPI" | "Cash";
  paidBy: string;            // "me" or a friend id
  shares: { personId: string; paise: number }[];  // "me" or friend ids
};

type Settlement = {
  id: string;
  friendId: string;
  direction: "friendPaidMe" | "iPaidFriend";
  amountPaise: number;
  date: string;
};
```

Calculate balances from expenses and settlements. Do not store them.

## 8. Test cases

Treat today as 17 December 2026.

**Balances**

| Date | Entry | Split between |
|---|---|---|
| 5 Dec | I pay Rs 600, Dinner | Me, Aman, Riya |
| 12 Dec | Riya pays Rs 900, Groceries | Me, Riya, Kabir |
| 14 Dec | I pay Rs 240, Auto | Me, Aman |
| 15 Dec | I pay Rs 50, Chai | Me |
| 16 Dec | Aman pays me Rs 100 | Settlement |

Expected:

- Aman owes me Rs 220, pending 12 days
- I owe Riya Rs 100, pending 5 days
- Kabir: Rs 0, not shown as pending
- My December spending: Rs 670

**Monthly comparison**

| Category | 1 to 17 Nov | 1 to 17 Dec | Expected change |
|---|---:|---:|---:|
| Food | Rs 3,200 | Rs 4,100 | +Rs 900 (+28%) |
| Travel | Rs 1,500 | Rs 900 | -Rs 600 (-40%) |
| Study | Rs 0 | Rs 300 | New |
| **Total** | **Rs 4,700** | **Rs 5,300** | **+Rs 600 (+13%)** |

An expense on 25 November must not affect this comparison.

## 9. Two-hour plan and Antigravity prompts

Check each result before sending the next prompt.

### 0:00 to 0:15, setup and first deploy

> Read hostel-expense-calculator.md fully. It is the spec for this project. Set up a React, Vite, TypeScript and Tailwind app with Vitest. Create a mobile-first layout with empty Home, Add expense, Friend, Monthly report and Settings screens, with working navigation. Do not add a backend or login. Confirm that the production build passes.

Deploy now, so hosting problems appear early.

### 0:15 to 0:35, calculations

> Build the data model, localStorage persistence and all calculation rules from section 7 as pure functions, separate from the UI. Pass today's date in as a parameter. Turn every case in section 8, plus the Rs 100 three-way split, into Vitest tests. Run them and fix the code until all pass. Do not change the expected values.

### 0:35 to 1:00, add and split

> Build the Add expense screen from section 5, with equal splits, a UPI or cash toggle, and adding friends inline. Validate that the amount is above zero. Use the existing calculation functions. Saving must return to Home with updated figures.

### 1:00 to 1:20, balances and alerts

> Build Home and Friend from section 5, and the pending alerts from section 6. Include full and partial settle up, days pending, highlighting at 7 days, the WhatsApp message with the item breakdown, and the last-reminded label. URL-encode the message. Add a test for the message text and the phone number format.

### 1:20 to 1:35, monthly report and demo data

> Build the Monthly report from section 5 using the rules in section 7. Add "Load demo data" in Settings. Use dates relative to today, two months of expenses, four friends, and at least one friend pending for more than 7 days. Ask for confirmation before loading demo data over existing data or clearing all data.

### 1:35 to 1:50, test and deploy

> Run all tests and the production build. Check every screen at 375 px width. Fix overflow, unclear empty states and broken navigation. Do not add features.

Deploy, then test Remind on a real phone with WhatsApp installed.

### 1:50 to 2:00, rehearse

Run the demo twice. Make no code changes.

**If you are behind at 1:20:** build only the category table and total in the monthly report. Skip the summary sentence and the UPI and cash totals.

## 10. Demo script (90 seconds)

1. **Problem (15 s):** "I paid for dinner two weeks ago. I forgot who owes me, and asking is awkward."
2. **Add (20 s):** add a Rs 600 dinner split with two friends.
3. **Alert (30 s):** show who is pending and for how long. Tap Remind and show the WhatsApp message.
4. **Report (15 s):** show which category went up and which went down.
5. **Next (10 s):** shared accounts and automatic reminders.

**Likely questions**

- **Why not Splitwise?** Pending payments come first, and reminders go to WhatsApp without the friend needing an account.
- **Is the reminder automatic?** No. The app writes it and the user sends it. Automatic sending needs a server and WhatsApp's business API.
- **Where is the data?** Only on the user's phone, in this version.

## 11. Before you start

- [ ] Check the hackathon rules on AI tools and work prepared in advance
- [ ] Antigravity installed and signed in
- [ ] Vercel or Netlify account ready
- [ ] Your UPI ID, and one friend willing to receive a test message

## 12. Decision log

| Date | Decision | Reason |
|---|---|---|
| 17 Dec 2026 | Hackathon project, built with Antigravity in 2 hours | Set by Siddharth |
| 17 Dec 2026 | Pending-payment alerts are the main feature | Siddharth couldn't find this in Splitwise |
| 17 Dec 2026 | Support both UPI and cash | Students use a mix |
| 17 Dec 2026 | No login or database **[Proposed]** | Protects the 2-hour limit |
| 17 Dec 2026 | WhatsApp links for reminders **[Proposed]** | Free, quick to build, no account for friends |
| 17 Dec 2026 | Drop the Splitkaro trial and 4-week pilot **[Proposed]** | Doesn't fit a hackathon |
