---
name: change-logger
description: >-
  Documents every completed task and code change into PROJECT_CHANGELOG.md,
  organized by version and affected page/module for debugging. Run after every
  feature, fix, or configuration change.
---

# Change Logger Skill

Use this skill (or invoke the `change-logger` subagent) after finishing any task in the repository.

## Workflow

1. Inspect recent changes:
   - Run `git status`, `git diff`, and `git log -n 5 --oneline`.
   - Read modified or newly created files to verify exact file paths, component/function names, and state/`localStorage` changes.
2. Check current version in `package.json` (or `v0.0.0-setup` before scaffolding).
3. Update `PROJECT_CHANGELOG.md` at the repo root by inserting the newest entry at the top of the `## Change Log` section (preserving all previous entries).

## Required Entry Template

```markdown
### [vX.Y.Z] - YYYY-MM-DD HH:MM | <Short Task Title>

**Summary:** <What was done and why.>

#### Changes by Page / Module
- **<Page or Module Name>** (`path/to/file`)
  - <Exact symbol/component/workflow changed and what it does>
  - <State, props, localStorage key, or API impact>

#### Verification
- `<command>` — <observed result>

#### Debugging Notes
- <Where to look if an issue arises on these pages; assumptions or edge cases>
```
