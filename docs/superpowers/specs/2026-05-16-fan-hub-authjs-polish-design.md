# Fan Hub, Auth.js, and Premium Polish Design

## Goal

Evolve Matchday Commerce Autopilot from a narrow admin-backed demo into a premium fan-facing World Cup companion with contextual commerce, while replacing the custom demo authentication layer with one Auth.js-based system.

## Approved Direction

The storefront should combine the strongest parts of the earlier A and C concepts:

- **A. Matchday Command Center:** favorite team, selected match, promotion context, and products centered around the fan's matchday.
- **C. Tournament Companion:** real fixtures, groups, team browsing, venue/time context, and upcoming matches are first-class content.

The user clarified that the top-level navigation must live at the very top of the screen. The main area should behave like a football dashboard, with commerce and promotions sprinkled into moments where they are relevant.

## Storefront Structure

The public storefront remains available to anonymous users. It should have a top header with these primary navigation modes:

- `My Matchday`
- `Groups`
- `Fixtures`
- `Shop`

The dashboard main area should answer fan questions before trying to sell:

- Who is my favorite team playing?
- When is kickoff in my local time and the venue time?
- What group are they in?
- What matches are coming up?
- Which other matches am I following?
- What products or promotions are relevant to this team, opponent, venue, or match state?

Commercial modules should appear as contextual inserts:

- a compact active offer card beside or after the relevant fixture
- a team product rail
- an opponent/rivalry product rail
- final-whistle or watch-party promotional moments tied to the selected match

## Auth Direction

Replace the current custom demo auth API/session plumbing with Auth.js as the single authentication system.

Use:

- Auth.js/NextAuth route handlers for Next App Router.
- Credentials provider for local email/password login.
- Local SQLite for user/profile/preference persistence.
- Secure password hashing in the app's user store, because Credentials does not store users or hash passwords automatically.
- JWT/session callbacks to expose only safe public fields needed by the UI.
- Server-side authorization helpers for `requireUser`, `requireAdmin`, and fan profile writes.

Do not introduce Prisma or Drizzle solely for this slice. There is no migration requirement because this is still local development. Fix forward by replacing the demo auth tables/API shape as needed.

New signups default to role `fan`. Admin/merchandiser users get an `Admin` option in the user dropdown. Ordinary fans can never access `/admin`.

## Preference Model

Anonymous users can browse the storefront and set temporary preferences in `localStorage`:

- favorite team
- followed matches
- selected match/check-in context

After signup or login, the app should migrate those temporary preferences into the signed-in fan profile without making the user re-enter them. Once signed in, preferences persist in SQLite and drive recommendations.

## Football Jobs To Be Done

The fan-facing UI should prioritize these jobs:

- **Plan my matchday:** find my team's next match, local kickoff, venue, opponent, and group context.
- **Track the tournament:** browse groups and upcoming fixtures, not only my favorite team.
- **Follow extra matches:** save matches I care about, including rivals, host-city games, and knockout fixtures.
- **Feel represented:** see team-relevant visual treatment and products.
- **Act at the right moment:** understand which offer applies now, at final whistle, or for a watch party.

## Polish Direction

Use the repo-local `.codex/skills/matchday-ui-ux/SKILL.md` and existing frontend guidance for premium event-retail design. The visual feel should be brand-safe and World Cup-adjacent without using official FIFA marks, crests, kits, player likenesses, or licensed art.

Polish priorities:

- top navigation fixed to the page structure, not buried in the hero
- strong typographic hierarchy
- real dashboard density without feeling cramped
- accessible forms, selects, tabs, buttons, errors, and empty states
- responsive behavior for mobile and desktop
- compact, reusable cards and panels
- no nested decorative card layouts

## Theme Easter Egg

After base polish is working, add a restrained theme-by-favorite-team easter egg for the six product-image POC teams:

- USA
- England
- Spain
- France
- Germany
- Brazil

The theme should affect tokens such as accent color, active nav, subtle background motif, offer badge tone, and product highlights. It should not block readability or become a full page reskin.

## Product Images

Generate demo-safe product images for the six teams above. Images should use abstract national color cues, product photography style, fabric/retail detail, and matchday atmosphere.

Do not generate or use:

- official crests
- official kits
- official FIFA marks
- player likenesses
- sponsor logos

## Component Boundaries

Split large UI files into focused components as part of this slice. Candidate boundaries:

- `StorefrontShell`
- `TopNavigation`
- `UserMenu`
- `FavoriteTeamPicker`
- `MatchdayOverview`
- `GroupExplorer`
- `FixtureExplorer`
- `FixtureCard`
- `MarketplaceRail`
- `ProductCard`
- `PromoMomentCard`
- `AuthFormShell`
- `LoginForm`
- `RegisterForm`

Shared domain functions should stay outside React components.

## Cut Line

Do not build:

- live sports APIs
- checkout
- payments
- inventory
- official FIFA branding assets
- OAuth/social login
- a full Auth.js database adapter
- full theming for all 48 teams
- image generation for all products/teams
- production account recovery, email verification, MFA, or password reset

## Acceptance Criteria

- Storefront is public and polished.
- Top nav sits at the top and controls the main fan modes.
- Football content is the primary dashboard content.
- Commerce appears contextually within the fan flow.
- Auth.js replaces custom demo auth as the single auth system.
- Register/login pages exist.
- New users default to `fan`.
- Admin users see admin access in the user menu.
- Fans can save favorite team and followed matches to their profile.
- Anonymous preferences migrate after signup/login.
- Six-team theme easter egg is implemented after the base UI polish.
- Demo-safe product images exist for USA, England, Spain, France, Germany, and Brazil.
- Tests cover auth, authorization, preference persistence, preference migration, storefront rendering, and admin access.
