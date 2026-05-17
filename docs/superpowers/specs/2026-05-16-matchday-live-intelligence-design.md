# Matchday Live Intelligence Design

## Goal

Build Matchday Live Intelligence: a deterministic, broadcast-style live match HUD where two Codex-style agents react in parallel to a simulated football event stream.

The feature must make `/matchday/live/[matchId]` and `/admin/live/[matchId]` feel like the same live product. The fan route renders shared fan-facing intelligence. The merchant route renders the same HUD with merchant-only proposal review controls and transparency telemetry added.

No live sports APIs are introduced. All football events, historical context, match scores, and agent inputs are local, static, deterministic, and derived from `src/lib/tournament-data.ts`.

## Approved Direction

Use a hybrid v1: deterministic match state plus real Codex App Server turns:

- Deterministic match-event streams, reducers, replay clock, fan insight producer, and merchant proposal producer are the source of truth.
- Real Codex App Server turns run in v1 for both the fan agent and merchant agent, using the pattern already wired through `src/lib/codex-app-server.ts`, `src/lib/codex-studio-runner.ts`, and `src/app/components/admin/merchant-ai-workspace.tsx`.
- The SDK turns are bounded to meaningful match beats such as kickoff, shots, goals, cards, substitutions, half-time, and late probability swings rather than every raw event.
- The UI renders live turn status, streamed partial text, structured fan insights, structured merchant proposals, tool-call style transparency, and deterministic fallback behavior.
- Deterministic producers remain the guardrail: if App Server is slow, unavailable, or returns unusable structure, the HUD continues from local state and clearly labels fallback output.

This makes agentic capability central to the live experience without making the scoreboard, replay clock, or campaign authorization depend on model latency. It also avoids the current `runCodexStudio` failure mode, where App Server failure throws after building a fallback, from affecting live replay.

The practical split is:

- deterministic reducer: owns facts, score, clock, stats, event tick, and replay sync
- Codex fan agent: turns those facts into streamed prediction, rationale, and tournament-impact interpretation
- Codex merchant agent: turns those facts into streamed proposal reasoning and structured draft candidates
- deterministic fallback: produces safe local output when a Codex turn cannot complete within the live beat budget

## Fixtures And Coverage

The live coverage registry should include:

- England v Croatia as the headline fixture: `400021507`.
- Three additional opener fixtures selected from `src/lib/tournament-data.ts`.
- In this data set, "opener" means the first `First Stage` fixture for a selected themed team.
- Additional fixtures intentionally exclude more England coverage so the headline fixture stays distinctive.
- Additional fixtures must involve teams with hardcoded themes in `src/lib/team-themes.ts`: `USA`, `ESP`, `FRA`, `GER`, `BRA`, `ARG`, or `NED`.
- Coverage metadata should live in one registry so fixture cards, routes, tests, and stream loaders agree about which matches have live coverage.

Initial coverage should be:

- `400021507`: England v Croatia, headline.
- `400021458`: USA v Paraguay, earliest host/themed opener.
- `400021456`: Brazil v Morocco, high-recognition themed opener.
- `400021464`: Germany v Curaçao, early themed opener.

Good future alternates are Netherlands v Japan (`400021470`), Spain v Cabo Verde (`400021482`), France v Senegal (`400021490`), and Argentina v Algeria (`400021496`).

Fixtures without coverage stay visible but non-interactive for live replay, with a clear "No live coverage" affordance.

## Event Data Generation

Do not hand-author event streams.

Create a deterministic generator that can produce StatsBomb-shaped open-data event JSON for any supported fixture:

- Generator location: `scripts/generate-match-events.mjs` or a TypeScript equivalent if the repo already has a preferred script pattern.
- Static output location: `src/lib/match-events/`.
- Output one event file per covered fixture, plus a context file or co-located context block.
- Use a fixture seed derived from `sha256(match.id|homeTeamCode|awayTeamCode|kickoffUtc|generatorVersion)`.
- Never use `Math.random`, `Date.now`, locale-dependent sorting, or filesystem traversal order in generation.
- Keep the generator deterministic: same fixture and seed always produce byte-stable JSON.
- Make the generator reusable so more fixtures can be added by updating the coverage registry and rerunning the script.
- Commit formatted JSON for reviewability.
- Commit a generated manifest containing `matchId`, `seed`, `fixtureHash`, `generatorVersion`, event count, and scoreline. Do not include wall-clock generated timestamps.

