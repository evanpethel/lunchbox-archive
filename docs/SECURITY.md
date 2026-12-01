# Security

Lunchbox Archive is a small marketplace where logged-in users list and buy vintage lunchboxes. This document covers the threat model, the OWASP Top 10 review, the security control implemented for Milestone 2 with before/after evidence, and the risks we know about but have not fixed.

Last updated: 2026-11-30 (Milestone 3 / v1.0). Milestone 3 added one new finding, the exposure of password hashes in API responses (section 3a), and closed the error-text gaps on the auth routes and the global error handler.

## 1. System and assets

```
Browser (React) --HTTP/JSON, Bearer token--> Express API --Prisma--> PostgreSQL
```

| Asset | Why it matters |
|---|---|
| User accounts and password hashes | Identity; a leak enables account takeover |
| Access and refresh tokens (JWTs) | Possession is proof of identity |
| Token signing secrets | Anyone holding them can mint tokens for any user |
| Listings (title, price, photo, seller) | Sellers must be the only ones who can change them |
| Purchase state (`status`, `soldTo`) | One item must be sold to exactly one buyer |
| Database connection string | Full read and write access to all data |

**Trust boundaries**
1. Browser to API. Everything in the request, including body fields, headers and ids, is attacker-controlled. Only a verified token identifies the user.
2. API to database. The database is trusted only to the extent that the connection string stays secret.
3. Repository to the public internet. Anything committed to Git must be assumed public.

**Actors**
- Anonymous visitor: can browse and search.
- Authenticated user: can create listings, edit and delete their own, and buy.
- Malicious authenticated user: tries to act on other users' listings or impersonate them.
- External attacker: no account; tries forged tokens, guessed passwords, injection, or secrets from the repository.

## 2. Threat model (STRIDE)

| Threat | Example | Mitigation | Status |
|---|---|---|---|
| **Spoofing**: act as another user | Forged or unsigned token; sending another user's `sellerId` | Tokens verified with a secret; HS256 pinned so a token cannot choose its own algorithm; owner and buyer always come from the verified token, never the request body | Fixed in M2 |
| Spoofing: guess a password | Repeated login attempts | Passwords stored as bcrypt hashes | **Open**: no rate limiting or lockout (risk R5) |
| Spoofing: run with known secrets | Server signs tokens with a public default secret | Server refuses to start if the secrets are missing; defaults removed | Fixed in M2 |
| **Tampering**: change another user's listing | `PUT` or `DELETE` on a listing you do not own | Ownership check in the service layer returns 403 | Fixed in M2 |
| Tampering: buy an item twice | Two simultaneous buy requests | Single conditional update (`WHERE status = 'listed'`); only one request can match | Fixed in M1, kept in M2 |
| Tampering: SQL injection | Malicious text in a search, title or id | Prisma builds parameterised queries; repositories use no raw SQL | Mitigated |
| **Repudiation**: deny an action | A user denies buying or deleting | Purchases record the buyer in `soldTo` | **Partial**: no audit log of edits and deletes |
| **Information disclosure**: leaked internals | Database error text in an API response | Listing routes, auth routes and the global error handler return generic messages and log details server-side only | Fixed (listing routes in M2; auth routes and global handler in M3) |
| Information disclosure: password hashes | Register and login responses included the whole user record, with `passwordHash` | Responses return only `{ id, username }` (`toPublicUser`); two checks in `test-security.js` | Fixed in M3 |
| Information disclosure: secrets in the repository | `.env` or the database URL committed | `.env` is git-ignored; `.env.example` holds placeholders only | Mitigated |
| Information disclosure: token theft | Script injected into the page reads `localStorage` | React escapes rendered text by default | **Accepted risk**: tokens live in `localStorage`, so any XSS would expose them |
| **Denial of service** | Flood of requests | Page size fixed at 10 on the server; JSON body size limited by Express defaults | **Open**: no rate limiting |
| **Elevation of privilege** | Ordinary user performs another user's action | Server-side authorization on every write route | Fixed in M2 |

