# Matchday Commerce Autopilot

A 4-hour hackathon demo that showcases Codex building a small, working Next.js vertical slice.

The app now has two demo surfaces:

- `/` is the public World Cup storefront for shoppers.
- `/admin` is the authenticated backend for campaign operators.

Users can sign up, log in, create World Cup matchday campaigns, persist them by tenant in SQLite, preview storefront changes, simulate deterministic promotion eligibility, and show a Codex/GitHub delivery workflow.

Auth is intentionally local and demo-focused:

- signup, login, and logout
- hashed passwords
- HTTP-only session cookie
- SQLite users, sessions, tenants, and campaigns
- merchandiser/viewer authorization enforced server-side

Promotion simulation is deterministic. The app does not call a live sports API; match result and final-whistle time are explicit inputs. Money is stored and computed in minor units.

## Demo flow

1. Visit `/` to show the shopper-facing storefront.
2. Use the public basket, result, and final-whistle controls to show that no live sports API is involved.
3. Visit `/admin` and sign up as a merchandiser.
4. Create a matchday campaign.
5. Return to `/` and show the campaign powering the storefront offer.
6. Use `/admin` with a viewer role to demonstrate read-only backend authorization.
7. Close with the GitHub PR, `@codex review`, local review-comment handling, automation story, and CI quality gate.

## Routes

- `/`: public storefront
- `/admin`: authenticated campaign backend
- `/api/auth/signup`: local demo signup
- `/api/auth/login`: local demo login
- `/api/auth/logout`: local demo logout
- `/api/session`: current session payload
- `/api/campaigns`: tenant-scoped campaign read/write API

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
