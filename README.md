# Matchday Commerce Autopilot

A 4-hour hackathon demo that showcases Codex building a small, working Next.js vertical slice.

The app lets users sign up, log in, create World Cup matchday campaigns, persist them by tenant in SQLite, preview storefront changes, simulate deterministic promotion eligibility, and show a Codex/GitHub delivery workflow.

Auth is intentionally local and demo-focused:

- signup, login, and logout
- hashed passwords
- HTTP-only session cookie
- SQLite users, sessions, tenants, and campaigns
- merchandiser/viewer authorization enforced server-side

Promotion simulation is deterministic. The app does not call a live sports API; match result and final-whistle time are explicit inputs. Money is stored and computed in minor units.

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

## Stack

- Next.js App Router
- TypeScript
- SQLite through Node.js
- Tailwind CSS
- Vitest
- React Testing Library
