# Quality Assurance Plan: Lunchbox Archive

This is the checklist the team (Evan Pethel, Luke Bird) uses to decide whether work is ready to merge and whether a milestone is ready to tag. Update it whenever the process changes.

## 1. Scope and Responsibilities

| Area | Primary owner | Reviewer |
|---|---|---|
| Frontend (`client/`) | Evan | Luke |
| Backend (`server/`) | Luke | Evan |
| Docs (`docs/`) | Whoever wrote the feature | The other person |

Every change is reviewed by the person who did not write it. No one merges their own PR without an approval.

## 2. Definition of Done (per feature)

A feature is done only when every box is checked.

- [ ] Meets the acceptance criteria in the user story (see `docs/BACKLOG.md`)
- [ ] Works end to end against the real backend and database, not mock data
- [ ] Unit tests added or updated for new logic
- [ ] Integration test added if the feature changes a main user flow
- [ ] Existing tests still pass
- [ ] Input validated on both the client and the server
- [ ] Error cases return a clear message (no hung requests, no raw stack traces)
- [ ] Authenticated endpoints verify the token; ownership is checked where relevant
- [ ] No secrets, `.env` files, or credentials committed
- [ ] Checked at phone, tablet, and desktop widths (see section 5)
- [ ] README or API contract updated if setup, endpoints, or behavior changed
- [ ] PR reviewed and approved by the other team member

## 3. Pull Request Checklist

Copy this into the PR description.

**Author:**
- [ ] Branch is short-lived and named for the change (e.g. `add-auth-middleware`)
- [ ] Commits have clear messages
- [ ] Tests pass locally (`npm test` in `server/` and `client/`)
- [ ] The app starts and the Milestone 1 flow still works
- [ ] PR description says what changed and how to verify it

**Reviewer:**
- [ ] Read the diff, not just the description
- [ ] Ran the branch locally for anything user-facing
- [ ] Checked for security issues (missing auth checks, trusting client input, logged secrets)
- [ ] Checked that new logic has tests
- [ ] Left comments on anything unclear, even if approving
- [ ] Approved only when the Definition of Done is met

Merge with **squash and merge** after one approval.

## 4. Test Layers

| Layer | Tool | What it covers | Run with |
|---|---|---|---|
| Unit (backend) | Not yet implemented | Planned: validation helpers and services with a mocked repository (risk R7) | n/a |
| Unit (frontend) | Vitest | `useListingFilters`, form validation, auth hook | `npm test` in `client/` |
| Integration (CI) | `server/test-security.js` against a real database | Migrations on an empty database, seed, then 10 attack and exposure checks | Runs in CI (`server` job); locally `node test-security.js` |
| Container smoke test | GitHub Actions `docker` job | Builds the production image, starts it with Postgres and checks `/api/health` | Runs in CI; locally `docker compose up --build` |
| Manual smoke | `server/test-manual.js` | Quick end-to-end check of every endpoint against a running server | `node test-manual.js` |
| Manual UI | Checklist in section 6 | Full user flows in the browser | By hand |
| Cross-viewport | Browser device mode | Layout and usability at three widths | See section 5 |

Integration tests must never run against the shared development database. Use a separate `TEST_DATABASE_URL`.

### Coverage target

- **Target (enforced in CI since Milestone 3):** the client build fails below 80% lines, 80% statements, 80% functions and 70% branches (`client/vite.config.js`). Server coverage is not measured because the server has no unit tests yet.
- **Why:** The services and validation hold the business rules that matter most (ownership, the atomic buy, input checks), so they get the strictest target. Route handlers and React components are mostly wiring and layout, so a lower overall number is reasonable there. Pure styling and config files are excluded.
- **Status:** Adopted. The thresholds above are enforced; actual numbers are recorded below and in `METRICS.md`.

| Date | Overall | Services/utils | Notes |
|---|---|---|---|
| 2026-11-02 (M2) | 93.7% lines | n/a (client only) | 68 client tests |
| 2026-11-30 (M3) | 94.5% lines, 93.3% branches | n/a (client only) | 69 client tests; thresholds enforced in CI |

