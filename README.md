# Matchday Commerce Autopilot

A 4-hour hackathon demo that showcases Codex building a small, working Next.js vertical slice.

The app lets a merchandiser create a World Cup matchday campaign, persist it by tenant, preview storefront changes, simulate promotion eligibility, and show a Codex/GitHub delivery workflow. Mock users cover the simple AuthN/AuthZ model:

- `Marta`: merchandiser for England Retail
- `Oliver`: viewer for England Retail
- `Nina`: merchandiser for Argentina Retail

Campaigns are stored in `localStorage` with tenant-scoped keys. Merchandisers can create campaigns; viewers can view tenant campaigns but cannot mutate them.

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
- Tailwind CSS
- Vitest
- React Testing Library
