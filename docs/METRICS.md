# Metrics Report

Measured on 2026-11-30 for the v1.0 release. Numbers come from commands anyone can re-run (listed at the bottom), not from estimates.

## 1. Coverage trend (client unit tests)

| Milestone | Date | Automated unit tests | Lines | Statements | Functions | Branches |
|---|---|---|---|---|---|---|
| 1 | 2026-10-02 | None (manual smoke script only) | not measured | not measured | not measured | not measured |
| 2 | 2026-11-02 | 68 tests | 93.7% | 93.0% | 98.0% | 92.2% |
| 3 | 2026-11-30 | 69 tests | **94.5%** | 93.4% | 98.1% | 93.3% |

- Coverage is measured with Vitest and the V8 provider (`npm run test:coverage` in `client/`).
- Since Milestone 3, CI **fails the build if coverage drops below** 80% lines, 80% statements, 80% functions or 70% branches (thresholds in `client/vite.config.js`). Every CI run also uploads the coverage report as an artifact and prints the percentages in the run summary, so the trend continues automatically from here.
- What the numbers do not cover: **the server has no unit tests, so its coverage is not measured.** The server is instead checked in CI by applying the migrations to an empty database, seeding it, starting the API and running 10 security checks against it (`server/test-security.js`). This is an integration-level check, not a coverage figure.
- Lowest-covered file: `App.jsx` at 86.3% of lines. The uncovered lines are network-failure messages for create, edit and delete.

## 2. Code-quality indicators

| Indicator | Before Milestone 3 | At v1.0 |
|---|---|---|
| ESLint problems in `client/` | 11 (9 errors, 2 warnings) | **0** |
| ESLint enforced in CI | No | Yes, a failing lint blocks the merge |
| Security checks passing (`test-security.js`) | 8 of 8 | 10 of 10 (two checks added for password-hash exposure, which found a real bug that is now fixed) |
| `npm audit` findings, `client/` | 6 moderate, all in development tooling (eslint) | same; not in code that ships to browsers |
| `npm audit` findings, `server/` | 6 (3 moderate, 2 high, 1 critical), all through `bcrypt` -> `tar` at install time | same; fix is a breaking `bcrypt` upgrade, tracked in `docs/RISKS.md` (R4) |
| Source lines (client / server) | 504 / 570 | see command below |
| Test lines (client) | 807 | see command below |

Reading the table honestly: lint and test health improved, and the new security checks found and fixed a real defect (the API was returning each user's password hash). The dependency findings are unchanged and accepted for now, with Dependabot now opening weekly update PRs.

The test-to-source ratio on the client is about 1.6 lines of test per line of code.

## 3. Deployment frequency

**Before Milestone 3 there was no deployment**: the project ran only on developer machines, so deployment frequency was zero.

From v1.0, every merge to `main` deploys automatically through the CD workflow (`.github/workflows/cd.yml`) after CI passes, and the live `/api/health` endpoint reports the commit that is running.

| Week of | Deployments to production | Notes |
|---|---|---|
| 2026-11-30 | (fill in from the command below) | First deployments: Render setup and v1.0 |

Get the number from GitHub (replace the date window as needed):

```bash
gh api "repos/evanpethel/lunchbox-archive/deployments?environment=production" --paginate \
  --jq '.[] | .created_at' | sort
```

Or open the repository's Actions tab, choose the **CD** workflow, and count the successful runs.

### Related: how often changes were integrated

Deployment frequency before Milestone 3 is zero, so this shows how work reached `main` instead (merged pull requests, from `git log --merges`):

| Date | Pull requests merged |
|---|---|
| 2026-09-30 to 2026-10-01 | 4 (Milestone 1 deadline) |
| 2026-11-02 | 8 (Milestone 2 deadline) |
| 2026-11-30 | Milestone 3 pull requests |

The pattern is bursts of merging right before each deadline, with nothing in between. That is a process weakness, not a strength, and it is discussed in the retrospective. CI gating makes big last-minute merges safer, but smaller, steadier merges would be better.

## 4. Other project facts

| Fact | Value |
|---|---|
| Commits on `main` at Milestone 2 | 46 (28 Evan Pethel, 18 Luke Bird) |
| Releases | `milestone-0`, `milestone-1`, `milestone-2`, then `v1.0` and `milestone-3` |
| CI jobs on every pull request | `client` (lint, tests, coverage, build), `server` (migrations, seed, security checks), `docker` (image build and smoke test) |

## 5. How to reproduce these numbers

```bash
# Coverage and lint (client)
cd client && npm ci && npm run lint && npm run test:coverage

# Security checks (server, with a database configured)
cd server && npx prisma migrate deploy && npm run seed && npm start   # then in another terminal:
node test-security.js

# Dependency findings
cd client && npm audit
cd ../server && npm audit

# Lines of code
git ls-files 'client/src/**' | grep -v test | xargs wc -l | tail -1

# History
git log --merges --format='%as %s'
git shortlog -sn
```
