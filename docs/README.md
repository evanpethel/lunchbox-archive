# lunchbox-archive
Marketplace for collectors of vintage lunchboxes.

## Live app and release

| | |
|---|---|
| Public URL | **https://lunchbox-archive-np6b.onrender.com** |
| Release | **v1.0** (tag `v1.0`, same commit as tag `milestone-3`) |
| Exact source version | 3bc20653f1ad6e89e2037527b6b40ed6fdbb6b83 (`git rev-parse v1.0`). The live app reports the running commit at `/api/health` (`commit`) |
| Repository | https://github.com/evanpethel/lunchbox-archive |

The site runs on Render's free tier: the first request after a quiet period can take about a minute while the service wakes up. Log in with a demo account below.

## Demo accounts
| Username | Password | Role |
|---|---|---|
| seed_seller1 | password123 | Owns about half of the 15 seeded listings |
| seed_seller2 | password123 | Owns the other half |
| seed_buyer | password123 | Owns no listings; use it to buy |

These are public demo accounts. Do not use a real password on the site. The browse page should show 15 listings (fewer if some were bought).

# Purpose:
Provide marketplace tailored to collectors of vintage lunchboxes

# Setup/Installation:
Choose one of two ways to run it locally.

## Option A: Docker (one command)
Needs Docker Desktop.
```bash
docker compose up --build
```
Open http://localhost:5000. The app container applies the database migrations and loads the demo data on start. Stop with `Ctrl+C`; `docker compose down -v` also deletes the database.

## Option B: Without Docker
### Prerequisites:
- Node.js 22 or newer
- A PostgreSQL database (a local install, or a hosted one such as `npx create-db`). Never commit your connection string.

### Backend:
```bash
cd server
npm install
cp .env.example .env
```
Open `server/.env` and fill in:
- `DATABASE_URL` — your PostgreSQL connection string
- `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` — any two different random strings
- `PORT` — defaults to 5000

Create the tables, load the example data, and start the server:
```bash
npx prisma generate
npx prisma migrate deploy
npm run seed
npm start
```
Confirm the server is running:
```bash
curl http://localhost:5000/api/health
```
Running `npm run seed` again is safe: it resets the seed accounts' listings instead of duplicating them.

### Frontend:
```bash
cd client
npm install
npm run dev
```
Opens at http://localhost:5173. The Vite dev server proxies `/api/*` to the backend on port 5000.

