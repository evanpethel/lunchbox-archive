# Changelog

All notable changes to Lunchbox Archive are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/), and each release is a `milestone-N` Git tag.

## [Unreleased]

## [v1.0 / milestone-3]

Deployed release: containers, automated checks on every pull request, and a public site.

### Added
- `Dockerfile` (multi-stage build; one image serves the API and the built client), `docker-compose.yml` with PostgreSQL, and an entrypoint that runs migrations and optionally the seed on start.
- `render.yaml`, a Render Blueprint describing the web service and database.
- GitHub Actions CI on every pull request: client lint, tests with coverage thresholds and build; server migrations on an empty database, seed and security checks; Docker image build and smoke test.
- GitHub Actions CD: deploys `main` to Render and waits until `/api/health` reports the deployed commit.
- `/api/health` now reports the running commit.
- Dependabot configuration for weekly dependency updates.
- Two new security checks (password hash exposure); `test-security.js` now runs 10 checks.
- Coverage thresholds enforced in CI (80% lines, statements and functions, 70% branches).
- `docs/METRICS.md`, `docs/RISKS.md`, `docs/MAINTENANCE.md`.
- `server/.env.example` (the README referred to it but it was missing from the repository).

### Changed
- The server serves the built client, with a JSON 404 for unknown `/api` paths.
- Auth routes and the global error handler return generic error messages; login validates its input.
- Client lint errors fixed (11 problems down to 0) so lint can be enforced in CI.
- README, QA plan, security notes and contributing guide updated for deployment.

### Fixed
- **Register and login returned the user's `passwordHash`.** They now return only `id` and `username`. Found by the new security checks.

### Known limitations
- No rate limiting, no backend unit tests, tokens kept in `localStorage`. See `docs/RISKS.md`.

## [milestone-2]

### Added
- Frontend unit tests with Vitest and React Testing Library, covering hooks, forms, listing components, and `App`, with a coverage report (`npm test`, `npm run test:coverage`).
- Auth middleware (`requireAuth`) that verifies the Bearer token and sets `req.user` on every route that changes data.
- Ownership checks: only a listing's seller can edit or delete it (403 otherwise).
- `soldTo` column on listings, recording which user bought an item (migration `add-sold-to`).
- Session-expiry handling in the client: an expired or rejected token logs the user out with a "session expired" message.
- QA plan (`docs/QA.md`) with Definition of Done, reviewer checklists, and viewport checklist.
- Pull request template with a "How to verify" section.
- Seed script (`npm run seed`) with test accounts and 15 sample listings.
- Security evidence script (`server/test-security.js`) and captured before-fix results.
- `CONTRIBUTING.md` documenting branching, commit, review, and release conventions.

### Changed
- Create, edit, delete, and buy now require login. The seller and buyer come from the verified token, not the request body.
- The client no longer sends `sellerId` when creating a listing.
- The client loads every page of listings, so none are hidden from Browse, search, and filters.
- Token secrets are required at startup; the insecure development fallbacks were removed.
- Token signing and verification are pinned to HS256.
- Unexpected errors on listing routes return a generic 500 and no longer expose internal error text.

### Fixed
- Any user could edit, delete, or buy as another user, or create listings under another user's id. Eight cases found by `test-security.js` are now rejected.
- Listings beyond the first ten were missing from Browse and from filter options.

### Removed
- Unused `mockListings.js`.

## [milestone-1]

Working marketplace backed by a real database.

### Added
- Register and log in with hashed passwords and JWT access and refresh tokens.
- Create, browse, edit, and delete lunchbox listings.
- Buying a listing, done as one atomic update so two buyers cannot both succeed.
- Search by title and description, and filters for age, condition, and maker.
- Sold listings are hidden from Browse.
- React + Vite frontend connected to the Express API through a Vite proxy on `/api`.
- PostgreSQL database managed with Prisma 7.
- API contract (`docs/api-contract.md`), `server/.env.example`, and setup and verification steps in the README.
- Smoke test script (`server/test-manual.js`) covering the main API flows and the double-buy race.

## [milestone-0]

Project proposal and repository setup.

### Added
- Project proposal: problem, users, scope, requirements, and architecture.
- Shared repository with README and prioritised backlog.
- API shape for the core endpoints.