## 5. Cross-Viewport Checklist

Test at these widths using Chrome DevTools device mode and save a screenshot of each page at each width in `docs/evidence/viewports/`.

| Width | Represents |
|---|---|
| 375px | Phone |
| 768px | Tablet |
| 1280px | Desktop |

For each width, check:
- [ ] Header and nav buttons are readable and not clipped or overlapping
- [ ] Login / register form is usable
- [ ] Browse page: filters wrap cleanly, cards do not overflow
- [ ] Create / edit listing form fits the screen and every field is reachable
- [ ] My Listings rows wrap cleanly with buttons still tappable
- [ ] No horizontal scrolling on any page

Record any failures as issues and link the fix.

## 6. Manual Verification Checklist (Milestone 1 flow)

Run this before every tag, with the server and client both running.

- [ ] Register a new account; duplicate username shows an error
- [ ] Log out and log in again; wrong password shows an error
- [ ] Create a listing with all fields; a blank field shows an error
- [ ] Listing appears in Browse
- [ ] Search box and each filter (age, condition, maker) narrow results correctly
- [ ] In a second browser window as a different user, buy the listing
- [ ] Listing disappears from Browse in both windows
- [ ] Sold listing shows as sold in the seller's My Listings
- [ ] Edit and delete one of your own listings
- [ ] Refresh the page; the session persists

## 7. Security Checklist

- [ ] Every create / edit / delete / buy endpoint requires a valid token
- [ ] `sellerId` comes from the verified token, never from the request body
- [ ] Only the owner can edit or delete a listing (others get 403)
- [ ] Passwords are hashed with bcrypt; never logged or returned (**checked automatically since Milestone 3**: `test-security.js` fails if register or login responses contain `passwordHash`. This item was signed off in M2 without a test and was wrong; see `SECURITY.md` section 3a)
- [ ] JWT secrets come from environment variables with no insecure fallback
- [ ] `.env` is gitignored; `.env.example` contains no real values
- [ ] Database credentials have not been pasted into chats, docs, or commits
- [ ] Concurrent buy attempts result in exactly one success and one 409
- [ ] Error responses do not leak stack traces or internals

Threat model and OWASP review live in `docs/SECURITY.md`.

## 8. Release Checklist (before tagging a milestone)

- [ ] All milestone deliverables met
- [ ] `main` is up to date and every PR is merged
- [ ] Fresh clone follows the README setup steps and the app starts
- [ ] Migrations and seed data run cleanly on an empty database
- [ ] CI is green on `main`; coverage recorded in section 4
- [ ] Live site `/api/health` shows the release commit
- [ ] Manual verification checklist (section 6) passes
- [ ] Cross-viewport checklist (section 5) done, evidence saved
- [ ] `CHANGELOG.md` updated
- [ ] Demo recording made
- [ ] Contribution statements written
- [ ] Tag created and pushed, and a GitHub Release created from it

```bash
git tag -a milestone-N -m "Milestone N: short description"
git push origin milestone-N
```

## 9. Test Accounts

Seed accounts (`seed_seller1`, `seed_seller2`, `seed_buyer`) are documented in the README. They are public demo accounts: never use a real password for them or for any account on the public site.

## 10. Bugs and Issues

- Track bugs as GitHub Issues with the label `bug`.
- Include steps to reproduce, expected result, and actual result.
- A fix PR links the issue and includes a test that would have caught the bug.

## 11. Milestone status

**Milestone 2 gaps carried into Milestone 3**
- Backend unit and integration tests: **not done**. Partly replaced by the migration, seed and security checks that CI runs against a real database; tracked as risk R7.
- Cross-viewport evidence and the My Purchases view: see "Known limitations" in the README for what is still missing.

**Milestone 3**
- CI runs on every pull request (lint, tests with coverage thresholds, build, migrations, seed, security checks, Docker build). `main` requires these checks and one approval.
- CD deploys `main` to Render after CI passes and verifies the live `/api/health` commit.
- Metrics: `METRICS.md`. Risks: `RISKS.md`. Maintenance: `MAINTENANCE.md`.
