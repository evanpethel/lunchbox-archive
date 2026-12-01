# Final Contribution Statement

Project: Lunchbox Archive (CS 415/515). Release: v1.0, 2026-11-30.
Team: Evan Pethel (frontend lead), Luke Bird (backend lead).

### Evan Pethel
- **Frontend:** React and Vite client: authentication UI, listing browse, search and filters, create, edit and delete forms, buy flow, session-expiry handling, pagination handling, API integration, visual design.
- **Testing:** the frontend unit test suite (Vitest and React Testing Library) and coverage reporting.
- **Milestone 3 infrastructure:** Dockerfile and docker-compose, the Render Blueprint, GitHub Actions CI and CD, coverage thresholds, deployment to the public URL, and Dependabot.
- **Security and QA documentation:** the QA plan, security review and evidence, the metrics report, risk register and maintenance plan, the changelog and contributing guide, and the README.

### Luke Bird
- **Backend:** Express server, Prisma schema and migrations (including `soldTo`), the routes to services to repositories layering, the authentication service (JWT, bcrypt), and all listing endpoints.
- **Authorization:** the auth middleware, ownership checks and atomic purchase logic.
- **Milestone 3:** backend review of the infrastructure and error-handling changes, and the Cart feature.
- **Reviews:** reviewed and approved the frontend, security, infrastructure and documentation pull requests.

## Shared
- Project proposal, architecture decisions, backlog, and the move to a branch, pull request and squash-merge workflow.
- Both reviewed each other's pull requests; no one merged their own work without approval.
- Both are responsible for the retrospective and the final demonstration.

## Evidence

Commit and pull request authorship is in the repository history:

```bash
git shortlog -sn
git log --merges --format='%as %an %s'
```

At the end of Milestone 2 the history showed 46 commits on `main` (28 by Evan Pethel, 18 by Luke Bird) and 12 merged pull requests. The numbers are a rough indicator, not a measure of effort: they undercount reviews, pair debugging and documentation, and the split of commits does not equal the split of work. Pull requests from Milestone 3 are listed on GitHub under the repository's Pull requests tab.

## AI assistance

AI (Claude) assisted with drafting, test scaffolding, CI configuration and documentation.
