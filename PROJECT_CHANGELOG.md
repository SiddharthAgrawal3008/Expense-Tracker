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