Each generated match stream should contain 300-500 events and cover:

- first half, half-time beat, second half, and stoppage time
- passes, carries, pressures, duels, fouls, shots, cards, substitutions, corners, free kicks, throw-ins, and goal kicks
- StatsBomb-like event fields: `id`, `index`, `type`, `minute`, `second`, `period`, `timestamp`, `team`, `player`, `location`, `pass`, `carry`, `shot`, and event-specific metadata
- shot xG stored consistently as `shot.statsbomb_xg`; avoid a separate top-level `xg`
- locations on a 120 x 80 pitch
- deterministic score events for every covered fixture, including 0-0 when the seed calls for it
- goal events that align with shots, scoreline, xG, and reducer state

Historical context sits alongside each stream:

- team tournament averages
- last head-to-head
- top scorers
- recent form
- group/tournament impact notes

The generator should use real fixture/team names and IDs from `src/lib/tournament-data.ts`, but demo-safe synthetic players, historical context, and match events. It must not invent teams, fixtures, dates, or kickoff times outside the static fixture data. Synthetic historical context should be seed-derived and clearly treated as local demo context.

Croatia does not currently have a hardcoded theme. England v Croatia should use the England theme as the primary team color treatment plus a neutral away treatment for Croatia unless a future implementation explicitly adds a CRO theme.

## Domain Model

Add a focused live-match domain under `src/lib/matchday-live/`:

- `coverage.ts`: covered fixture registry, fixture lookup, and route/navigation helpers.
- `schema.ts`: event and context TypeScript types plus runtime validation helpers for generated JSON.
- `loader.ts`: load a stream/context by `matchId`, validate it, and return a typed package.
- `reducer.ts`: fold events into match state.
- `replay-clock.ts`: derive current replay position from fixture seed, kickoff/start anchor, compressed clock rate, and current client time.
- `fan-agent.ts`: deterministic fan insight producer.
- `merchant-agent.ts`: deterministic merchant proposal producer.
- `codex-live-agents.ts`: fan and merchant Codex App Server turn wrappers, prompt builders, output schemas, timeouts, and artifact parsing.
- `agent-orchestrator.ts`: runs fan and merchant producers from the same tick, starts eligible Codex turns concurrently, merges streamed chunks with deterministic fallback, and exposes proposal queue entries plus transparency events.
- `campaign-drafts.ts`: maps approved merchant proposals into existing campaign draft input.

The reducer owns the canonical live state:

- scoreline
- clock, period, half-time state, and stoppage
- possession split
- momentum indicator
- recent event locations
- heatmap bins
- attacking-third shot highlights
- timeline ribbon events
- tackles, shots, shots on target, xG, cards, pass accuracy
- comparisons against tournament averages and last H2H context

Every panel consumes this one reduced state for a given event tick.

The reducer may keep `home` and `away` as internal keys because the fixture data uses those fields. Broadcast-facing text derived from reducer state should use team names or neutral primary/secondary framing. Do not render labels like "Home pressure" or "Away pressure" in the live HUD.

## Replay Clock

Replay is client-side and deterministic.

Use a compressed clock of about one real second to 30 match seconds. Replay position is derived from a shared anchor rather than an independent local timer:

- fixture seed and match ID identify the replay
- a stable match start anchor is derived from fixture metadata or an explicit coverage `replayStartedAt` value
- current event tick is computed from `Date.now()`, the anchor, and the compression rate
- fan and merchant tabs opened on the same match resolve to the same event index within normal timing tolerance

The hook should use local animation or interval updates only to re-render. It must not own replay truth.

Add a pure function:

- `deriveReplayTick({ nowMs, replayStartedAtMs, compressionRate, events })`

`useReplayClock` wraps that function and subscribes the UI to updates. Hook-local elapsed timers are not allowed to determine canonical tick position.

## Agent Behavior

The fan agent and merchant agent are producers, not page designs.

The fan agent emits:

- rolling stats
- comparisons versus tournament average and last H2H
- W/D/L probability
- predicted final score
- short rationale streamed token-by-token
- tournament-impact callouts

