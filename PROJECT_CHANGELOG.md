# Project Changelog — Hostel Expense Calculator (`Expense-Tracker`)

This changelog tracks every completed task, feature, bugfix, and configuration update across the repository. Changes are organized chronologically (newest first) and grouped by affected **Page / Module** to provide a clear debugging and audit trail.

---

## Page & Module Index

### Planned App Pages
- **Home** — Pending payments summary panel, per-friend balance rows with quick **Remind** / **Settle up** actions, current month spending total, and primary **Add expense** entry point.
- **Add Expense** — Mobile-first expense entry form (amount input, category chips, UPI/Cash toggle, friend multi-select chips, "Paid by" selector, inline friend creation).
- **Friend** — Per-friend ledger view showing net balance, itemized unpaid expenses, WhatsApp **Remind** trigger with last-reminded timestamp, and full/partial **Settle up** flow.
- **Monthly Report** — Equal-period month-over-month category comparison table, summary sentence, and UPI vs. Cash payment totals.
- **Settings** — User profile (`My name`, `My UPI ID`), **Load demo data**, and **Clear all data** controls.

### Core Modules
- **Calculation Engine** — Pure TypeScript functions for paise-integer splitting, spending totals, FIFO debt/settlement offsetting, days-pending calculation, equal-period monthly comparisons, and WhatsApp click-to-chat URL/message formatting.
- **Storage / Data Model** — `Friend`, `Expense`, `Settlement`, and settings types plus browser `localStorage` persistence and validation helpers.
- **CI/CD & Repo** — Git repository configuration, `.gitignore`, and GitHub Actions workflows (`ci.yml`, `release.yml`).
- **Agent & Docs** — Repository rules (`AGENTS.md`), agent skills (`.agents/skills/`), product spec (`hostel-expense-calculator.md`), and `PROJECT_CHANGELOG.md`.

---

## Change Log

### [v0.1.0] - 2026-12-17 15:52 | Initial Hostel Expense Calculator Build

**Summary:** Scaffolded and built the mobile-first React, Vite, TypeScript, and Tailwind Hostel Expense Calculator (`v0.1.0`) with all five screens, `localStorage` persistence, pure paise-based calculation engine, WhatsApp click-to-chat reminders, demo data generator, and passing Vitest unit tests and production build.

#### Changes by Page / Module
- **Home** (`src/screens/HomeScreen.tsx`, `src/App.tsx`, `src/components/SettleUpModal.tsx`, `src/main.tsx`, `src/index.css`, `index.html`)
  - Implemented `App` (`src/App.tsx`) mobile shell (`max-w-md`), sticky header, and 4-tab fixed bottom navigation (`Home`, `Add`, `Report`, `Settings`) managing `AppData` (`loadAppData()` / `saveAppData()`), active `Screen` state, `settleTargetId`, and memoized ledgers/monthly metrics.
  - Implemented `HomeScreen` (`src/screens/HomeScreen.tsx`): top "Pending right now" dark summary card (`toCollectPaise`/`toCollectCount`, `toPayPaise`/`toPayCount`, plus empty/settled states and Settings shortcut when `!hasAnyData`), primary **Add expense** CTA, non-zero "Friend balances" list (`netPaise !== 0`) with days-pending badges, `>= 7` day overdue amber highlighting (`isOverdue`), `formatLastReminded` subtitle, quick **Remind** / **Settle up** actions, and "This month's spending" card linking to `Monthly Report`.
  - Added `SettleUpModal` (`src/components/SettleUpModal.tsx`) for full or partial settlements (`Full` and `Half` quick-fill buttons, `date` input, validation for `paise <= 0` or `> maxPaise`).
  - Configured mobile viewport (`viewport-fit=cover`, `#059669` theme-color in `index.html`), React `StrictMode` mount (`src/main.tsx`), and Tailwind base styles (`overscroll-behavior-y: contain` in `src/index.css`).
