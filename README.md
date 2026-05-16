# Matchday Commerce Autopilot

A 4-hour hackathon demo that showcases Codex building a small, working Next.js vertical slice.

The app now has two demo surfaces:

- `/` is the public World Cup storefront for shoppers.
- `/admin` is the authenticated backend for campaign operators.

Users can sign up, log in, choose a favorite real World Cup team, check in to that team's real fixtures, create targeted matchday campaigns, persist them by tenant in SQLite, preview storefront changes, simulate deterministic promotion eligibility, and show a Codex/GitHub delivery workflow.

Auth is intentionally local and demo-focused:

- signup, login, and logout
- hashed passwords
- HTTP-only session cookie
- SQLite users, sessions, tenants, and campaigns
- merchandiser/viewer authorization enforced server-side

Tournament teams and fixtures are real static FIFA World Cup 2026 data imported into local source files. The app does not call a live sports API at runtime; simulated score state is local text parsed by the app. Promotion simulation is deterministic. Match result and final-whistle time remain explicit inputs. Money is stored and computed in minor units.

## Demo flow

1. Visit `/` to show the shopper-facing storefront.
2. Choose a favorite team and check in to one of that team's real World Cup fixtures.
3. Show team-relevant products and the deterministic public promotion checker.
4. Visit `/admin` and sign up or log in as a merchandiser.
5. Use the real team/match selectors and Codex Matchday Assistant to apply a suggested campaign.
6. Return to `/` and show the targeted campaign powering the fan storefront offer.
7. Use `/admin` with a viewer role to demonstrate read-only backend authorization.
8. Close with the GitHub PR, `@codex review`, local review-comment handling, automation story, and CI quality gate.

## Routes

- `/`: public storefront
- `/admin`: authenticated campaign backend
- `/api/auth/signup`: local demo signup
- `/api/auth/login`: local demo login
- `/api/auth/logout`: local demo logout
- `/api/session`: current session payload
- `/api/campaigns`: tenant-scoped campaign read/write API

## Local tournament data

- `src/lib/tournament-data.ts` contains the static FIFA World Cup 2026 team and fixture dataset.
- `src/lib/tournament.ts` exposes helpers for teams, fixtures, team schedules, and match lookup.
- `src/lib/match-scores.ts` parses local simulated score text for the Codex Matchday Assistant.
- Runtime storefront/admin flows read these local modules only. Do not add live sports API calls.

## Runtime

Use Node.js 22.5.0 or newer. The demo currently uses the built-in
`node:sqlite` module for local SQLite persistence, so older Node versions can
fail even though Next.js itself supports a broader Node range.

The default database is created at `data/matchday-demo.sqlite`. Set
`MATCHDAY_DB_PATH` to point at a different SQLite file.

## Scripts

```bash
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

The GitHub Actions `Quality gate` runs the same lint, typecheck, test, and build checks on pull requests to `main`.

## Stack

- Next.js App Router
- TypeScript
- SQLite through Node.js
- Tailwind CSS
- Vitest
- React Testing Library
