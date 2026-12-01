# Maintenance and Support Plan

## Ownership

| Area | Maintainer | Backup |
|---|---|---|
| Frontend (`client/`) | Evan Pethel | Luke Bird |
| Backend, database, auth (`server/`) | Luke Bird | Evan Pethel |
| Deployment, CI/CD, documentation | Evan Pethel | Luke Bird |

This is a two-person course project. Support is best-effort by the maintainers.

## Reporting problems

Open a GitHub Issue with the label `bug`: steps to reproduce, expected result, actual result, and the time it happened. Never paste real passwords, tokens or the database URL. A fix pull request links its issue and includes a test that would have caught the bug (see `CONTRIBUTING.md`).

| Severity | Examples | Target response |
|---|---|---|
| High | App down, login broken, data exposed | Same day |
| Medium | A feature fails but there is a workaround | Within a week |
| Low | Cosmetic issues, small improvements | Backlog (`docs/BACKLOG.md`) |

## Routine tasks

| Task | How often | How |
|---|---|---|
| Review dependency update PRs | Weekly | Dependabot opens them; merge when CI is green |
| Check `npm audit` | Monthly, and when Dependabot flags something | `npm audit` in `client/` and `server/`; track unresolved findings in `docs/RISKS.md` |
| Check the live app | Weekly | Open the public URL; `GET /api/health` should return `status: ok` |
| Re-run the full verification | Before each release | The manual checklist in `docs/QA.md` section 6 |
| Rotate secrets | Every 6 months, or immediately after a suspected leak | Change `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` in Render and redeploy (this logs everyone out) |

## Releases

1. Merge pull requests to `main`. CI must pass and one teammate must approve.
2. The CD workflow deploys automatically. It finishes when the live `/api/health` reports the merged commit.
3. For a release, update `docs/CHANGELOG.md`, tag the commit (`git tag -a vX.Y.Z -m "..."`, `git push origin vX.Y.Z`) and publish a GitHub Release.

## Monitoring

- The platform checks `/api/health` and restarts the container if it stops responding.
- A failed CD run emails the person who pushed. The deploy job fails if the live app does not report the new commit within 15 minutes.
- The version that is running is visible at `/api/health` (`commit`).
- There is no alerting beyond this (risk R14).

## Backups and data

- The demo data is reproducible: `npm run seed`, which also runs on every deploy.
- Real user data (accounts and new listings) lives only in the database. To make a backup:
  ```bash
  pg_dump "$DATABASE_URL" > lunchbox-backup.sql
  ```
  Restore with `psql "$DATABASE_URL" < lunchbox-backup.sql`.
- The free hosted database can expire (risk R1). Before it does, make a backup and either upgrade the plan or create a new database and set `DATABASE_URL`.

## Runbook: when something is wrong

**The deploy failed or the site shows an old version**
1. In GitHub, open Actions, then the failed **CD** run, and read which step failed.
2. If the deploy hook failed, check the `RENDER_DEPLOY_HOOK_URL` secret and re-run the workflow.
3. If the build failed, open the Render service's **Logs** tab.

**The site is down after a deploy: roll back**
1. In Render, open the service's **Events** tab and **Rollback** to the last good deploy, or
2. Revert the bad pull request on GitHub (`Revert` button on the merged PR) and merge the revert. CD redeploys.

**The app starts but the database fails**
- Check that `DATABASE_URL` is set and the database still exists (risk R1).
- A failed migration stops the container on purpose. Read the Render log for the Prisma error, fix the migration in a new PR, and redeploy. Never edit a migration that has already been applied.

**A secret was exposed**
1. Rotate it immediately (database password in Render, token secrets as above).
2. Redeploy.
3. Add a note to `docs/RISKS.md`.

**First visit is very slow**
- The free tier sleeps when idle. Wait about a minute for the service to wake.

## End of life

If the project is no longer maintained: publish a final release, archive the GitHub repository, take down the Render service and database, and keep the documentation in `docs/` as the record.