**Out of scope for this project:** physical access, attacks on the hosting provider, social engineering, and payment security (there is no real payment flow).

## 3. Security control implemented in Milestone 2

**Authentication and ownership enforcement on the API.**

Before, the server trusted whatever the client sent. Anyone could call create, edit, delete or buy without logging in, change another user's listing, or create a listing as another user by putting that user's id in the body.

Now:
- `requireAuth` middleware (`server/src/middleware/auth.js`) requires `Authorization: Bearer <token>` on create, edit, delete and buy. A missing, malformed, forged or expired token gets **401**.
- Edit and delete load the listing and compare its `sellerId` to the caller. If they differ, the response is **403**. A nonexistent listing gets **404**.
- `sellerId` and `buyerId` are taken from `req.user`, which comes from the verified token. Any `sellerId` in the request body is ignored.
- `token.service.js` refuses to start without `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`, and pins HS256 when signing and verifying.
- Unexpected errors on listing routes return a generic `500 INTERNAL_ERROR`.
- The client logs the user out when the server answers 401, and no longer sends `sellerId`.

### Before and after evidence

The script `server/test-security.js` attempts each attack and prints whether the app is secure or vulnerable. Raw output is saved in `docs/evidence/security/`.

| Check (from `test-security.js`) | Before (`before.txt`) | After (`after.txt`) |
|---|---|---|
| Create, edit, delete and buy with **no token** (4 checks) | Vulnerable: accepted | Secure: rejected with 401 |
| Edit with a **forged token** | Vulnerable: accepted | Secure: rejected with 401 |
| **Non-owner edit** of another user's listing | Vulnerable: accepted; the title was changed to "HACKED by bob" | Secure: rejected with 403, listing unchanged |
| **Non-owner delete** of another user's listing | Vulnerable: accepted | Secure: rejected with 403, listing still exists |
| Create a listing with another user's `sellerId` in the body | Vulnerable: accepted; listing created under the spoofed user | Secure: owner comes from the token, not the request body |
| Controls: owner edits and deletes their own listing | Pass (200, 204) | Pass (200, 204) |
| **Result** | **0 secure, 8 vulnerable** | **8 secure, 0 vulnerable** |

The two controls show the fix does not break legitimate use: owners can still edit and delete their own listings.

## 3a. Finding and fix in Milestone 3: password hashes in API responses

While adding checks for the deployment pipeline, we extended `server/test-security.js` with a "Data exposure" section. It found that `POST /api/auth/register` and `POST /api/auth/login` returned the full user record, **including `passwordHash`**, to the caller. A bcrypt hash is slow to crack, but it should never leave the server: it lets an attacker try guesses offline with no rate limit.

This was missed in Milestone 2. The QA checklist (section 7 of `QA.md`) lists "passwords ... never returned", but no test actually checked it, so the item was not verified. The new checks close that gap.

Fix: `toPublicUser(user)` in `auth.service.js` returns only `{ id, username }`, and register and login both use it.

| Check | Before (`before-m3.txt`) | After (`after-m3.txt`) |
|---|---|---|
| Register response contains no `passwordHash` | Vulnerable | Secure |
| Login response contains no `passwordHash` | Vulnerable | Secure |
| The eight Milestone 2 checks | 8 secure | 8 secure |
| **Result** | **8 secure, 2 vulnerable** | **10 secure, 0 vulnerable** |

The same script now runs in CI on every pull request, so this regression cannot return unnoticed.

### How to observe the control

With the server running:

```
cd server
node test-security.js
```

Expected: `10 secure, 0 vulnerable`.

Or by hand:

```
# No token: expect 401
curl -i -X POST http://localhost:5000/api/listings \
  -H "Content-Type: application/json" -d '{"title":"x","price":1}'

# Log in as seed_seller1 and copy the accessToken from the response
curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"seed_seller1","password":"password123"}'

# Try to edit a listing that belongs to seed_seller2 (get an id from GET /api/listings): expect 403
curl -i -X PUT http://localhost:5000/api/listings/<LISTING_ID> \
  -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" \
  -d '{"title":"hijacked"}'
```

