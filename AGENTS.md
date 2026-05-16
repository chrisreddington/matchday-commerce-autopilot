<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Matchday Commerce Autopilot Guidance

- Use TDD for campaign rules, auth, persistence, and authorization changes.
- Keep auth local and demo-focused: signup, login, logout, HTTP-only session cookie, SQLite users/sessions, and server-side role checks. Do not add OAuth, password reset, MFA, or production identity providers.
- Enforce AuthZ on the server before campaign creation. UI-only hiding is not enough.
- Keep `/` as the public storefront and `/admin` as the authenticated backend control room.
- Store and compute all money in minor units. Convert to pounds only at the UI boundary.
- Treat match result and final-whistle time as explicit inputs. Do not call live sports APIs or add nondeterministic promotion behavior.
- Use the real static World Cup 2026 teams and fixtures in `src/lib/tournament-data.ts` for fan, schedule, team, and match behavior. Do not invent teams, fixtures, dates, kickoff times, or results.
- Keep simulated scores local and deterministic. If score state changes, update local score text/parsing tests rather than adding network calls.
- Read `.codex/skills/matchday-ui-ux/SKILL.md` before changing storefront/admin UI, product cards, campaign forms, favorite-team flows, or demo UX.
- Prefer readable code and small focused modules over clever abstractions.