- **Add Expense** (`src/screens/AddExpenseScreen.tsx`)
  - Implemented `AddExpenseScreen` with auto-focused numeric-keypad amount input (`inputMode="decimal"`), `UPI` / `Cash` toggle (default `UPI`), `CATEGORIES` chips (default `"Food"`), `Paid by` dropdown (`handlePaidByChange` auto-adds non-`"me"` payers into `selectedParticipants`), equal-split participant chips (default `["me"]`, prevents deselecting the last participant) with per-head preview via `splitEquallyPaise`, inline "Add friend" creation (`name` required, optional `phone`), `note`, and `date` (default `today`).
  - Enforces `amountPaise > 0` and non-empty participant validation in `handleSubmit`, returning to `Home` on save.
- **Friend** (`src/screens/FriendScreen.tsx`, `src/components/SettleUpModal.tsx`)
  - Implemented `FriendScreen` displaying friend name, phone (or contact-picker hint), `daysPending` badge (`isOverdue` highlight), net balance status, `formatLastReminded` text, **Remind on WhatsApp** button (`netPaise > 0`), and **Settle up** button (`netPaise !== 0`).
  - Added FIFO "Open items" breakdown (`unpaidItems` showing `remainingPaise` and `of originalPaise` on partial payments), live "WhatsApp message preview" via `buildReminderMessage`, and reverse-chronological "Expense & settlement history" (`ActivityRow[]`).
- **Monthly Report** (`src/screens/MonthlyReportScreen.tsx`)
  - Implemented `MonthlyReportScreen` with equal-period badge (`Days 1–{thisPeriodEndDay} vs 1–{lastPeriodEndDay}`), `buildSummarySentence(comparison)` narrative, category table (`Category`, last month, this month, color-coded `Change`, and `Total` footer), and "Paid by you" 2-column summary for `paidTotals.upiPaise` and `paidTotals.cashPaise`.
- **Settings** (`src/screens/SettingsScreen.tsx`, `src/components/ConfirmDialog.tsx`)
  - Implemented `SettingsScreen` for `My name` (defaults to `"Me"` if saved blank) and `My UPI ID` (with `"Saved!"` confirmation), **Load demo data**, and **Clear all data**.
  - Added reusable `ConfirmDialog` (`src/components/ConfirmDialog.tsx`) to confirm overwriting existing data on **Load demo data** (when `hasData` is true) and before **Clear all data** (`tone="danger"`).
- **Calculation Engine** (`src/lib/calculations.ts`, `src/lib/money.ts`, `src/lib/date.ts`, `src/lib/calculations.test.ts`)
  - Implemented `computeFriendLedger`, `computeAllBalances`, and `computePendingSummary` in `src/lib/calculations.ts` using chronological FIFO queues (`owesMeQueue`, `iOweQueue`), ignoring third-party debts, clearing oldest expenses first via `consumeOldest` (converting settlement overpayments into `"Advance / Overpayment"` lots), and flagging `isOverdue` at `daysPending >= 7`.
  - Implemented `getMySharePaise`, `computeMonthSpendingPaise`, `formatChangeLabel`, `computeMonthlyComparison` (days `1..todayDay` vs `1..min(todayDay, daysInMonth(prev))`, `"New"` for zero-prior categories), and `computeMonthlyPaidByMethod`.
  - Implemented `formatWhatsAppPhone` (digits-only; prefixes `91` to 10-digit numbers), `buildReminderMessage` (omits `UPI ID:` when blank), and `buildWhatsAppUrl` (`https://wa.me/...` with `encodeURIComponent`).
  - Added integer-paise helpers in `src/lib/money.ts` (`formatRupees`, `parseRupeesToPaise`, `paiseToInputString`, `splitEquallyPaise`) and UTC-midnight local-date helpers in `src/lib/date.ts` (`parseLocalDate`, `formatLocalDate`, `getTodayLocalDate`, `diffDays`, `addDays`, `daysInMonth`, `getPreviousMonth`, `formatShortDate`, `formatMonthName`, `formatLastReminded`).
  - Added 6 Vitest unit tests in `src/lib/calculations.test.ts` covering the Rs 100 3-way split, Section 8 balances/FIFO/spending/UPI-Cash totals, WhatsApp formatting, Section 8 equal-period monthly comparison, Feb/Mar day-capping, and `buildDemoData`.