The Codex fan turn receives only the current reduced match state, recent events, fixture metadata, and local historical context. It must not inspect files, call external sports APIs, or invent live facts. Its output schema should include probabilities, predicted score, rationale chunks or text, tournament-impact callouts, and cited local context labels.

The merchant agent emits:

- targeted promo proposal candidates based on live moments
- proposal confidence, trigger, audience segment, discount, basket threshold in minor units, duration, rationale, and draft status
- transparency events showing when the producer observed a moment, evaluated inventory/campaign fit, and produced a draft

The Codex merchant turn receives the same reduced match state plus tenant-safe product/campaign context. It must return structured proposal candidates only; it never receives authority to publish. Its output schema should include proposal ID seed material, trigger event, audience segment, discount, basket threshold in minor units, duration, product, target match/team, rationale, and approval copy.

The merchant agent never publishes. Approval creates a draft campaign only.

Concurrency should be visible and testable:

- fan and merchant producers process the same event tick in the same orchestrator cycle
- fan chunks and merchant proposals are produced from the same reduced state
- Codex fan and merchant turns are started concurrently for eligible beats, not sequentially
- merchant outputs are hidden from the fan route but are still generated for the merchant route
- transparency ticker on the merchant route shows both fan and merchant producer activity
- transparency events include unique IDs, event index, tick, source agent, timestamp label, and message; do not dedupe repeated labels the way the generic App Server helper currently does

Live beat budget:

- Agent turns should be bounded by a short timeout appropriate to the compressed replay.
- If a turn misses the beat, the orchestrator uses deterministic fallback for that beat and can surface the late Codex result as a later transparency event only if it still matches the current event context.
- The reducer never waits for agent output before advancing the match.

## Routes And Authorization

Add two App Router pages:

- `/matchday/live/[matchId]`
- `/admin/live/[matchId]`

Use the Next 16 App Router `params` promise pattern from `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md` and dynamic segment guidance.

Fan route:

- Auth.js-gated through `requireUser()`.
- Any authenticated user can view fan panels.
- Invalid or uncovered `matchId` returns `notFound()`.
- Renders `MatchdayLiveHud` with `role="fan"`.

Merchant route:

- Auth.js-gated through `requireAdmin()`.
- Enforces merchandiser role server-side.
- Invalid or uncovered `matchId` returns `notFound()`.
- Renders `MatchdayLiveHud` with `role="merchant"`.

## Campaign Draft Approval

Approval should create a draft in the existing campaign system through a live-specific endpoint.

Endpoint:

- `POST /api/matchday-live/[matchId]/proposals/[proposalId]/draft`
- `runtime = "nodejs"`
- await route `params` using the Next 16 pattern
- The endpoint uses Auth.js, `canAccessAdmin`, tenant checks, existing campaign validation, and `createCampaignRecord`.
- It validates covered `matchId`.
- It resolves the canonical proposal server-side by replaying or loading deterministic proposal state for the requested match/tick/proposal ID. The client must not be trusted to submit campaign fields.
- It maps through shared `proposalToCampaignDraftInput(...)` into `CreateCampaignInput`.
- Money remains in minor units.
- Status remains `draft`.
- Product names must resolve to an existing seed or tenant product before draft creation.
- Duplicate approval of the same deterministic `proposalId` should be idempotent. Prefer returning the existing draft if it can be identified; otherwise return `409` rather than creating duplicates.
- The response returns the created campaign and updated proposal status for the HUD:

```ts
{
  campaign,
  proposal: {
    id: proposalId,
    status: "drafted",
    campaignId: campaign.id,
  },
}
```

Response statuses should be `201` created, `401` unauthenticated, `403` fan/viewer/no tenant, `404` uncovered match or unknown proposal, `409` duplicate approval, and `400` invalid proposal mapping. Fan users and viewers must receive forbidden responses, and approvals must never auto-publish.

## Shared Live HUD

Create one reusable client component:

- `src/app/components/live/matchday-live-hud.tsx`

It accepts:

- `role: "fan" | "merchant"`
- validated live match package
- initial user/tenant context as needed
- optional initial campaign/proposal state

The layout is fixed:

- top bar on both routes: scoreline, clock, half/period, possession split, momentum indicator
- left column on both routes: animated SVG pitch using team colors from `StorefrontThemeProvider`, ball trail, heatmap, attacking-third shot flashes
- timeline ribbon directly beneath pitch with icons for goal, shot, card, sub, and set piece
- centre column on both routes: rolling stat tiles plus fan prediction/rationale card
- right column on merchant route only: proposal queue with approve/dismiss controls and status
- footer ticker on merchant route only: agent thoughts/tool-call transparency from both agents