In the browser: log in, then run `localStorage.setItem("accessToken", "garbage")` in the console and try to create a listing. You are returned to the login screen with "Your session expired."

## 4. OWASP Top 10:2025 review

Categories follow [OWASP Top 10:2025](https://owasp.org/Top10/2025/).

| # | Category | Finding in this app | Status |
|---|---|---|---|
| A01 | Broken Access Control | The main vulnerability found. Write routes had no authentication and no ownership check. Fixed by the control in section 3. | **Fixed** |
| A02 | Security Misconfiguration | Insecure default signing secrets removed. In Milestone 3 the auth routes and the global error handler were changed to return generic messages, and the production container returns JSON 404s for unknown `/api` paths. Secrets are set in Render and GitHub, not in the repository. No security headers (for example `helmet`) are set yet. | Mostly fixed; security headers **open** |
| A03 | Software Supply Chain Failures | Dependencies come from the npm registry with lockfiles. `npm audit` (unchanged between 2026-11-02 and 2026-11-30): `client/` reports 6 moderate findings, all in development tooling (`eslint` and its plugins, through a `minimatch` denial-of-service advisory); nothing in `react` or `react-dom`, the code that ships to the browser. `server/` reports 6 (3 moderate, 2 high, 1 critical), all reached through `bcrypt` -> `@mapbox/node-pre-gyp` -> `tar`, which runs when the native bcrypt binary is installed, not while handling requests. The suggested fix is a breaking upgrade to bcrypt 6, which has not been tested with this app. | Reviewed; upgrade planned, risk **accepted**, tracked as R4 in `docs/RISKS.md`; Dependabot now opens weekly update PRs |
| A04 | Cryptographic Failures | Passwords are stored as bcrypt hashes. Tokens are signed with secrets from the environment. TLS is not enforced in local development. The production site is served over HTTPS by Render. | Mitigated |
| A05 | Injection | All database access goes through Prisma's parameterised API. React escapes rendered text. The listing photo URL is only used as an image source and is not validated. | Mitigated |
| A06 | Insecure Design | Authorization is enforced in the service layer, not only in the UI. The atomic buy prevents double sales. No rate limiting or abuse controls. | Mostly mitigated; rate limiting **open** |
| A07 | Authentication Failures | Short-lived access tokens (15 minutes), signature verified, algorithm pinned. Gaps: no login rate limiting, tokens cannot be revoked before they expire, no refresh endpoint is used, tokens stored in `localStorage`. | Partly mitigated; gaps **documented** |
| A08 | Software or Data Integrity Failures | Token integrity is verified on every request. No auto-update or untrusted deserialisation. As of Milestone 3, every pull request runs lint, tests, the security checks and a Docker build in CI, and deploys only run from `main` after CI passes. | Low risk |
| A09 | Security Logging and Alerting Failures | Unexpected errors are logged with `console.error`. There is no audit log and no alerting. | **Open** (accepted for this project's scale) |
| A10 | Mishandling of Exceptional Conditions | Missing secrets stop startup instead of falling back. Listing routes return generic errors. The auth routes and global handler now return generic errors too, with details logged server-side. | **Fixed** in M3 |

## 5. Known gaps and planned work

1. ~~Replace `err.message` in the auth routes and the global error handler~~ Done in Milestone 3.
2. Upgrade `bcrypt` to v6 and the `eslint` packages, re-run the tests, and clear the `npm audit` findings listed under A03.
3. Add login rate limiting (A07, A06).
4. Add basic security headers with `helmet` (A02).
5. Consider httpOnly cookies instead of `localStorage` for tokens (A07). This is a larger change and is accepted as a risk for now.
6. Confirm the registration password rules and that login errors do not reveal whether a username exists (A07). Login input validation was added in M3, but username enumeration has not been tested.

The full risk register, with owners, is in [RISKS.md](RISKS.md).

## 6. Reporting a problem

Open a GitHub issue with steps to reproduce. Do not include real secrets or tokens in the issue.