## Environment configuration
| Variable | Where | Purpose |
|---|---|---|
| `DATABASE_URL` | server | PostgreSQL connection string |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` | server | Two different random strings; the server refuses to start without them |
| `PORT` | server | Defaults to 5000 |
| `SEED_ON_START` | Docker/Render | `true` loads the demo data every time the container starts |

`server/.env.example` lists them. In production they are set in Render, never in the repository.

## Database migrations and seed data
- Migrations are in `server/prisma/migrations/`. Apply them with `npx prisma migrate deploy` (the Docker entrypoint does this on start).
- `npm run seed` creates the three demo accounts and 15 listings, and is safe to repeat: it resets those accounts' listings.

## Automated tests
```bash
cd client && npm ci && npm run lint && npm run test:coverage   # 81 unit tests, coverage thresholds enforced
cd server && node test-security.js                              # 10 security checks, server must be running
```
All of the above also run in GitHub Actions on every pull request (see `.github/workflows/ci.yml`).

## Expected behavior
Visitors can browse, search and filter listings. Registered users can create, edit and delete their own listings, buy other users' listings, or add listings to a cart and check out; a bought listing disappears from Browse and shows as sold in the seller's My Listings. Requests that change data without a valid token get 401; changing someone else's listing gets 403.

## Known limitations
- No rate limiting on login, no backend unit tests, and tokens are stored in `localStorage` (see `docs/RISKS.md`).
- Listing photos are URLs, not uploads.
- There is no "My Purchases" view.
- The shopping cart is kept in memory only: it is emptied on refresh, logout or session expiry. Checkout buys each item with a separate request, and items another user bought first are reported as no longer available.
- `server/test-manual.js` was written before authentication was added and no longer runs against the current server; the CI security checks replace it.
- `npm audit` reports findings through `bcrypt` (server) and development tooling (client); accepted and tracked in `docs/RISKS.md`.
- Free-tier hosting: the service sleeps when idle, and the free database can expire (`docs/MAINTENANCE.md` explains how to back up and recover). Demo data is restored on every deploy.

## More documentation
`docs/CONTRIBUTING.md` (workflow, CI/CD), `docs/QA.md`, `docs/SECURITY.md`, `docs/METRICS.md`, `docs/RISKS.md`, `docs/MAINTENANCE.md`, `docs/CHANGELOG.md`, `docs/RETROSPECTIVE.md`, `docs/CONTRIBUTIONS.md`.

# Definition of Done
All errors are resolved, release documentation is written and edited, all milestone deliverables are met


# Milestone 1:
## Verification:
You can register a new account in step 1, or log in with a seeded test account instead.
1. Register a new account
2. Create a listing with all fields filled in
3. Browse and confirm the listing appears; try the search box and each filter dropdown
4. Open a second browser window/tab, log in as a different user, and buy the listing
5. Confirm the listing disappears from both windows' browse views and shows as sold under the original seller's "My Listings"
6. Edit and delete one of your own listings to confirm both work

A manual test script for this flow, `server/test-manual.js`, was written for Milestone 1 and predates authentication, so it no longer runs against the current server. Follow the steps above by hand instead.
## Contribution:
- Evan Pethel — Frontend development (React/Vite client, authentication UI, listing browse/search/filter, listing creation/edit/delete forms, buy flow, API integration), UX/visual design pass, API contract documentation, backend bug fixes and Prisma 7 migration/setup.
- Luke Bird — Backend development (Express server, Prisma schema design, repository/service/route layering, authentication service with JWT and bcrypt, listing endpoints)
## Requirement Changes:
- Auth token delivery — was an open question in the proposal; now resolved as Bearer JWT (access + refresh token pair) rather than cookie-based sessions
- New functional detail: listing creation currently accepts a photo URL rather than a file upload — file upload support was implicitly assumed in the original proposal's "photo" field but hasn't been built; this is now an explicit Milestone 2 item rather than an MVP requirement
## Design Changes:
- GET /listings response shape — changed from a flat array (as originally sketched) to paginated: { listings, page, hasMore }, for scalability as the listing count grows
- Data model refinements — Post.status is now a proper enum (listed/sold) rather than a loose string; sellerId is a real foreign-key relation to User, not just a bare field
- New identified security gap — sellerId on listing creation is currently taken from client-submitted request data rather than derived server-side from the verified auth token. This wasn't discussed in the original proposal and is now a tracked known issue for Milestone 2 (needs an auth middleware)
## Architecture Changes:
- ORM decided: Prisma (proposal only specified "PostgreSQL or MySQL" with an unspecified ORM)
- Prisma major-version change mid-build: started on Prisma 5, moved to Prisma 7 to get Node 24 compatibility — this introduced a structural change not anticipated in the original architecture: connection URLs now live in prisma.config.ts rather than schema.prisma, and PrismaClient requires an explicit database driver adapter (@prisma/adapter-pg) rather than connecting directly from a URL
- Database hosting decided: using a hosted Prisma Postgres instance (via npx create-db) rather than a local or self-managed Postgres install
- Repo structure formalized: client/, server/, docs/ at root; server/src/ contains routes/ → services/ → repositories/ → db/ layering (the nesting under src/ specifically wasn't in the original architecture diagram, which showed server/ flatly)
- Branching workflow formalized mid-project: moved from direct commits on main to short-lived feature branches + PR + squash-merge, matching what the proposal's Agile section always specified but wasn't initially followed

# Milestone 3 (v1.0):
## What was delivered
- Docker image and `docker-compose.yml`; one-command local run.
- CI on every pull request (lint, tests, coverage thresholds, build, migrations, seed, security checks, Docker build); `main` requires these checks and one approval.
- CD to Render after CI passes, verified through `/api/health`.
- Shopping cart feature (add to cart, total, remove, checkout), with a disclosed AI-assisted workflow: see `docs/RETROSPECTIVE.md`.
- Metrics report, risk register and maintenance plan.
- Semester retrospective, final contribution statement and demo script.
- Security fix: register and login no longer return `passwordHash` (found by new checks, evidence in `docs/evidence/security/`).
## Contribution
- Evan Pethel: frontend, Docker/CI/CD and deployment, documentation, frontend tests.
- Luke Bird: backend, database schema and migrations, authentication, the shopping cart feature, reviews of infrastructure changes.
- Both reviewed each other's pull requests.