- **Storage / Data Model** (`src/types.ts`, `src/lib/storage.ts`)
  - Defined `CATEGORIES` (9 categories), `Category`, `PaymentMethod`, `Friend`, `ExpenseShare`, `Expense`, `Settlement`, `UserSettings`, and `AppData` in `src/types.ts` (balances are derived, never stored).
  - Implemented `localStorage` persistence in `src/lib/storage.ts` under key `hostel_expense_calculator_v1` (`EMPTY_APP_DATA`, `loadAppData`, `saveAppData`, `hasExistingData`) and `buildDemoData(today)` (4 friends: Aman, Riya, Kabir, Neha; 2 months of expenses; Aman pending 12 days with partial settlement and `lastRemindedAt` 2 days prior; `myUpiId: "siddharth@okaxis"`).
- **CI/CD & Repo** (`package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `tailwind.config.js`, `postcss.config.js`)
  - Created `package.json` (`hostel-expense-calculator` `@0.1.0`) with React `18.3.1`, `lucide-react` `^0.468.0`, Vite `^5.4.11`, Vitest `^2.1.8`, TypeScript `~5.6.2`, Tailwind CSS `^3.4.17`, and `dev` / `build` (`tsc -b && vite build`) / `preview` / `test` scripts.
  - Configured `vite.config.ts` (Vitest `environment: "node"`, `include: ["src/**/*.test.ts"]`), strict TypeScript project references (`tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`), Tailwind custom `brand` colors (`tailwind.config.js`), and PostCSS (`postcss.config.js`).

#### Verification
- `npm test -- --run` (via Node `v20.20.2`) — exited `0`; `Test Files 1 passed (1)`, `Tests 6 passed (6)` in `src/lib/calculations.test.ts` (duration `272ms`).
- `npm run build` (`tsc -b && vite build`) — exited `0`; built `dist/index.html` (`0.55 kB`), `dist/assets/index-Bg3YgAaP.css` (`16.83 kB`), and `dist/assets/index-D24ni7gY.js` (`189.74 kB`).
- `npx tsc --noEmit` — exited `0`.
- `git status` — confirmed all new app/config files on `main` (untracked prior to commit).

#### Debugging Notes
- `localStorage` persistence uses key `hostel_expense_calculator_v1` in `src/lib/storage.ts`; corrupted JSON falls back to `EMPTY_APP_DATA`, and balances are always recomputed via `computeAllBalances` in `src/App.tsx`.
- All date comparisons (`computeFriendLedger`, `computeMonthlyComparison`, `diffDays`) assume `YYYY-MM-DD` local date strings; `today` is passed explicitly to pure functions so tests remain deterministic.
- In `AddExpenseScreen.tsx`, changing `Paid by` to a friend automatically adds that friend to `selectedParticipants` if not already selected, avoiding accidental 0-split entries.
- `vite.config.ts` sets Vitest `environment: "node"` and `include: ["src/**/*.test.ts"]`; if React component/DOM tests (`.test.tsx`) are added later, update `vite.config.ts` to include `.test.tsx` and configure `jsdom`.

### [v0.0.0-setup] - 2026-12-17 15:31 | Repository, CI/CD & Agent Change-Logging Setup

**Summary:** Initialized the Git repository on `main`, configured `.gitignore` and GitHub Actions CI/CD workflows, and established mandatory page-by-page change-logging rules and skills ahead of scaffolding the React/Vite/TypeScript application.

#### Changes by Page / Module
- **CI/CD & Repo** (`.git`, `.gitignore`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`)
  - Initialized local Git repository on branch `main` with remote `origin` set to `https://github.com/SiddharthAgrawal3008/Expense-Tracker.git` (pre-initial-commit state).
  - Created `.gitignore` covering `node_modules/`, `.pnp`, `.pnp.js`, `dist/`, `dist-ssr/`, `*.local`, `coverage/`, `.env` / `.env.local` / `.env.*.local`, OS/editor artifacts (`.DS_Store`, `Thumbs.db`, `.vscode/*` excluding `!.vscode/extensions.json`, `.idea/`, `*.suo`, `*.ntvs*`, `*.njsproj`, `*.sln`, `*.sw?`), and package-manager debug logs.
  - Created `.github/workflows/ci.yml` (`CI - Test & Build`, job `verify` on `ubuntu-latest`): triggers on `push` and `pull_request` to `main`; checks `package.json` existence (`check_pkg` step), sets up Node.js `20`, runs `npm ci` (or `npm install`), `npx tsc --noEmit` (if `tsconfig.json` exists), `npm test -- --run` (if `scripts.test` exists), `npm run build` (if `scripts.build` exists), and uploads `dist/` as artifact `dist-bundle-${{ github.sha }}` (14-day retention); prints a skip notice when `package.json` is absent.
  - Created `.github/workflows/release.yml` (`CD - Auto Version & Release`, job `release` on `ubuntu-latest`, `permissions: contents: write`): triggers on `push` to `main` (ignoring `**.md` and `.gitignore`) and `workflow_dispatch` (`bump`: `auto` | `patch` | `minor` | `major`); skips commits starting with `chore(release):`; when `package.json` exists, runs typecheck/test/build, computes semantic version bump from the latest commit message (`BREAKING CHANGE` / `^<type>(\(<scope>\))?!:` -> `major`, `^feat(\(<scope>\))?:` -> `minor`, else `patch`), runs `npm version "$BUMP" --no-git-tag-version`, commits `package.json` (and `package-lock.json` if present) with `chore(release): $TAG`, creates annotated tag `$TAG`, pushes `origin main --follow-tags`, and creates a GitHub Release via `gh release create "$TAG" --title "Expense Tracker $TAG" --generate-notes`.
