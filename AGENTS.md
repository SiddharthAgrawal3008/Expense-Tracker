# Project Rules — Hostel Expense Calculator (`Expense-Tracker`)

## 1. Mandatory Change Logging (Debugging & Audit Trail)
After completing **any** task, feature, bugfix, refactor, or CI/CD update:
1. Update `PROJECT_CHANGELOG.md` (via the `change-logger` subagent, or directly following `.agents/skills/change-logger/SKILL.md` if subagents are unavailable).
2. Every entry **must** organize changes by affected **Page / Module** (`Home`, `Add Expense`, `Friend`, `Monthly Report`, `Settings`, `Calculation Engine`, `Storage / Data Model`, `CI/CD & Repo`, `Agent & Docs`) with exact file paths, symbol names, state/`localStorage` impact, verification results, and debugging notes.
3. Never overwrite or delete historical entries in `PROJECT_CHANGELOG.md`.

## 2. CI/CD & Version Control Convention
- Remote repository: `https://github.com/SiddharthAgrawal3008/Expense-Tracker.git` (`main` branch).
- Use **Conventional Commits** so `.github/workflows/release.yml` automatically computes semantic version bumps:
  - `feat:` or `feat(scope):` → minor bump (`0.X.0`)
  - `fix:`, `chore:`, `refactor:`, `test:`, `style:` → patch bump (`0.0.X`)
  - `BREAKING CHANGE` or `feat!:` → major bump (`X.0.0`)
- Never push directly without verifying `PROJECT_CHANGELOG.md` is updated and tests/build pass.
