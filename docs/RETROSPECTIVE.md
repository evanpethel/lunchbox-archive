# Semester Retrospective: Lunchbox Archive

Authors: Evan Pethel and Luke Bird. Written for the Milestone 3 release (v1.0, 2026-11-30).

## What we built

A marketplace where collectors list, browse, search and buy vintage lunchboxes. React and Vite on the front, Express and Prisma on PostgreSQL behind it. Over the semester it went from a proposal (Milestone 0), to a working marketplace on a real database (Milestone 1), to an authenticated and tested one (Milestone 2), to a containerised, continuously tested and publicly deployed one (Milestone 3).

## Timeline

| Date | Milestone | What changed |
|---|---|---|
| 2026-09-03 | 0 | Proposal, repository, backlog, API sketch |
| 2026-10-02 | 1 | Auth, listings, atomic buy, search and filters, PostgreSQL with Prisma |
| 2026-11-02 | 2 | Token auth on every write route, ownership checks, frontend tests, QA plan, security review |
| 2026-11-30 | 3 | Docker, CI on every pull request, CD to Render, live site, metrics, risk register, maintenance plan |

## What went well

- **The layering held up.** Routes call services, services call repositories, and only repositories touch Prisma. When we added ownership checks, and later the purchases feature, each change landed in the right place and nothing else had to move.
- **The atomic buy.** One conditional database update (`WHERE status = 'listed'`) makes double sales impossible, and the race test showed exactly one of two simultaneous buyers succeeding.
- **Switching to pull requests with review.** Once we stopped committing to `main`, every change had a second pair of eyes. Reviews caught real problems, for example a broken frontend test that only reproduced on the other person's machine and a missing field that only appeared when the other person tried to create a listing.
- **Security evidence, not claims.** `test-security.js` turned "we think it's secure" into before and after output. In Milestone 3 the same script found a real defect that nobody had noticed (see below).
- **CI as a safety net.** CI runs lint, tests with coverage thresholds, migrations on an empty database, the security checks and a Docker build. It caught problems before they reached `main`, including client lint errors that would have blocked every pull request.

## What went wrong

- **Work arrived in bursts before deadlines.** The merge history shows four pull requests on the Milestone 1 deadline and eight on Milestone 2's. Big last-minute merges are where mistakes happen, and several of ours did (wrong tag placement, merge order, branches stacked on unmerged branches). Milestone 3 has the same shape. See `docs/METRICS.md`.
- **A security item was ticked without a test.** The Milestone 2 QA checklist said passwords were never returned by the API. Nothing checked it, and register and login returned `passwordHash`. We found it in Milestone 3 only because we wrote a check. Lesson: a checklist item is done when a test or a demonstrated step backs it, not when someone believes it.
- **Late discovery of environment problems.** `server/.env.example` was referenced in the README but missing from the repository. Tests passed on one machine and failed on the other because of different Node and `jsdom` versions. The first fresh-clone attempt would have caught both; we did it too late. Fixed: `.env.example` added, Node version pinned in `engines`, and a fresh-clone step added to the release checklist.
- **Frontend and backend changes were coupled.** When the client stopped sending `sellerId`, the old server failed. The server pull request had to merge first. We should have said "merge #N first" in the first description, not after the problem appeared.
- **A hosted-database surprise.** The free database we started with expired, and Render allows only one free database per account. Both cost time. Demo data is now reproducible (`SEED_ON_START`), and `docs/MAINTENANCE.md` explains backups.
- **Missing backend tests.** The server has no unit or integration tests. The CI security script and the migration check help, but they are not coverage. This is the largest quality gap in v1.0 (risk R7).
- **Docs drifting from the code.** `server/test-manual.js` was written before authentication and no longer works against the current server, yet the README still listed it as a test command.

## Technical decisions we would revisit

| Decision | What happened | What we would do next time |
|---|---|---|
| Prisma 5, then Prisma 7 mid-build | Needed for Node 24 support; moved connection config to `prisma.config.ts` and added a driver adapter | Pick the ORM version from the target Node version on day one |
| Tokens in `localStorage` | Simple and works, but any script injection could steal them | httpOnly cookies, with CSRF protection |
| Photo URLs, not uploads | Cheap, but links break and are not validated | File upload with size and type limits |
| Paginating the listing endpoint but filtering in the browser | Listings beyond the first page were missing from search until the client fetched every page | Filter and search on the server |
| One Docker image for API and client | Simple to deploy and test | Fine for this scale; split only if the client needs its own CDN |

## Working as a team

- Evan took the frontend, the CI/CD pipeline and deployment, and most documentation. Luke took the backend, schema, migrations and authentication. We reviewed each other's pull requests. Details are in `docs/CONTRIBUTIONS.md`.
- The review rule (one approval, squash merge, description with "How to verify") worked best when the verify steps were specific. Vague steps produced vague reviews.
- We communicated through emails and texts, which worked ok for the most part but was slightly awkward. Working in person or on a call likely would have promoted better communication, but was far harder to arrange.

## Using AI in the project

AI assistance was used for drafting documentation, test scaffolding, CI configuration and the Milestone 3 feature. 

Milestone 3 AI Feature Specifics:

In Milestone 3 we used AI to create the shopping cart feature. This feature  was created with the usage of Claude Sonnet 5.5. The steps in the workflow were as follows:

1. We uploaded a zip file containing the relevant files to the agent so that any code written would be done with proper context and less likely to contain errors.
2. We described the requested feature to the agent with added clarifications where a specific detail was unclear (For example, clarification that Shopping Carts should not persist in the database between sessions)
3. The agent was able to generate most of the feature correctly on the first try, but there were some issues that required manual correction.
4. The agent generated appropriate additions to the testing suite for the new Shopping Cart feature. The tests were initially flawed, but were fixed after the issues were pointed out.
5. Because the agent coud not run the tests, they were run locally and found to all pass. We also manually tested the fature to confirm that it functioned as envisioned. After confiming everything was correct, A pull request was opened and approved.


The main lessons:

- AI is fast at scaffolding and consistent with an existing codebase if it is shown the conventions. It also wrote confident documentation that was wrong (the "passwords never returned" claim, a wrong compatibility claim, a wrongly placed tag). Everything it produced still needed running, reading or testing.
- Asking it to run the checks, not only write the code, found real defects.
- It cannot see your machine. Environment problems (Node versions, network blocks to Docker Hub) only showed up when we ran things ourselves.

## Process measures

From `docs/METRICS.md`: client coverage rose from 93.7% to above 94% lines with thresholds now enforced; lint problems went from 11 to 0; the security script grew from 8 checks to 12; deployment frequency went from zero (no deployment existed) to one deploy per merge to `main`.

## What we would do with more time

1. Backend unit and integration tests, with coverage measured in CI.
2. Rate limiting on login and registration.
3. Security headers (`helmet`) and httpOnly cookies.
4. Photo upload.
5. Server-side search and filtering.