Merchant-only additions are conditional regions inside the shared component. Do not create a separate merchant HUD implementation.

Suggested child boundaries:

- `LiveScoreBar`
- `LivePitch`
- `LiveTimeline`
- `LiveStatTileGrid`
- `FanPredictionPanel`
- `MerchantProposalQueue`
- `AgentTransparencyTicker`

These children all receive the same reduced state or orchestrator snapshot. None should load or reduce events independently.

Responsive behavior:

- narrow viewports stack columns
- pitch and timeline stay near the top
- merchant proposal and ticker sections appear below shared panels
- no 3D and no player avatars

## Navigation

Fixture surfaces consume coverage metadata:

- storefront fixture list links covered fixtures to `/matchday/live/[matchId]`
- admin fixture surfaces link covered fixtures to `/admin/live/[matchId]`
- uncovered fixtures render a non-interactive "No live coverage" state

The storefront `FixtureExplorer` should receive coverage summaries from its parent or a shared loader and pass explicit link/disabled props to `FixtureCard`. `FixtureCard` should not import live coverage directly. Admin campaign/fixture selectors should expose live-route affordances without changing campaign creation semantics.

## Styling Direction

Follow `.codex/skills/matchday-ui-ux/SKILL.md`:

- premium event-retail feel
- dense but breathable broadcast dashboard
- fan-facing panels expressive, merchant panels operational and precise
- no decorative nested card stacks
- no oversized marketing hero treatment
- accessible controls, status text, focus states, and responsive behavior

The skill must not override the shared-layout constraint.

## Testing Strategy

Use TDD for the behavior-heavy areas:

- generator output shape, event counts, determinism, pitch bounds, period/stoppage coverage
- coverage registry fixture selection from real tournament data
- reducer stats, scoreline, xG, cards, possession, pass accuracy, heatmap, timeline, and half-time break
- replay clock deterministic tick derivation
- agent orchestration concurrency and token/proposal outputs
- Codex live-agent prompt builders, output schema parsing, timeout fallback, and late-result handling with fake transports
- merchant proposal-to-campaign draft mapping
- live proposal endpoint auth, canonical proposal resolution, product validation, idempotency, and status codes
- auth/authorization for fan and merchant routes/endpoints
- navigation gating for covered and uncovered fixtures
- shared HUD rendering with fan-only and merchant-only regions

Use focused component tests for HUD behavior and route tests where current repo patterns support route handlers. Use browser verification after UI implementation for desktop and mobile widths.

## Cut Line

Do not build:

- live sports APIs
- nondeterministic promotion behavior
- separate fan and merchant HUD designs
- auto-publishing campaigns
- 3D pitch/player visualization
- official team marks, kits, player likenesses, or tournament branding
- hand-authored match streams

## Acceptance Criteria Mapping

- Static generated event JSON lives in `src/lib/match-events/`.
- Every generated stream has 300-500 StatsBomb-shaped events with deterministic historical context.
- England v Croatia is covered.
- Three additional themed-team opener fixtures are covered.
- Fan and merchant live routes exist and are Auth.js gated.
- Merchant live route enforces merchandiser access server-side.
- Fixture surfaces deep-link to role-appropriate live routes when coverage exists.
- Replay hook derives position from shared deterministic clock state.
- Fan and merchant producers process the same event tick.
- Fan and merchant Codex App Server turns run concurrently on eligible live beats in v1.
- Deterministic fallback keeps the HUD moving when a Codex turn misses the beat or fails.
- Fan outputs render on both routes.
- Merchant outputs render only on `/admin/live/[matchId]`.
- Merchant approvals create draft campaigns and never publish.
- `MatchdayLiveHud` is the single shared HUD component.
- HUD panels react from the same event tick.
- Layout is responsive and accessible.

## Explicit Deferrals

- Replay pause, scrub, and debug controls are deferred from v1. If added later, these are local UI overrides and do not change canonical tick derivation.
- Per-event App Server turns are deferred from v1. V1 runs turns on meaningful live beats to keep the experience agentic without spawning hundreds of model turns per replay.