- **Agent & Docs** (`AGENTS.md`, `.agents/skills/change-logger/SKILL.md`, `PROJECT_CHANGELOG.md`, `hostel-expense-calculator.md`)
  - Created `AGENTS.md` enforcing mandatory `PROJECT_CHANGELOG.md` updates after any task (organized by Page / Module without overwriting history) and Conventional Commits aligned with `release.yml`.
  - Created `.agents/skills/change-logger/SKILL.md` defining the `change-logger` workflow and required Markdown entry template (`Summary`, `Changes by Page / Module`, `Verification`, `Debugging Notes`).
  - Created `PROJECT_CHANGELOG.md` with the Page & Module Index and initial `v0.0.0-setup` log entry.
  - Product specification `hostel-expense-calculator.md` (Draft 2) is present at repository root defining the 5 app screens, pending WhatsApp alerts, calculation rules, data types, and test cases.

#### Verification
- `git status && git branch -vv && git remote -v` — exited `0`; confirmed `On branch main`, `No commits yet`, `origin` pointing to `https://github.com/SiddharthAgrawal3008/Expense-Tracker.git` (fetch/push), and untracked setup files (`.agents/`, `.github/`, `.gitignore`, `AGENTS.md`, `hostel-expense-calculator.md`).
- `git log -n 5 --oneline` — exited `128` (`fatal: your current branch 'main' does not have any commits yet`), expected prior to initial commit.
- `ls -la` — confirmed presence of `.agents/`, `.git/`, `.github/`, `.gitignore`, `AGENTS.md`, and `hostel-expense-calculator.md`; `package.json` is not yet created, so `npm test` / `npm run build` are not yet applicable.

#### Debugging Notes
- Both `.github/workflows/ci.yml` and `.github/workflows/release.yml` gate Node steps on `steps.check_pkg.outputs.exists == 'true'`, so pre-scaffold pushes will pass CI without failing on a missing `package.json`.
- `.github/workflows/release.yml` configures `paths-ignore: ["**.md", ".gitignore"]`; documentation-only or `.gitignore` updates pushed to `main` will not trigger an automated release.
- Once `package.json` is added, `release.yml` pushes release commits/tags back to `main` using `GITHUB_TOKEN`; GitHub repository settings must allow Actions `Read and write permissions` for tagging and `gh release create` to succeed.
