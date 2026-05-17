# Matchday Live Intelligence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Matchday Live Intelligence: shared fan/merchant live HUD routes powered by deterministic match-event replay and concurrent Codex App Server agent turns.

**Architecture:** Local generated StatsBomb-shaped JSON is loaded through a typed live-match domain. A pure reducer and replay clock own match facts and synchronization, while fan and merchant Codex App Server turns run concurrently on meaningful live beats and merge with deterministic fallback. Both routes render one shared `MatchdayLiveHud`; merchant-only proposal review and transparency panels are conditional regions inside that component.

**Tech Stack:** Next.js 16 App Router, React 19, Auth.js/NextAuth, SQLite via `better-sqlite3`, TypeScript, Vitest, Testing Library, Codex App Server over stdio, local generated JSON.

---

## Required Reading

- `AGENTS.md`
- `.codex/skills/matchday-ui-ux/SKILL.md`
- `.codex/skills/next16-local-guidance/SKILL.md`
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/dynamic-routes.md`
- `docs/superpowers/specs/2026-05-16-matchday-live-intelligence-design.md`
- `src/app/components/admin/merchant-ai-workspace.tsx`
- `src/lib/codex-app-server.ts`
- `src/lib/codex-studio-runner.ts`
- `src/lib/tournament.ts`
- `src/lib/team-themes.ts`
- `src/app/api/campaigns/route.ts`
- `src/lib/db.ts`

## Branch And Worktree Setup

- Use branch prefix `codex/`.
- Recommended branch: `codex/matchday-live-intelligence`.
- If executing with subagents, create isolated worktrees at execution time using `superpowers:using-git-worktrees`.
- Do not rewrite or revert the existing design commits.

## File Structure

Create:

- `scripts/generate-match-events.mjs`: deterministic event/context generator.
- `src/lib/match-events/manifest.json`: generated coverage manifest.
- `src/lib/match-events/400021507.json`: England v Croatia generated stream package.
- `src/lib/match-events/400021458.json`: USA v Paraguay generated stream package.
- `src/lib/match-events/400021456.json`: Brazil v Morocco generated stream package.
- `src/lib/match-events/400021464.json`: Germany v Curaçao generated stream package.
- `src/lib/matchday-live/coverage.ts`: coverage registry and link helpers.
- `src/lib/matchday-live/schema.ts`: event/context types and runtime validation.
- `src/lib/matchday-live/loader.ts`: typed stream loading.
- `src/lib/matchday-live/reducer.ts`: canonical match-state reducer.
- `src/lib/matchday-live/replay-clock.ts`: pure compressed clock derivation.
- `src/lib/matchday-live/fan-agent.ts`: deterministic fan fallback producer.
- `src/lib/matchday-live/merchant-agent.ts`: deterministic merchant fallback producer.
- `src/lib/matchday-live/codex-live-agents.ts`: Codex live turn prompts, schemas, parsing, timeout handling.
- `src/lib/matchday-live/agent-orchestrator.ts`: concurrent fan/merchant orchestration.
- `src/lib/matchday-live/campaign-drafts.ts`: proposal-to-campaign draft mapping.
- `src/app/components/live/matchday-live-hud.tsx`: shared HUD shell.
- `src/app/components/live/live-score-bar.tsx`: score/clock/possession/momentum.
- `src/app/components/live/live-pitch.tsx`: SVG pitch, trail, heatmap, shot flash.
- `src/app/components/live/live-timeline.tsx`: event ribbon.
- `src/app/components/live/live-stat-tile-grid.tsx`: rolling stat tiles.
- `src/app/components/live/fan-prediction-panel.tsx`: streamed fan insight.
- `src/app/components/live/merchant-proposal-queue.tsx`: merchant-only proposal review.
- `src/app/components/live/agent-transparency-ticker.tsx`: merchant-only transparency footer.
- `src/app/components/live/use-replay-clock.ts`: client hook around pure replay function.
- `src/app/matchday/live/[matchId]/page.tsx`: fan live route.
- `src/app/admin/live/[matchId]/page.tsx`: merchant live route.
- `src/app/api/matchday-live/[matchId]/proposals/[proposalId]/draft/route.ts`: merchant approval endpoint.
- Tests beside modules: `*.test.ts` and `*.test.tsx`.

Modify:

- `package.json`: add `generate:match-events` script.
- `src/app/storefront.tsx`: pass coverage metadata to fixture surfaces.
- `src/app/components/storefront/fixture-explorer.tsx`: accept live coverage summaries.
- `src/app/components/storefront/fixture-card.tsx`: render live link or disabled coverage affordance.
- `src/app/matchday-dashboard.tsx`: expose admin live links in fixture/campaign surfaces without changing campaign creation semantics.
- `src/lib/codex-app-server.ts`: preserve existing behavior; live-agent tests should use prompt/parser helpers and fake turn functions before refactoring this shared helper.
- `src/lib/db.ts`: preserve existing persistence behavior in the first pass; add a tenant-scoped lookup helper only in the idempotency red/green step for Task 9.

## Task 1: Coverage Registry

**Files:**
- Create: `src/lib/matchday-live/coverage.ts`
- Test: `src/lib/matchday-live/coverage.test.ts`

- [ ] **Step 1: Write the failing coverage tests**

Create `src/lib/matchday-live/coverage.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  getLiveCoverageForMatch,
  getLiveCoverageSummaries,
  getLiveRouteForMatch,
  hasLiveCoverage,
} from "./coverage";

describe("matchday live coverage", () => {
  it("includes the approved v1 live fixtures from real tournament data", () => {
    expect(getLiveCoverageSummaries().map((coverage) => coverage.matchId)).toEqual([
      "400021507",
      "400021458",
      "400021456",
      "400021464",
    ]);
  });

  it("marks England v Croatia as the headline fixture", () => {
    expect(getLiveCoverageForMatch("400021507")).toMatchObject({
      label: "England v Croatia",
      matchId: "400021507",
      headline: true,
      primaryTeamCode: "ENG",
    });
  });

  it("builds role-appropriate live routes", () => {
    expect(getLiveRouteForMatch("400021507", "fan")).toBe("/matchday/live/400021507");
    expect(getLiveRouteForMatch("400021507", "merchant")).toBe("/admin/live/400021507");
    expect(getLiveRouteForMatch("missing", "fan")).toBeNull();
  });

  it("returns false for fixtures without generated live coverage", () => {
    expect(hasLiveCoverage("400021510")).toBe(false);
  });
});
```

- [ ] **Step 2: Run the failing test**

Run:

```bash
npm test -- src/lib/matchday-live/coverage.test.ts
```

Expected: FAIL because `src/lib/matchday-live/coverage.ts` does not exist.

- [ ] **Step 3: Implement the coverage registry**

Create `src/lib/matchday-live/coverage.ts`:

```ts
import { getMatchById } from "@/lib/tournament";
import type { TeamCode, TournamentMatch } from "@/lib/tournament";

export type LiveCoverageRole = "fan" | "merchant";

export type LiveCoverageSummary = {
  headline: boolean;
  label: string;
  match: TournamentMatch;
  matchId: string;
  primaryTeamCode: TeamCode;
  replayStartedAt: string;
};

const liveCoverageConfig = [
  {
    headline: true,
    matchId: "400021507",
    primaryTeamCode: "ENG",
    replayStartedAt: "2026-06-17T20:00:00Z",
  },
  {
    headline: false,
    matchId: "400021458",
    primaryTeamCode: "USA",
    replayStartedAt: "2026-06-13T01:00:00Z",
  },
  {
    headline: false,
    matchId: "400021456",
    primaryTeamCode: "BRA",
    replayStartedAt: "2026-06-13T22:00:00Z",
  },
  {
    headline: false,
    matchId: "400021464",
    primaryTeamCode: "GER",
    replayStartedAt: "2026-06-14T17:00:00Z",
  },
] as const;

export function getLiveCoverageSummaries(): LiveCoverageSummary[] {
  return liveCoverageConfig.map((coverage) => {
    const match = getMatchById(coverage.matchId);

    if (!match) {
      throw new Error(`Live coverage references unknown fixture ${coverage.matchId}`);
    }

    return {
      ...coverage,
      label: getCoverageLabel(match),
      match,
    };
  });
}

export function getLiveCoverageForMatch(matchId: string) {
  return getLiveCoverageSummaries().find((coverage) => coverage.matchId === matchId) ?? null;
}

export function hasLiveCoverage(matchId: string) {
  return Boolean(getLiveCoverageForMatch(matchId));
}

export function getLiveRouteForMatch(matchId: string, role: LiveCoverageRole) {
  if (!hasLiveCoverage(matchId)) {
    return null;
  }

  return role === "merchant"
    ? `/admin/live/${matchId}`
    : `/matchday/live/${matchId}`;
}

function getCoverageLabel(match: TournamentMatch) {
  return `${match.homeTeamName ?? match.homeTeamPlaceholder ?? "Unknown"} v ${
    match.awayTeamName ?? match.awayTeamPlaceholder ?? "Unknown"
  }`;
}
```

- [ ] **Step 4: Run the coverage test**

Run:

```bash
npm test -- src/lib/matchday-live/coverage.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/matchday-live/coverage.ts src/lib/matchday-live/coverage.test.ts
git commit -m "Add matchday live coverage registry"
```

## Task 2: Generated Event Schema And Loader

**Files:**
- Create: `src/lib/matchday-live/schema.ts`
- Create: `src/lib/matchday-live/loader.ts`
- Test: `src/lib/matchday-live/schema.test.ts`
- Test: `src/lib/matchday-live/loader.test.ts`

- [ ] **Step 1: Write failing schema tests**

Create `src/lib/matchday-live/schema.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { validateLiveMatchPackage } from "./schema";

const validPackage = {
  context: {
    recentForm: {
      away: ["W", "D", "L"],
      home: ["W", "W", "D"],
    },
    teamAverages: {
      away: { passAccuracy: 82, possession: 48, shots: 10, tackles: 14, xg: 1.1 },
      home: { passAccuracy: 86, possession: 54, shots: 13, tackles: 16, xg: 1.5 },
    },
    lastHeadToHead: "England 1-0 Croatia",
    topScorers: {
      away: ["Croatia Player 9"],
      home: ["England Player 10"],
    },
    tournamentImpact: ["Winner leads Group L after matchday one."],
  },
  events: [
    {
      id: "event-1",
      index: 1,
      location: [60, 40],
      minute: 0,
      period: 1,
      player: { id: 101, name: "England Player 4" },
      second: 0,
      team: { id: 1, name: "England" },
      timestamp: "00:00:00.000",
      type: { id: 30, name: "Pass" },
      pass: {
        end_location: [64, 42],
        outcome: null,
        recipient: { id: 102, name: "England Player 8" },
      },
    },
    {
      id: "event-2",
      index: 2,
      location: [104, 38],
      minute: 6,
      period: 1,
      player: { id: 109, name: "England Player 9" },
      second: 10,
      team: { id: 1, name: "England" },
      timestamp: "00:06:10.000",
      type: { id: 16, name: "Shot" },
      shot: {
        end_location: [120, 40, 1.2],
        outcome: { id: 97, name: "Goal" },
        statsbomb_xg: 0.24,
      },
    },
  ],
  fixture: {
    awayTeamCode: "CRO",
    awayTeamName: "Croatia",
    homeTeamCode: "ENG",
    homeTeamName: "England",
    id: "400021507",
    kickoffUtc: "2026-06-17T20:00:00Z",
  },
  generated: {
    eventCount: 2,
    generatorVersion: "1",
    scoreline: { away: 0, home: 1 },
    seed: "seed",
  },
};

describe("live match package validation", () => {
  it("accepts StatsBomb-shaped local event packages", () => {
    expect(validateLiveMatchPackage(validPackage)).toMatchObject({
      events: [{ index: 1 }, { index: 2 }],
      generated: { scoreline: { home: 1, away: 0 } },
    });
  });

  it("rejects events outside the 120 by 80 pitch", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        events: [{ ...validPackage.events[0], location: [121, 40] }],
      }),
    ).toThrow("Event location must be inside a 120 by 80 pitch");
  });

  it("rejects shot xG outside the valid range", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        events: [
          {
            ...validPackage.events[1],
            shot: { ...validPackage.events[1].shot, statsbomb_xg: 1.2 },
          },
        ],
      }),
    ).toThrow("Shot xG must be between 0 and 1");
  });
});
```

- [ ] **Step 2: Run the failing schema tests**

Run:

```bash
npm test -- src/lib/matchday-live/schema.test.ts
```

Expected: FAIL because `schema.ts` does not exist.

- [ ] **Step 3: Implement the schema validator**

Create `src/lib/matchday-live/schema.ts` with these exported types and functions:

```ts
export type LiveEventTypeName =
  | "Ball Receipt"
  | "Carry"
  | "Duel"
  | "Foul Committed"
  | "Goal Keeper"
  | "Half End"
  | "Half Start"
  | "Pass"
  | "Pressure"
  | "Shot"
  | "Substitution";

export type LiveTeamRef = { id: number; name: string };
export type LivePlayerRef = { id: number; name: string };
export type LiveLocation = [number, number] | [number, number, number];

export type LiveMatchEvent = {
  carry?: { end_location: LiveLocation };
  duel?: { outcome: { id: number; name: string } | null; type: { id: number; name: string } };
  foul_committed?: { card?: { id: number; name: string } };
  id: string;
  index: number;
  location?: LiveLocation;
  minute: number;
  pass?: {
    end_location: LiveLocation;
    outcome: { id: number; name: string } | null;
    recipient?: LivePlayerRef;
    type?: { id: number; name: string };
  };
  period: 1 | 2 | 3;
  player?: LivePlayerRef;
  pressure?: Record<string, never>;
  second: number;
  shot?: {
    end_location: LiveLocation;
    outcome: { id: number; name: string };
    statsbomb_xg: number;
  };
  substitution?: { replacement: LivePlayerRef };
  team: LiveTeamRef;
  timestamp: string;
  type: { id: number; name: LiveEventTypeName };
};

export type LiveMatchContext = {
  lastHeadToHead: string;
  recentForm: { away: string[]; home: string[] };
  teamAverages: {
    away: LiveTeamAverages;
    home: LiveTeamAverages;
  };
  topScorers: { away: string[]; home: string[] };
  tournamentImpact: string[];
};

export type LiveTeamAverages = {
  passAccuracy: number;
  possession: number;
  shots: number;
  tackles: number;
  xg: number;
};

export type LiveMatchPackage = {
  context: LiveMatchContext;
  events: LiveMatchEvent[];
  fixture: {
    awayTeamCode: string | null;
    awayTeamName: string | null;
    homeTeamCode: string | null;
    homeTeamName: string | null;
    id: string;
    kickoffUtc: string;
  };
  generated: {
    eventCount: number;
    generatorVersion: string;
    scoreline: { away: number; home: number };
    seed: string;
  };
};

export function validateLiveMatchPackage(value: unknown): LiveMatchPackage {
  if (!isRecord(value)) {
    throw new Error("Live match package must be an object");
  }

  const events = readArray(value.events, "events") as LiveMatchEvent[];

  events.forEach(validateEvent);

  return {
    context: readContext(value.context),
    events,
    fixture: readRecord(value.fixture, "fixture") as LiveMatchPackage["fixture"],
    generated: readRecord(value.generated, "generated") as LiveMatchPackage["generated"],
  };
}

function validateEvent(event: LiveMatchEvent) {
  if (!event.id || !Number.isInteger(event.index)) {
    throw new Error("Live event id and index are required");
  }

  if (event.location) {
    validateLocation(event.location, "Event location");
  }

  if (event.pass) {
    validateLocation(event.pass.end_location, "Pass end location");
  }

  if (event.carry) {
    validateLocation(event.carry.end_location, "Carry end location");
  }

  if (event.shot) {
    validateLocation(event.shot.end_location, "Shot end location");
    if (event.shot.statsbomb_xg < 0 || event.shot.statsbomb_xg > 1) {
      throw new Error("Shot xG must be between 0 and 1");
    }
  }
}

function validateLocation(location: LiveLocation, label: string) {
  const [x, y] = location;

  if (x < 0 || x > 120 || y < 0 || y > 80) {
    throw new Error(`${label} must be inside a 120 by 80 pitch`);
  }
}

function readContext(value: unknown): LiveMatchContext {
  return readRecord(value, "context") as LiveMatchContext;
}

function readArray(value: unknown, label: string) {
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be an array`);
  }
  return value;
}

function readRecord(value: unknown, label: string) {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
```

- [ ] **Step 4: Run schema tests**

Run:

```bash
npm test -- src/lib/matchday-live/schema.test.ts
```

Expected: PASS.

- [ ] **Step 5: Write failing loader test**

Create `src/lib/matchday-live/loader.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { loadLiveMatchPackage } from "./loader";

describe("live match loader", () => {
  it("loads generated live coverage for England v Croatia", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");

    expect(liveMatch.fixture.id).toBe("400021507");
    expect(liveMatch.events.length).toBeGreaterThanOrEqual(300);
    expect(liveMatch.events.length).toBeLessThanOrEqual(500);
  });

  it("returns null for uncovered matches", async () => {
    await expect(loadLiveMatchPackage("400021510")).resolves.toBeNull();
  });
});
```

- [ ] **Step 6: Run the failing loader test**

Run:

```bash
npm test -- src/lib/matchday-live/loader.test.ts
```

Expected: FAIL because generated JSON and `loader.ts` do not exist.

- [ ] **Step 7: Implement loader after Task 3 generates files**

Create `src/lib/matchday-live/loader.ts`:

```ts
import { hasLiveCoverage } from "./coverage";
import { validateLiveMatchPackage } from "./schema";
import type { LiveMatchPackage } from "./schema";

export async function loadLiveMatchPackage(matchId: string): Promise<LiveMatchPackage | null> {
  if (!hasLiveCoverage(matchId)) {
    return null;
  }

  const mod = (await import(`@/lib/match-events/${matchId}.json`)) as {
    default: unknown;
  };

  return validateLiveMatchPackage(mod.default);
}
```

- [ ] **Step 8: Re-run loader test after generation**

Run:

```bash
npm test -- src/lib/matchday-live/loader.test.ts
```

Expected: PASS after Task 3 creates the generated JSON.

- [ ] **Step 9: Commit**

```bash
git add src/lib/matchday-live/schema.ts src/lib/matchday-live/schema.test.ts src/lib/matchday-live/loader.ts src/lib/matchday-live/loader.test.ts
git commit -m "Add live match schema and loader"
```

## Task 3: Deterministic Match Event Generator

**Files:**
- Create: `scripts/generate-match-events.mjs`
- Create: `src/lib/match-events/*.json`
- Modify: `package.json`
- Test: `src/lib/matchday-live/generator-output.test.ts`

- [ ] **Step 1: Add generator script entry**

Modify `package.json` scripts:

```json
{
  "scripts": {
    "generate:match-events": "node scripts/generate-match-events.mjs"
  }
}
```

Preserve existing scripts and add this key.

- [ ] **Step 2: Write failing generated-output tests**

Create `src/lib/matchday-live/generator-output.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import manifest from "@/lib/match-events/manifest.json";
import { getLiveCoverageSummaries } from "./coverage";
import { validateLiveMatchPackage } from "./schema";

const packages = {
  "400021456": () => import("@/lib/match-events/400021456.json"),
  "400021458": () => import("@/lib/match-events/400021458.json"),
  "400021464": () => import("@/lib/match-events/400021464.json"),
  "400021507": () => import("@/lib/match-events/400021507.json"),
};

describe("generated match event streams", () => {
  it("has a manifest entry for every covered fixture", () => {
    expect(manifest.matches.map((entry) => entry.matchId)).toEqual(
      getLiveCoverageSummaries().map((coverage) => coverage.matchId),
    );
  });

  it("generates valid deterministic event streams for every covered fixture", async () => {
    for (const coverage of getLiveCoverageSummaries()) {
      const mod = await packages[coverage.matchId as keyof typeof packages]();
      const liveMatch = validateLiveMatchPackage(mod.default);

      expect(liveMatch.events.length).toBeGreaterThanOrEqual(300);
      expect(liveMatch.events.length).toBeLessThanOrEqual(500);
      expect(liveMatch.events[0].period).toBe(1);
      expect(liveMatch.events.some((event) => event.period === 2)).toBe(true);
      expect(liveMatch.events.some((event) => event.type.name === "Half End")).toBe(true);
      expect(liveMatch.events.some((event) => event.type.name === "Shot")).toBe(true);
      expect(liveMatch.events.some((event) => event.type.name === "Substitution")).toBe(true);
    }
  });
});
```

- [ ] **Step 3: Run the failing generated-output test**

Run:

```bash
npm test -- src/lib/matchday-live/generator-output.test.ts
```

Expected: FAIL because `src/lib/match-events/manifest.json` and fixture files do not exist.

- [ ] **Step 4: Implement generator**

Create `scripts/generate-match-events.mjs`. The implementation must:

```js
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { matches } from "../src/lib/tournament-data.ts";

const generatorVersion = "1";
const coveredMatchIds = ["400021507", "400021458", "400021456", "400021464"];
const outputDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "lib", "match-events");

await mkdir(outputDir, { recursive: true });

const manifest = { generatorVersion, matches: [] };

for (const matchId of coveredMatchIds) {
  const match = matches.find((candidate) => candidate.id === matchId);
  if (!match) throw new Error(`Unknown fixture ${matchId}`);

  const seed = createHash("sha256")
    .update(`${match.id}|${match.homeTeamCode}|${match.awayTeamCode}|${match.kickoffUtc}|${generatorVersion}`)
    .digest("hex");
  const random = mulberry32(Number.parseInt(seed.slice(0, 8), 16));
  const eventCount = 360 + Math.floor(random() * 90);
  const packageJson = buildMatchPackage({ eventCount, match, random, seed });
  const fixtureHash = createHash("sha256").update(JSON.stringify(packageJson)).digest("hex");

  manifest.matches.push({
    eventCount: packageJson.events.length,
    fixtureHash,
    generatorVersion,
    matchId,
    scoreline: packageJson.generated.scoreline,
    seed,
  });

  await writeFile(
    path.join(outputDir, `${matchId}.json`),
    `${JSON.stringify(packageJson, null, 2)}\n`,
  );
}

await writeFile(path.join(outputDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

function buildMatchPackage({ eventCount, match, random, seed }) {
  const homeTeam = { id: stableTeamId(match.homeTeamCode), name: match.homeTeamName };
  const awayTeam = { id: stableTeamId(match.awayTeamCode), name: match.awayTeamName };
  const scoreline = {
    away: Math.floor(random() * 3),
    home: Math.floor(random() * 3),
  };
  const events = [];
  const goalSlots = buildGoalSlots(scoreline, eventCount, random);

  for (let index = 1; index <= eventCount; index += 1) {
    const progress = index / eventCount;
    const period = progress < 0.5 ? 1 : 2;
    const minute = period === 1
      ? Math.min(45, Math.floor(progress * 96))
      : Math.min(95, 45 + Math.floor((progress - 0.5) * 100));
    const second = Math.floor(random() * 60);
    const team = random() > 0.48 ? homeTeam : awayTeam;
    const eventKind = chooseEventKind(index, eventCount, random, goalSlots);
    events.push(buildEvent({ eventKind, goalSlots, index, match, minute, period, random, second, team }));
  }

  events.splice(Math.floor(eventCount / 2), 0, {
    id: stableEventId(match.id, eventCount + 1),
    index: eventCount + 1,
    minute: 45,
    period: 1,
    second: 0,
    team: homeTeam,
    timestamp: "00:45:00.000",
    type: { id: 34, name: "Half End" },
  });

  return {
    context: buildContext(match, random),
    events: events.map((event, index) => ({ ...event, index: index + 1 })),
    fixture: {
      awayTeamCode: match.awayTeamCode,
      awayTeamName: match.awayTeamName,
      homeTeamCode: match.homeTeamCode,
      homeTeamName: match.homeTeamName,
      id: match.id,
      kickoffUtc: match.kickoffUtc,
    },
    generated: {
      eventCount: events.length,
      generatorVersion,
      scoreline,
      seed,
    },
  };
}

function buildGoalSlots(scoreline, eventCount, random) {
  const slots = new Map();
  for (let homeGoal = 0; homeGoal < scoreline.home; homeGoal += 1) {
    slots.set(40 + Math.floor(random() * (eventCount - 80)), "home");
  }
  for (let awayGoal = 0; awayGoal < scoreline.away; awayGoal += 1) {
    slots.set(40 + Math.floor(random() * (eventCount - 80)), "away");
  }
  return slots;
}

function chooseEventKind(index, eventCount, random, goalSlots) {
  if (goalSlots.has(index)) return "goal";
  if (index === 1 || index === Math.floor(eventCount / 2) + 1) return "pass";
  const roll = random();
  if (roll < 0.46) return "pass";
  if (roll < 0.62) return "carry";
  if (roll < 0.72) return "pressure";
  if (roll < 0.82) return "duel";
  if (roll < 0.89) return "foul";
  if (roll < 0.94) return "shot";
  if (roll < 0.97) return "substitution";
  return "set-piece";
}

function buildEvent({ eventKind, goalSlots, index, match, minute, period, random, second, team }) {
  const location = randomLocation(random);
  const base = {
    id: stableEventId(match.id, index),
    index,
    location,
    minute,
    period,
    player: playerFor(team, index),
    second,
    team,
    timestamp: timestamp(minute, second),
  };

  if (eventKind === "goal" || eventKind === "shot") {
    return {
      ...base,
      location: attackingLocation(random, team.name === match.homeTeamName),
      shot: {
        end_location: [120, 40, 1.2],
        outcome: {
          id: eventKind === "goal" ? 97 : 100,
          name: eventKind === "goal" ? "Goal" : "Saved",
        },
        statsbomb_xg: Number((0.04 + random() * (eventKind === "goal" ? 0.5 : 0.24)).toFixed(2)),
      },
      type: { id: 16, name: "Shot" },
    };
  }

  if (eventKind === "carry") {
    return {
      ...base,
      carry: { end_location: nearbyLocation(location, random) },
      type: { id: 43, name: "Carry" },
    };
  }

  if (eventKind === "pressure") {
    return { ...base, pressure: {}, type: { id: 17, name: "Pressure" } };
  }

  if (eventKind === "duel") {
    return {
      ...base,
      duel: {
        outcome: { id: random() > 0.5 ? 4 : 13, name: random() > 0.5 ? "Won" : "Lost" },
        type: { id: 11, name: "Tackle" },
      },
      type: { id: 4, name: "Duel" },
    };
  }

  if (eventKind === "foul") {
    return {
      ...base,
      foul_committed: random() > 0.82 ? { card: { id: 7, name: "Yellow Card" } } : {},
      type: { id: 22, name: "Foul Committed" },
    };
  }

  if (eventKind === "substitution") {
    return {
      ...base,
      substitution: { replacement: playerFor(team, index + 100) },
      type: { id: 19, name: "Substitution" },
    };
  }

  return {
    ...base,
    pass: {
      end_location: nearbyLocation(location, random),
      outcome: random() > 0.82 ? { id: 9, name: "Incomplete" } : null,
      recipient: playerFor(team, index + 1),
      type: eventKind === "set-piece" ? { id: 61, name: "Corner" } : undefined,
    },
    type: { id: 30, name: "Pass" },
  };
}

function buildContext(match, random) {
  return {
    lastHeadToHead: `${match.homeTeamName} ${Math.floor(random() * 3)}-${Math.floor(random() * 3)} ${match.awayTeamName}`,
    recentForm: {
      away: form(random),
      home: form(random),
    },
    teamAverages: {
      away: teamAverages(random),
      home: teamAverages(random),
    },
    topScorers: {
      away: [`${match.awayTeamName} Player 9`, `${match.awayTeamName} Player 11`],
      home: [`${match.homeTeamName} Player 9`, `${match.homeTeamName} Player 10`],
    },
    tournamentImpact: [`Winner takes early control of Group ${match.group}.`],
  };
}

function teamAverages(random) {
  return {
    passAccuracy: 78 + Math.floor(random() * 12),
    possession: 44 + Math.floor(random() * 14),
    shots: 8 + Math.floor(random() * 8),
    tackles: 12 + Math.floor(random() * 8),
    xg: Number((0.8 + random() * 1.4).toFixed(2)),
  };
}

function form(random) {
  const marks = ["W", "D", "L"];
  return Array.from({ length: 5 }, () => marks[Math.floor(random() * marks.length)]);
}

function playerFor(team, index) {
  return {
    id: team.id * 100 + (index % 23),
    name: `${team.name} Player ${(index % 23) + 1}`,
  };
}

function randomLocation(random) {
  return [Math.round(random() * 120), Math.round(random() * 80)];
}

function attackingLocation(random, isHomeTeam) {
  const x = isHomeTeam ? 86 + random() * 30 : 4 + random() * 30;
  return [Math.round(x), Math.round(20 + random() * 40)];
}

function nearbyLocation([x, y], random) {
  return [
    clamp(Math.round(x + random() * 20 - 10), 0, 120),
    clamp(Math.round(y + random() * 16 - 8), 0, 80),
  ];
}

function timestamp(minute, second) {
  return `00:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}.000`;
}

function stableTeamId(code) {
  return Number.parseInt(createHash("sha256").update(String(code)).digest("hex").slice(0, 6), 16);
}

function stableEventId(matchId, index) {
  return createHash("sha256").update(`${matchId}|${index}`).digest("hex");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function mulberry32(seed) {
  return function random() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

- [ ] **Step 5: Run generator**

Run:

```bash
npm run generate:match-events
```

Expected: creates `src/lib/match-events/manifest.json` and four fixture JSON files.

- [ ] **Step 6: Run generated-output and loader tests**

Run:

```bash
npm test -- src/lib/matchday-live/generator-output.test.ts src/lib/matchday-live/loader.test.ts
```

Expected: PASS.

- [ ] **Step 7: Confirm deterministic output**

Run:

```bash
npm run generate:match-events
git diff --exit-code -- src/lib/match-events
```

Expected: no diff.

- [ ] **Step 8: Commit**

```bash
git add package.json scripts/generate-match-events.mjs src/lib/match-events src/lib/matchday-live/generator-output.test.ts
git commit -m "Generate deterministic live match event streams"
```

## Task 4: Match State Reducer

**Files:**
- Create: `src/lib/matchday-live/reducer.ts`
- Test: `src/lib/matchday-live/reducer.test.ts`

- [ ] **Step 1: Write failing reducer tests**

Create `src/lib/matchday-live/reducer.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { loadLiveMatchPackage } from "./loader";
import { reduceLiveMatchToIndex } from "./reducer";

describe("live match reducer", () => {
  it("derives score, shots, xG, possession, pass accuracy, heatmap, and timeline", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");

    const state = reduceLiveMatchToIndex(liveMatch, liveMatch.events.length - 1);

    expect(state.score.home + state.score.away).toBeGreaterThanOrEqual(0);
    expect(state.stats.home.shots + state.stats.away.shots).toBeGreaterThan(0);
    expect(state.stats.home.xg + state.stats.away.xg).toBeGreaterThan(0);
    expect(state.possession.home + state.possession.away).toBe(100);
    expect(state.heatmap.length).toBeGreaterThan(0);
    expect(state.timeline.some((item) => item.kind === "shot")).toBe(true);
  });

  it("renders a half-time break beat at period transition", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const halfEndIndex = liveMatch.events.findIndex((event) => event.type.name === "Half End");

    const state = reduceLiveMatchToIndex(liveMatch, halfEndIndex);

    expect(state.phase).toBe("half-time");
    expect(state.timeline.at(-1)).toMatchObject({ kind: "half-time" });
  });
});
```

- [ ] **Step 2: Run failing reducer tests**

Run:

```bash
npm test -- src/lib/matchday-live/reducer.test.ts
```

Expected: FAIL because `reducer.ts` does not exist.

- [ ] **Step 3: Implement reducer**

Create `src/lib/matchday-live/reducer.ts` exporting:

```ts
import type { LiveMatchEvent, LiveMatchPackage } from "./schema";

export type LiveMatchState = {
  clock: { minute: number; period: number; second: number };
  currentEvent: LiveMatchEvent | null;
  heatmap: Array<{ teamName: string; x: number; y: number; value: number }>;
  momentum: { label: string; teamName: string | null; value: number };
  phase: "first-half" | "half-time" | "second-half" | "full-time";
  possession: { away: number; home: number };
  recentLocations: Array<{ teamName: string; x: number; y: number }>;
  score: { away: number; home: number };
  stats: {
    away: LiveTeamStats;
    home: LiveTeamStats;
  };
  timeline: LiveTimelineItem[];
};

export type LiveTeamStats = {
  cards: number;
  passAccuracy: number;
  passesAttempted: number;
  passesCompleted: number;
  shots: number;
  shotsOnTarget: number;
  tackles: number;
  xg: number;
};

export type LiveTimelineItem = {
  eventId: string;
  kind: "card" | "goal" | "half-time" | "set-piece" | "shot" | "substitution";
  label: string;
  minute: number;
  teamName: string;
};

export function reduceLiveMatchToIndex(liveMatch: LiveMatchPackage, eventIndex: number): LiveMatchState {
  const events = liveMatch.events.slice(0, Math.max(0, eventIndex + 1));
  const state = createInitialState(liveMatch);

  for (const event of events) {
    applyEvent(state, event, liveMatch);
  }

  normalizePossession(state);
  computeMomentum(state);

  return state;
}
```

Implement `createInitialState`, `applyEvent`, `normalizePossession`, and `computeMomentum` directly in the file. Use `shot.outcome.name === "Goal"` for score, `shot.statsbomb_xg` for xG, pass outcome `null` for completed passes, foul card for cards, duel won for tackles, and event locations for trail/heatmap.

Keep `home` and `away` as internal keys only. Any text that can reach the broadcast HUD should use team names or primary/secondary team framing. Momentum labels should be `England pressure` or `Croatia pressure`, not `Home pressure` or `Away pressure`.

- [ ] **Step 4: Run reducer tests**

Run:

```bash
npm test -- src/lib/matchday-live/reducer.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/matchday-live/reducer.ts src/lib/matchday-live/reducer.test.ts
git commit -m "Add live match event reducer"
```

## Task 5: Replay Clock

**Files:**
- Create: `src/lib/matchday-live/replay-clock.ts`
- Create: `src/app/components/live/use-replay-clock.ts`
- Test: `src/lib/matchday-live/replay-clock.test.ts`

- [ ] **Step 1: Write failing replay clock tests**

Create `src/lib/matchday-live/replay-clock.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { deriveReplayTick } from "./replay-clock";
import type { LiveMatchEvent } from "./schema";

const events = [
  eventAt(0, 0, 1),
  eventAt(0, 30, 2),
  eventAt(1, 0, 3),
  eventAt(45, 0, 4),
];

describe("replay clock", () => {
  it("maps one real second to thirty match seconds", () => {
    expect(
      deriveReplayTick({
        compressionRate: 30,
        events,
        nowMs: 31_000,
        replayStartedAtMs: 30_000,
      }),
    ).toMatchObject({ eventIndex: 1, matchSeconds: 30 });
  });

  it("is deterministic for tabs opened at the same wall-clock time", () => {
    const first = deriveReplayTick({
      compressionRate: 30,
      events,
      nowMs: 61_000,
      replayStartedAtMs: 30_000,
    });
    const second = deriveReplayTick({
      compressionRate: 30,
      events,
      nowMs: 61_000,
      replayStartedAtMs: 30_000,
    });

    expect(second).toEqual(first);
  });
});

function eventAt(minute: number, second: number, index: number): LiveMatchEvent {
  return {
    id: `event-${index}`,
    index,
    minute,
    period: 1,
    second,
    team: { id: 1, name: "England" },
    timestamp: `00:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}.000`,
    type: { id: 30, name: "Pass" },
  };
}
```

- [ ] **Step 2: Run failing replay tests**

Run:

```bash
npm test -- src/lib/matchday-live/replay-clock.test.ts
```

Expected: FAIL because `replay-clock.ts` does not exist.

- [ ] **Step 3: Implement replay clock**

Create `src/lib/matchday-live/replay-clock.ts`:

```ts
import type { LiveMatchEvent } from "./schema";

export type ReplayTickInput = {
  compressionRate: number;
  events: readonly LiveMatchEvent[];
  nowMs: number;
  replayStartedAtMs: number;
};

export type ReplayTick = {
  eventIndex: number;
  matchSeconds: number;
};

export function deriveReplayTick({
  compressionRate,
  events,
  nowMs,
  replayStartedAtMs,
}: ReplayTickInput): ReplayTick {
  const elapsedRealSeconds = Math.max(0, (nowMs - replayStartedAtMs) / 1000);
  const matchSeconds = Math.floor(elapsedRealSeconds * compressionRate);
  const eventIndex = Math.max(
    0,
    events.findLastIndex((event) => toMatchSeconds(event) <= matchSeconds),
  );

  return { eventIndex, matchSeconds };
}

function toMatchSeconds(event: LiveMatchEvent) {
  return event.minute * 60 + event.second;
}
```

- [ ] **Step 4: Implement hook wrapper**

Create `src/app/components/live/use-replay-clock.ts`:

```ts
"use client";

import { useEffect, useMemo, useState } from "react";
import { deriveReplayTick } from "@/lib/matchday-live/replay-clock";
import type { ReplayTick } from "@/lib/matchday-live/replay-clock";
import type { LiveMatchEvent } from "@/lib/matchday-live/schema";

export function useReplayClock({
  compressionRate = 30,
  events,
  replayStartedAt,
}: {
  compressionRate?: number;
  events: readonly LiveMatchEvent[];
  replayStartedAt: string;
}): ReplayTick {
  const replayStartedAtMs = useMemo(() => Date.parse(replayStartedAt), [replayStartedAt]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, []);

  return deriveReplayTick({ compressionRate, events, nowMs, replayStartedAtMs });
}
```

- [ ] **Step 5: Run replay tests**

Run:

```bash
npm test -- src/lib/matchday-live/replay-clock.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/matchday-live/replay-clock.ts src/lib/matchday-live/replay-clock.test.ts src/app/components/live/use-replay-clock.ts
git commit -m "Add deterministic live replay clock"
```

## Task 6: Deterministic Fan And Merchant Fallback Producers

**Files:**
- Create: `src/lib/matchday-live/fan-agent.ts`
- Create: `src/lib/matchday-live/merchant-agent.ts`
- Test: `src/lib/matchday-live/fan-agent.test.ts`
- Test: `src/lib/matchday-live/merchant-agent.test.ts`

- [ ] **Step 1: Write failing producer tests**

Create `src/lib/matchday-live/fan-agent.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { loadLiveMatchPackage } from "./loader";
import { produceFanInsight } from "./fan-agent";
import { reduceLiveMatchToIndex } from "./reducer";

describe("fan live agent fallback", () => {
  it("produces deterministic prediction and rationale from reduced state", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 80);

    const insight = produceFanInsight({ liveMatch, state });

    expect(insight.predictedScore).toMatch(/\d-\d/);
    expect(insight.probabilities.homeWin + insight.probabilities.draw + insight.probabilities.awayWin).toBe(100);
    expect(insight.rationaleTokens.length).toBeGreaterThan(3);
    expect(insight.tournamentImpact.length).toBeGreaterThan(0);
  });
});
```

Create `src/lib/matchday-live/merchant-agent.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { loadLiveMatchPackage } from "./loader";
import { produceMerchantProposals } from "./merchant-agent";
import { reduceLiveMatchToIndex } from "./reducer";

describe("merchant live agent fallback", () => {
  it("produces draft-only promotion proposals using minor units", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const goalIndex = liveMatch.events.findIndex((event) => event.shot?.outcome.name === "Goal");
    const state = reduceLiveMatchToIndex(liveMatch, Math.max(goalIndex, 60));

    const proposals = produceMerchantProposals({ liveMatch, state });

    expect(proposals[0]).toMatchObject({
      status: "proposed",
      targetMatchId: "400021507",
    });
    expect(proposals[0].minimumBasketValueMinor).toBeGreaterThanOrEqual(0);
    expect(proposals[0].autoPublish).toBe(false);
  });
});
```

- [ ] **Step 2: Run failing producer tests**

Run:

```bash
npm test -- src/lib/matchday-live/fan-agent.test.ts src/lib/matchday-live/merchant-agent.test.ts
```

Expected: FAIL because producer files do not exist.

- [ ] **Step 3: Implement fan fallback producer**

Create `src/lib/matchday-live/fan-agent.ts`:

```ts
import type { LiveMatchPackage } from "./schema";
import type { LiveMatchState } from "./reducer";

export type FanInsight = {
  predictedScore: string;
  probabilities: { awayWin: number; draw: number; homeWin: number };
  rationaleTokens: string[];
  tournamentImpact: string[];
};

export function produceFanInsight({
  liveMatch,
  state,
}: {
  liveMatch: LiveMatchPackage;
  state: LiveMatchState;
}): FanInsight {
  const homeEdge = state.score.home - state.score.away + state.stats.home.xg - state.stats.away.xg;
  const homeWin = clamp(Math.round(42 + homeEdge * 12), 5, 85);
  const awayWin = clamp(Math.round(35 - homeEdge * 10), 5, 80);
  const draw = 100 - homeWin - awayWin;
  const predictedHome = Math.max(state.score.home, Math.round(state.score.home + state.stats.home.xg / 2));
  const predictedAway = Math.max(state.score.away, Math.round(state.score.away + state.stats.away.xg / 2));
  const rationale = `${liveMatch.fixture.homeTeamName} are shading the live model through ${state.stats.home.shots} shots and ${state.stats.home.xg.toFixed(2)} xG.`;

  return {
    predictedScore: `${predictedHome}-${predictedAway}`,
    probabilities: { awayWin, draw, homeWin },
    rationaleTokens: rationale.split(" "),
    tournamentImpact: liveMatch.context.tournamentImpact,
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
```

- [ ] **Step 4: Implement merchant fallback producer**

Create `src/lib/matchday-live/merchant-agent.ts`:

```ts
import type { LiveMatchState } from "./reducer";
import type { LiveMatchPackage } from "./schema";

export type MerchantLiveProposal = {
  audienceSegment: string;
  autoPublish: false;
  discountPercent: number;
  durationMinutes: number;
  featuredProduct: string;
  id: string;
  minimumBasketValueMinor: number;
  rationale: string;
  status: "proposed" | "dismissed" | "drafted";
  targetMatchId: string;
  targetTeamCode: string | null;
  title: string;
  trigger: string;
};

export function produceMerchantProposals({
  liveMatch,
  state,
}: {
  liveMatch: LiveMatchPackage;
  state: LiveMatchState;
}): MerchantLiveProposal[] {
  const currentEvent = state.currentEvent;
  const trigger = currentEvent?.shot?.outcome.name === "Goal" ? "Goal" : "Momentum swing";
  const targetTeamCode = liveMatch.fixture.homeTeamCode;

  return [
    {
      audienceSegment: "favourite-team segment",
      autoPublish: false,
      discountPercent: trigger === "Goal" ? 15 : 10,
      durationMinutes: 10,
      featuredProduct: `${liveMatch.fixture.homeTeamName} Home Shirt`,
      id: `${liveMatch.fixture.id}-${currentEvent?.index ?? 0}-proposal-1`,
      minimumBasketValueMinor: 7500,
      rationale: `${trigger} detected; prepare a short draft offer for ${liveMatch.fixture.homeTeamName} supporters.`,
      status: "proposed",
      targetMatchId: liveMatch.fixture.id,
      targetTeamCode,
      title: `${trigger} kit bundle`,
      trigger,
    },
  ];
}
```

- [ ] **Step 5: Run producer tests**

Run:

```bash
npm test -- src/lib/matchday-live/fan-agent.test.ts src/lib/matchday-live/merchant-agent.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/matchday-live/fan-agent.ts src/lib/matchday-live/fan-agent.test.ts src/lib/matchday-live/merchant-agent.ts src/lib/matchday-live/merchant-agent.test.ts
git commit -m "Add deterministic live agent fallbacks"
```

## Task 7: Codex Live Agent Turns

**Files:**
- Create: `src/lib/matchday-live/codex-live-agents.ts`
- Test: `src/lib/matchday-live/codex-live-agents.test.ts`

- [ ] **Step 1: Write failing Codex live-agent tests**

Create `src/lib/matchday-live/codex-live-agents.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  buildFanLivePrompt,
  buildMerchantLivePrompt,
  parseFanLiveTurn,
  parseMerchantLiveTurn,
} from "./codex-live-agents";

describe("Codex live agents", () => {
  it("builds fan prompts constrained to local match facts", () => {
    const prompt = buildFanLivePrompt({
      clockLabel: "22:15",
      matchLabel: "England v Croatia",
      recentEvents: ["22' England shot saved"],
      scoreLabel: "England 0-0 Croatia",
      statsLabel: "England xG 0.42, Croatia xG 0.18",
      tournamentContext: ["Winner leads Group L."],
    });

    expect(prompt).toContain("Use only the supplied local match facts");
    expect(prompt).toContain("England v Croatia");
  });

  it("parses structured fan live turns", () => {
    expect(
      parseFanLiveTurn(
        JSON.stringify({
          predictedScore: "2-1",
          probabilities: { awayWin: 22, draw: 28, homeWin: 50 },
          rationale: "England pressure is rising.",
          tournamentImpact: ["England can lead Group L."],
        }),
      ),
    ).toMatchObject({ predictedScore: "2-1" });
  });

  it("builds merchant prompts that prohibit publishing", () => {
    const prompt = buildMerchantLivePrompt({
      matchLabel: "England v Croatia",
      products: ["England Home Shirt"],
      recentEvents: ["68' England goal"],
      scoreLabel: "England 1-0 Croatia",
    });

    expect(prompt).toContain("Never publish");
    expect(prompt).toContain("structured proposal candidates");
  });

  it("parses structured merchant live turns", () => {
    expect(
      parseMerchantLiveTurn(
        JSON.stringify({
          proposals: [
            {
              audienceSegment: "favourite-team segment",
              discountPercent: 15,
              durationMinutes: 10,
              featuredProduct: "England Home Shirt",
              minimumBasketValueMinor: 7500,
              rationale: "Goal spike.",
              title: "Goal kit bundle",
              trigger: "Goal",
            },
          ],
        }),
      ).proposals[0],
    ).toMatchObject({ minimumBasketValueMinor: 7500 });
  });
});
```

- [ ] **Step 2: Run failing Codex live-agent tests**

Run:

```bash
npm test -- src/lib/matchday-live/codex-live-agents.test.ts
```

Expected: FAIL because `codex-live-agents.ts` does not exist.

- [ ] **Step 3: Implement prompt builders and parsers**

Create `src/lib/matchday-live/codex-live-agents.ts` with:

```ts
export type FanLivePromptContext = {
  clockLabel: string;
  matchLabel: string;
  recentEvents: string[];
  scoreLabel: string;
  statsLabel: string;
  tournamentContext: string[];
};

export type MerchantLivePromptContext = {
  matchLabel: string;
  products: string[];
  recentEvents: string[];
  scoreLabel: string;
};

export type FanLiveTurn = {
  predictedScore: string;
  probabilities: { awayWin: number; draw: number; homeWin: number };
  rationale: string;
  tournamentImpact: string[];
};

export type MerchantLiveTurn = {
  proposals: Array<{
    audienceSegment: string;
    discountPercent: number;
    durationMinutes: number;
    featuredProduct: string;
    minimumBasketValueMinor: number;
    rationale: string;
    title: string;
    trigger: string;
  }>;
};

export function buildFanLivePrompt(context: FanLivePromptContext) {
  return [
    "You are the fan-facing Codex live intelligence agent.",
    "Use only the supplied local match facts. Do not call live sports APIs or invent live facts.",
    `Match: ${context.matchLabel}`,
    `Clock: ${context.clockLabel}`,
    `Score: ${context.scoreLabel}`,
    `Stats: ${context.statsLabel}`,
    `Recent events: ${context.recentEvents.join(" | ")}`,
    `Tournament context: ${context.tournamentContext.join(" | ")}`,
    "Return JSON with predictedScore, probabilities, rationale, and tournamentImpact.",
  ].join("\n");
}

export function buildMerchantLivePrompt(context: MerchantLivePromptContext) {
  return [
    "You are the merchant-facing Codex live intelligence agent.",
    "Use only the supplied local match facts and product names.",
    "Return structured proposal candidates for review. Never publish.",
    `Match: ${context.matchLabel}`,
    `Score: ${context.scoreLabel}`,
    `Recent events: ${context.recentEvents.join(" | ")}`,
    `Products: ${context.products.join(" | ")}`,
    "Return JSON with proposals.",
  ].join("\n");
}

export function parseFanLiveTurn(text: string): FanLiveTurn {
  const parsed = JSON.parse(text) as FanLiveTurn;

  if (!parsed.predictedScore || !parsed.probabilities || !parsed.rationale) {
    throw new Error("Fan live turn did not return the required structure");
  }

  return parsed;
}

export function parseMerchantLiveTurn(text: string): MerchantLiveTurn {
  const parsed = JSON.parse(text) as MerchantLiveTurn;

  if (!Array.isArray(parsed.proposals)) {
    throw new Error("Merchant live turn did not return proposals");
  }

  return parsed;
}
```

Add exported wrappers that are easy to fake in orchestrator tests:

```ts
export async function runFanLiveTurn(context: FanLivePromptContext): Promise<FanLiveTurn> {
  const { runCodexAppServerTurn } = await import("@/lib/codex-app-server");
  const turn = await withTimeout(
    runCodexAppServerTurn({ input: buildFanLivePrompt(context) }),
    3000,
  );

  return parseFanLiveTurn(turn.text);
}

export async function runMerchantLiveTurn(
  context: MerchantLivePromptContext,
): Promise<MerchantLiveTurn> {
  const { runCodexAppServerTurn } = await import("@/lib/codex-app-server");
  const turn = await withTimeout(
    runCodexAppServerTurn({ input: buildMerchantLivePrompt(context) }),
    3000,
  );

  return parseMerchantLiveTurn(turn.text);
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number) {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("Codex live turn timed out")), timeoutMs);
      }),
    ]);
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }
}
```

- [ ] **Step 4: Run Codex live-agent tests**

Run:

```bash
npm test -- src/lib/matchday-live/codex-live-agents.test.ts src/lib/codex-app-server.test.ts src/lib/codex-studio-runner.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/matchday-live/codex-live-agents.ts src/lib/matchday-live/codex-live-agents.test.ts src/lib/codex-app-server.ts src/lib/codex-app-server.test.ts
git commit -m "Add Codex live agent turn helpers"
```

## Task 8: Agent Orchestrator

**Files:**
- Create: `src/lib/matchday-live/agent-orchestrator.ts`
- Test: `src/lib/matchday-live/agent-orchestrator.test.ts`

- [ ] **Step 1: Write failing orchestrator tests**

Create `src/lib/matchday-live/agent-orchestrator.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { orchestrateLiveAgents } from "./agent-orchestrator";
import { loadLiveMatchPackage } from "./loader";
import { reduceLiveMatchToIndex } from "./reducer";

describe("live agent orchestrator", () => {
  it("starts fan and merchant live turns from the same event tick", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 50);
    const started: string[] = [];

    const result = await orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt"],
      runFanTurn: async () => {
        started.push("fan");
        return {
          predictedScore: "1-0",
          probabilities: { awayWin: 20, draw: 30, homeWin: 50 },
          rationale: "England pressure is rising.",
          tournamentImpact: ["England can lead Group L."],
        };
      },
      runMerchantTurn: async () => {
        started.push("merchant");
        return {
          proposals: [
            {
              audienceSegment: "favourite-team segment",
              discountPercent: 15,
              durationMinutes: 10,
              featuredProduct: "England Home Shirt",
              minimumBasketValueMinor: 7500,
              rationale: "Pressure spike.",
              title: "Pressure bundle",
              trigger: "Shot",
            },
          ],
        };
      },
      state,
    });

    expect(started.toSorted()).toEqual(["fan", "merchant"]);
    expect(result.fan.source).toBe("codex");
    expect(result.merchant.source).toBe("codex");
    expect(result.transparency.map((event) => event.source)).toEqual(
      expect.arrayContaining(["fan-agent", "merchant-agent"]),
    );
  });

  it("falls back deterministically when Codex turns fail", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 50);

    const result = await orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt"],
      runFanTurn: async () => {
        throw new Error("timeout");
      },
      runMerchantTurn: async () => {
        throw new Error("timeout");
      },
      state,
    });

    expect(result.fan.source).toBe("fallback");
    expect(result.merchant.source).toBe("fallback");
  });
});
```

- [ ] **Step 2: Run failing orchestrator tests**

Run:

```bash
npm test -- src/lib/matchday-live/agent-orchestrator.test.ts
```

Expected: FAIL because `agent-orchestrator.ts` does not exist.

- [ ] **Step 3: Implement orchestrator**

Create `src/lib/matchday-live/agent-orchestrator.ts`:

```ts
import { produceFanInsight } from "./fan-agent";
import { produceMerchantProposals } from "./merchant-agent";
import type { FanLiveTurn, MerchantLiveTurn } from "./codex-live-agents";
import type { LiveMatchState } from "./reducer";
import type { LiveMatchPackage } from "./schema";

export type LiveAgentTransparencyEvent = {
  eventIndex: number;
  id: string;
  message: string;
  source: "fan-agent" | "merchant-agent";
  tick: number;
  timestampLabel: string;
};

export async function orchestrateLiveAgents({
  liveMatch,
  products,
  runFanTurn,
  runMerchantTurn,
  state,
}: {
  liveMatch: LiveMatchPackage;
  products: string[];
  runFanTurn: () => Promise<FanLiveTurn>;
  runMerchantTurn: () => Promise<MerchantLiveTurn>;
  state: LiveMatchState;
}) {
  const [fanResult, merchantResult] = await Promise.allSettled([
    runFanTurn(),
    runMerchantTurn(),
  ]);
  const fallbackFan = produceFanInsight({ liveMatch, state });
  const fallbackMerchant = produceMerchantProposals({ liveMatch, state });
  const eventIndex = state.currentEvent?.index ?? 0;
  const timestampLabel = `${state.clock.minute}:${String(state.clock.second).padStart(2, "0")}`;

  return {
    fan:
      fanResult.status === "fulfilled"
        ? { insight: fanResult.value, source: "codex" as const }
        : { insight: fallbackFan, source: "fallback" as const },
    merchant:
      merchantResult.status === "fulfilled"
        ? { proposals: merchantResult.value.proposals, source: "codex" as const }
        : { proposals: fallbackMerchant, source: "fallback" as const },
    transparency: [
      {
        eventIndex,
        id: `${eventIndex}-fan-agent`,
        message: fanResult.status === "fulfilled" ? "Fan agent streamed live insight." : "Fan agent used deterministic fallback.",
        source: "fan-agent" as const,
        tick: eventIndex,
        timestampLabel,
      },
      {
        eventIndex,
        id: `${eventIndex}-merchant-agent`,
        message: merchantResult.status === "fulfilled" ? "Merchant agent produced proposal candidates." : "Merchant agent used deterministic fallback.",
        source: "merchant-agent" as const,
        tick: eventIndex,
        timestampLabel,
      },
    ] satisfies LiveAgentTransparencyEvent[],
  };
}
```

- [ ] **Step 4: Run orchestrator tests**

Run:

```bash
npm test -- src/lib/matchday-live/agent-orchestrator.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/matchday-live/agent-orchestrator.ts src/lib/matchday-live/agent-orchestrator.test.ts
git commit -m "Orchestrate concurrent live agents"
```

## Task 9: Campaign Draft Mapping And Approval Endpoint

**Files:**
- Create: `src/lib/matchday-live/campaign-drafts.ts`
- Create: `src/app/api/matchday-live/[matchId]/proposals/[proposalId]/draft/route.ts`
- Test: `src/lib/matchday-live/campaign-drafts.test.ts`
- Test: `src/app/api/matchday-live/[matchId]/proposals/[proposalId]/draft/route.test.ts`

- [ ] **Step 1: Write failing campaign draft mapper test**

Create `src/lib/matchday-live/campaign-drafts.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { proposalToCampaignDraftInput } from "./campaign-drafts";
import type { MerchantLiveProposal } from "./merchant-agent";

describe("live proposal campaign drafts", () => {
  it("maps proposal money and targeting into campaign input", () => {
    const proposal: MerchantLiveProposal = {
      audienceSegment: "favourite-team segment",
      autoPublish: false,
      discountPercent: 15,
      durationMinutes: 10,
      featuredProduct: "England Home Shirt",
      id: "proposal-1",
      minimumBasketValueMinor: 7500,
      rationale: "Goal spike.",
      status: "proposed",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
      title: "Goal kit bundle",
      trigger: "Goal",
    };

    expect(
      proposalToCampaignDraftInput({
        createdByUserId: "user-1",
        finalWhistleAt: "2026-06-17T21:50",
        matchLabel: "England v Croatia",
        proposal,
        tenantId: "england-retail",
      }),
    ).toMatchObject({
      discountPercent: 15,
      featuredProduct: "England Home Shirt",
      minimumBasketValueMinor: 7500,
      name: "Goal kit bundle",
      requiredResult: "win",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
    });
  });
});
```

- [ ] **Step 2: Run failing mapper test**

Run:

```bash
npm test -- src/lib/matchday-live/campaign-drafts.test.ts
```

Expected: FAIL because `campaign-drafts.ts` does not exist.

- [ ] **Step 3: Implement campaign draft mapper**

Create `src/lib/matchday-live/campaign-drafts.ts`:

```ts
import type { CreateCampaignInput, MatchResult } from "@/lib/campaigns";
import type { MerchantLiveProposal } from "./merchant-agent";

export function proposalToCampaignDraftInput({
  createdByUserId,
  finalWhistleAt,
  matchLabel,
  proposal,
  tenantId,
}: {
  createdByUserId: string;
  finalWhistleAt: string;
  matchLabel: string;
  proposal: MerchantLiveProposal;
  tenantId: string;
}): CreateCampaignInput {
  return {
    createdByUserId,
    discountPercent: proposal.discountPercent,
    featuredProduct: proposal.featuredProduct,
    finalWhistleAt,
    match: matchLabel,
    minimumBasketValueMinor: proposal.minimumBasketValueMinor,
    name: proposal.title,
    requiredResult: inferRequiredResult(proposal),
    targetMatchId: proposal.targetMatchId,
    targetTeamCode: proposal.targetTeamCode,
    tenantId,
  };
}

function inferRequiredResult(proposal: MerchantLiveProposal): MatchResult {
  return proposal.trigger === "Goal" ? "win" : "draw";
}
```

- [ ] **Step 4: Write endpoint tests**

Create `src/app/api/matchday-live/[matchId]/proposals/[proposalId]/draft/route.test.ts`:

```ts
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createCampaignRecord: vi.fn(),
  getAppDatabase: vi.fn(() => ({})),
  listProductsForTenant: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db", () => ({
  createCampaignRecord: mocks.createCampaignRecord,
  getAppDatabase: mocks.getAppDatabase,
  listProductsForTenant: mocks.listProductsForTenant,
}));

describe("live proposal draft endpoint", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listProductsForTenant.mockReturnValue([{ name: "England Home Shirt" }]);
    mocks.createCampaignRecord.mockReturnValue({
      id: "campaign-1",
      name: "Goal kit bundle",
      status: "draft",
    });
  });

  it("returns 401 when unauthenticated", async () => {
    mocks.auth.mockResolvedValue(null);

    const response = await postDraft("400021507", "proposal-1");

    expect(response.status).toBe(401);
  });

  it("returns 403 for fan users", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "fan-1", role: "fan", tenantId: null },
    });

    const response = await postDraft("400021507", "proposal-1");

    expect(response.status).toBe(403);
  });

  it("returns 404 for uncovered matches", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "merchant-1", role: "merchandiser", tenantId: "england-retail" },
    });

    const response = await postDraft("400021510", "proposal-1");

    expect(response.status).toBe(404);
  });

  it("returns 404 for forged proposal IDs", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "merchant-1", role: "merchandiser", tenantId: "england-retail" },
    });

    const response = await postDraft("400021507", "forged-proposal");

    expect(response.status).toBe(404);
  });

  it("creates a draft campaign for a merchandiser from a canonical proposal", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "merchant-1", role: "merchandiser", tenantId: "england-retail" },
    });

    const response = await postDraft("400021507", "400021507-0-proposal-1");
    const payload = await response.json();

    expect(response.status).toBe(201);
    expect(payload.proposal).toMatchObject({
      campaignId: "campaign-1",
      status: "drafted",
    });
    expect(mocks.createCampaignRecord).toHaveBeenCalled();
  });
});

function postDraft(matchId: string, proposalId: string) {
  return POST(new NextRequest("http://localhost/api/matchday-live"), {
    params: Promise.resolve({ matchId, proposalId }),
  });
}
```

- [ ] **Step 5: Run failing endpoint tests**

Run:

```bash
npm test -- src/app/api/matchday-live/[matchId]/proposals/[proposalId]/draft/route.test.ts
```

Expected: FAIL because route does not exist.

- [ ] **Step 6: Implement endpoint**

Create `src/app/api/matchday-live/[matchId]/proposals/[proposalId]/draft/route.ts`:

```ts
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import { canAccessAdmin } from "@/lib/authz";
import { createCampaignRecord, getAppDatabase, listProductsForTenant } from "@/lib/db";
import { getLiveCoverageForMatch } from "@/lib/matchday-live/coverage";
import { proposalToCampaignDraftInput } from "@/lib/matchday-live/campaign-drafts";
import { loadLiveMatchPackage } from "@/lib/matchday-live/loader";
import { produceMerchantProposals } from "@/lib/matchday-live/merchant-agent";
import { reduceLiveMatchToIndex } from "@/lib/matchday-live/reducer";

export const runtime = "nodejs";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ matchId: string; proposalId: string }> },
) {
  const session = await auth();
  const user = session?.user;

  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (!canAccessAdmin(user) || !user.tenantId) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { matchId, proposalId } = await context.params;
  const coverage = getLiveCoverageForMatch(matchId);
  if (!coverage) return NextResponse.json({ message: "Live coverage not found" }, { status: 404 });

  const liveMatch = await loadLiveMatchPackage(matchId);
  if (!liveMatch) return NextResponse.json({ message: "Live coverage not found" }, { status: 404 });

  const state = reduceLiveMatchToIndex(liveMatch, liveMatch.events.length - 1);
  const proposal = produceMerchantProposals({ liveMatch, state }).find(
    (candidate) => candidate.id === proposalId,
  );
  if (!proposal) return NextResponse.json({ message: "Proposal not found" }, { status: 404 });

  const db = getAppDatabase();
  const productNames = listProductsForTenant(db, user.tenantId).map((product) => product.name);
  if (!productNames.includes(proposal.featuredProduct)) {
    return NextResponse.json({ message: "Proposal product was not found" }, { status: 400 });
  }

  const campaign = createCampaignRecord(
    db,
    { id: user.id, role: user.role, tenantId: user.tenantId },
    proposalToCampaignDraftInput({
      createdByUserId: user.id,
      finalWhistleAt: coverage.match.kickoffUtc,
      matchLabel: coverage.label,
      proposal,
      tenantId: user.tenantId,
    }),
  );

  return NextResponse.json(
    { campaign, proposal: { campaignId: campaign.id, id: proposal.id, status: "drafted" } },
    { status: 201 },
  );
}
```

Add idempotency after the first green pass by introducing a helper or query that detects an existing draft with the same tenant, target match, name, and product. Test it before implementing it.

- [ ] **Step 7: Run mapper and endpoint tests**

Run:

```bash
npm test -- src/lib/matchday-live/campaign-drafts.test.ts src/app/api/matchday-live/[matchId]/proposals/[proposalId]/draft/route.test.ts
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/lib/matchday-live/campaign-drafts.ts src/lib/matchday-live/campaign-drafts.test.ts src/app/api/matchday-live/[matchId]/proposals/[proposalId]/draft
git commit -m "Create draft campaigns from live proposals"
```

## Task 10: Fan And Merchant Live Routes

**Files:**
- Create: `src/app/matchday/live/[matchId]/page.tsx`
- Create: `src/app/admin/live/[matchId]/page.tsx`
- Test: `src/app/matchday/live/[matchId]/page.test.tsx`
- Test: `src/app/admin/live/[matchId]/page.test.tsx`

- [ ] **Step 1: Write failing route tests**

Create `src/app/matchday/live/[matchId]/page.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import FanLivePage from "./page";

vi.mock("@/lib/authz", () => ({
  requireUser: vi.fn(async () => ({
    email: "fan@example.com",
    id: "fan-1",
    name: "Fan",
    role: "fan",
    tenantId: null,
  })),
}));
vi.mock("@/app/components/live/matchday-live-hud", () => ({
  MatchdayLiveHud: ({ role }: { role: string }) => <div>live hud {role}</div>,
}));

describe("fan live page", () => {
  it("renders the fan HUD for covered matches", async () => {
    render(await FanLivePage({ params: Promise.resolve({ matchId: "400021507" }) }));
    expect(screen.getByText("live hud fan")).toBeInTheDocument();
  });
});
```

Create `src/app/admin/live/[matchId]/page.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MerchantLivePage from "./page";

vi.mock("@/lib/authz", () => ({
  requireAdmin: vi.fn(async () => ({
    email: "merchant@example.com",
    id: "merchant-1",
    name: "Merchant",
    role: "merchandiser",
    tenantId: "england-retail",
  })),
}));
vi.mock("@/lib/db", () => ({
  getAppDatabase: vi.fn(() => ({})),
  listProductsForTenant: vi.fn(() => []),
}));
vi.mock("@/app/components/live/matchday-live-hud", () => ({
  MatchdayLiveHud: ({ role }: { role: string }) => <div>live hud {role}</div>,
}));

describe("merchant live page", () => {
  it("renders the merchant HUD for covered matches", async () => {
    render(await MerchantLivePage({ params: Promise.resolve({ matchId: "400021507" }) }));
    expect(screen.getByText("live hud merchant")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run failing route tests**

Run:

```bash
npm test -- src/app/matchday/live/[matchId]/page.test.tsx src/app/admin/live/[matchId]/page.test.tsx
```

Expected: FAIL because pages do not exist.

- [ ] **Step 3: Implement fan route**

Create `src/app/matchday/live/[matchId]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import TopNavigation from "@/app/components/shell/top-navigation";
import { MatchdayLiveHud } from "@/app/components/live/matchday-live-hud";
import { requireUser } from "@/lib/authz";
import { getLiveCoverageForMatch } from "@/lib/matchday-live/coverage";
import { loadLiveMatchPackage } from "@/lib/matchday-live/loader";

export default async function FanLivePage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const user = await requireUser();
  const { matchId } = await params;
  const coverage = getLiveCoverageForMatch(matchId);
  const liveMatch = await loadLiveMatchPackage(matchId);

  if (!coverage || !liveMatch) {
    notFound();
  }

  return (
    <>
      <TopNavigation user={user} variant="storefront" />
      <MatchdayLiveHud coverage={coverage} liveMatch={liveMatch} role="fan" user={user} />
    </>
  );
}
```

- [ ] **Step 4: Implement merchant route**

Create `src/app/admin/live/[matchId]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import TopNavigation from "@/app/components/shell/top-navigation";
import { MatchdayLiveHud } from "@/app/components/live/matchday-live-hud";
import { requireAdmin } from "@/lib/authz";
import { getAppDatabase, listProductsForTenant } from "@/lib/db";
import { getLiveCoverageForMatch } from "@/lib/matchday-live/coverage";
import { loadLiveMatchPackage } from "@/lib/matchday-live/loader";

export default async function MerchantLivePage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const user = await requireAdmin();
  const { matchId } = await params;
  const coverage = getLiveCoverageForMatch(matchId);
  const liveMatch = await loadLiveMatchPackage(matchId);

  if (!coverage || !liveMatch || !user.tenantId) {
    notFound();
  }

  const products = listProductsForTenant(getAppDatabase(), user.tenantId);

  return (
    <>
      <TopNavigation user={user} variant="admin" />
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatch}
        products={products}
        role="merchant"
        user={user}
      />
    </>
  );
}
```

- [ ] **Step 5: Run route tests**

Run:

```bash
npm test -- src/app/matchday/live/[matchId]/page.test.tsx src/app/admin/live/[matchId]/page.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app/matchday/live src/app/admin/live
git commit -m "Add authenticated live match routes"
```

## Task 11: Shared Matchday Live HUD

**Files:**
- Create: `src/app/components/live/*.tsx`
- Create: `src/app/components/live/use-replay-clock.ts`
- Test: `src/app/components/live/matchday-live-hud.test.tsx`

- [ ] **Step 1: Write failing HUD tests**

Create `src/app/components/live/matchday-live-hud.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MatchdayLiveHud } from "./matchday-live-hud";
import { getLiveCoverageForMatch } from "@/lib/matchday-live/coverage";
import type { LiveMatchPackage } from "@/lib/matchday-live/schema";

const coverage = getLiveCoverageForMatch("400021507")!;
const liveMatch: LiveMatchPackage = {
  context: {
    lastHeadToHead: "England 1-0 Croatia",
    recentForm: { away: ["D"], home: ["W"] },
    teamAverages: {
      away: { passAccuracy: 80, possession: 48, shots: 9, tackles: 14, xg: 1 },
      home: { passAccuracy: 85, possession: 52, shots: 12, tackles: 16, xg: 1.4 },
    },
    topScorers: { away: ["Croatia Player 9"], home: ["England Player 9"] },
    tournamentImpact: ["Winner leads Group L."],
  },
  events: [
    {
      id: "event-1",
      index: 1,
      location: [60, 40],
      minute: 0,
      period: 1,
      second: 0,
      team: { id: 1, name: "England" },
      timestamp: "00:00:00.000",
      type: { id: 30, name: "Pass" },
    },
  ],
  fixture: {
    awayTeamCode: "CRO",
    awayTeamName: "Croatia",
    homeTeamCode: "ENG",
    homeTeamName: "England",
    id: "400021507",
    kickoffUtc: "2026-06-17T20:00:00Z",
  },
  generated: {
    eventCount: 1,
    generatorVersion: "1",
    scoreline: { away: 0, home: 0 },
    seed: "seed",
  },
};

const user = {
  email: "fan@example.com",
  id: "fan-1",
  name: "Fan",
  role: "fan" as const,
  tenantId: null,
};

describe("MatchdayLiveHud", () => {
  it("renders fan-facing panels without merchant-only controls", () => {
    render(<MatchdayLiveHud coverage={coverage} liveMatch={liveMatch} role="fan" user={user} />);

    expect(screen.getByText("England v Croatia")).toBeInTheDocument();
    expect(screen.getByText("Fan prediction")).toBeInTheDocument();
    expect(screen.queryByText("Proposal queue")).not.toBeInTheDocument();
  });

  it("renders merchant proposal queue and transparency ticker on merchant route", () => {
    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatch}
        products={[]}
        role="merchant"
        user={{ ...user, role: "merchandiser", tenantId: "england-retail" }}
      />,
    );

    expect(screen.getByText("Proposal queue")).toBeInTheDocument();
    expect(screen.getByText("Agent transparency")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run failing HUD tests**

Run:

```bash
npm test -- src/app/components/live/matchday-live-hud.test.tsx
```

Expected: FAIL because `matchday-live-hud.tsx` does not exist.

- [ ] **Step 3: Implement shared HUD shell and child components**

Implement `MatchdayLiveHud` with one shared layout. Use child components listed in the file structure. The parent should:

```tsx
"use client";

import { StorefrontThemeProvider } from "@/app/components/storefront/theme-provider";
import { reduceLiveMatchToIndex } from "@/lib/matchday-live/reducer";
import { produceFanInsight } from "@/lib/matchday-live/fan-agent";
import { produceMerchantProposals } from "@/lib/matchday-live/merchant-agent";
import { useReplayClock } from "./use-replay-clock";

export function MatchdayLiveHud({ coverage, liveMatch, products = [], role, user }) {
  const replay = useReplayClock({
    events: liveMatch.events,
    replayStartedAt: coverage.replayStartedAt,
  });
  const state = reduceLiveMatchToIndex(liveMatch, replay.eventIndex);
  const fanInsight = produceFanInsight({ liveMatch, state });
  const merchantProposals = role === "merchant"
    ? produceMerchantProposals({ liveMatch, state })
    : [];

  return (
    <StorefrontThemeProvider teamCode={coverage.primaryTeamCode}>
      <main className="matchday-live">
        <LiveScoreBar coverage={coverage} state={state} />
        <div className="matchday-live__grid">
          <section aria-label="Live pitch and timeline" className="matchday-live__pitch-column">
            <LivePitch state={state} />
            <LiveTimeline timeline={state.timeline} />
          </section>
          <section aria-label="Fan live intelligence" className="matchday-live__centre-column">
            <LiveStatTileGrid context={liveMatch.context} state={state} />
            <FanPredictionPanel insight={fanInsight} />
          </section>
          {role === "merchant" ? (
            <section aria-label="Merchant live intelligence" className="matchday-live__merchant-column">
              <MerchantProposalQueue proposals={merchantProposals} />
            </section>
          ) : null}
        </div>
        {role === "merchant" ? (
          <AgentTransparencyTicker
            events={[
              {
                eventIndex: state.currentEvent?.index ?? 0,
                id: `${state.currentEvent?.index ?? 0}-fallback`,
                message: "Deterministic live producers are ready while Codex turns stream.",
                source: "fan-agent",
                tick: state.currentEvent?.index ?? 0,
                timestampLabel: `${state.clock.minute}:${String(state.clock.second).padStart(2, "0")}`,
              },
            ]}
          />
        ) : null}
      </main>
    </StorefrontThemeProvider>
  );
}
```

Implement the imported child components in the same task. Each child receives props only from the parent snapshot and must not load live data independently.

- [ ] **Step 4: Run HUD tests**

Run:

```bash
npm test -- src/app/components/live/matchday-live-hud.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/components/live src/app/globals.css
git commit -m "Build shared matchday live HUD"
```

## Task 12: Fixture Navigation Gating

**Files:**
- Modify: `src/app/storefront.tsx`
- Modify: `src/app/components/storefront/fixture-explorer.tsx`
- Modify: `src/app/components/storefront/fixture-card.tsx`
- Modify: `src/app/matchday-dashboard.tsx`
- Test: `src/app/components/storefront/fixture-card.test.tsx`
- Test: `src/app/components/storefront/fixture-explorer.test.tsx`
- Test: update `src/app/storefront.test.tsx`
- Test: update `src/app/matchday-dashboard.test.tsx`

- [ ] **Step 1: Write failing fixture-card tests**

Create or extend fixture card tests:

```tsx
it("links covered fixtures to the fan live route", () => {
  render(<FixtureCard liveHref="/matchday/live/400021507" liveStatus="covered" match={englandCroatiaMatch} />);
  expect(screen.getByRole("link", { name: /watch live/i })).toHaveAttribute("href", "/matchday/live/400021507");
});

it("shows no live coverage for uncovered fixtures", () => {
  render(<FixtureCard liveStatus="uncovered" match={ghanaPanamaMatch} />);
  expect(screen.getByText("No live coverage")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /watch live/i })).not.toBeInTheDocument();
});
```

- [ ] **Step 2: Run failing navigation tests**

Run:

```bash
npm test -- src/app/components/storefront/fixture-card.test.tsx src/app/storefront.test.tsx src/app/matchday-dashboard.test.tsx
```

Expected: FAIL because props/UI do not exist.

- [ ] **Step 3: Modify fixture card props**

Update `FixtureCardProps`:

```ts
liveHref?: string | null;
liveStatus?: "covered" | "uncovered";
```

Render a live affordance in the existing action area:

```tsx
{liveStatus === "covered" && liveHref ? (
  <Link className="matchday-button-primary px-3 py-2 text-sm" href={liveHref}>
    Watch live
  </Link>
) : (
  <span className="rounded-full border border-[#12130f]/14 px-3 py-2 text-sm font-bold text-slate-500">
    No live coverage
  </span>
)}
```

Import `Link` from `next/link`.

- [ ] **Step 4: Pass coverage metadata through explorer and storefront**

Update `FixtureExplorerProps`:

```ts
liveCoverageByMatchId?: Record<string, { href: string; status: "covered" | "uncovered" }>;
```

When rendering each card:

```tsx
const liveCoverage = liveCoverageByMatchId[match.id] ?? { status: "uncovered" as const, href: "" };
<FixtureCard
  liveHref={liveCoverage.href}
  liveStatus={liveCoverage.status}
  favoriteTeamCode={favoriteTeamCode}
  isFollowed={followedIds.has(match.id)}
  isSelected={selectedMatchId === match.id}
  key={match.id}
  match={match}
  onSelect={onSelectMatch}
  onToggleFollow={onToggleFollow}
/>
```

In `storefront.tsx`, build the map from `getLiveCoverageSummaries()` and `getLiveRouteForMatch(matchId, "fan")`.

- [ ] **Step 5: Add admin live links**

In `matchday-dashboard.tsx`, add a compact admin live link beside covered fixture/campaign surfaces using `getLiveRouteForMatch(matchId, "merchant")`. Keep campaign creation unchanged.

- [ ] **Step 6: Run navigation tests**

Run:

```bash
npm test -- src/app/components/storefront/fixture-card.test.tsx src/app/storefront.test.tsx src/app/matchday-dashboard.test.tsx
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/app/storefront.tsx src/app/components/storefront/fixture-explorer.tsx src/app/components/storefront/fixture-card.tsx src/app/matchday-dashboard.tsx src/app/**/*.test.tsx
git commit -m "Link covered fixtures to live intelligence"
```

## Task 13: Browser Verification And Quality Gate

**Files:**
- No production code unless verification reveals issues.

- [ ] **Step 1: Run focused live tests**

Run:

```bash
npm test -- src/lib/matchday-live src/app/components/live src/app/api/matchday-live
```

Expected: PASS.

- [ ] **Step 2: Run full test suite**

Run:

```bash
npm test
```

Expected: PASS.

- [ ] **Step 3: Run static checks**

Run:

```bash
npm run typecheck
npm run lint
```

Expected: PASS.

- [ ] **Step 4: Run production build**

Run:

```bash
npm run build
```

Expected: PASS.

- [ ] **Step 5: Start dev server**

Run:

```bash
npm run dev
```

Expected: local Next dev server starts. If port 3000 is busy, use the printed alternate port.

- [ ] **Step 6: Browser smoke test**

Use the Browser plugin to verify:

- `/matchday/live/400021507` redirects unauthenticated users to login or shows the expected Auth.js gate.
- signed-in fan can view `/matchday/live/400021507`.
- signed-in merchandiser can view `/admin/live/400021507`.
- fan HUD has no proposal queue or transparency ticker.
- merchant HUD has proposal queue and transparency ticker.
- desktop layout has top bar, pitch/timeline, stat/prediction column, merchant column.
- mobile layout stacks without overlap.
- covered fixture cards link to live routes.
- uncovered fixture cards show "No live coverage".

- [ ] **Step 7: Commit verification fixes**

If browser verification required fixes, stage the exact files changed in that verification pass:

```bash
git status --short
git add src/app/components/live src/app/globals.css src/app/components/storefront src/app/storefront.tsx src/app/matchday-dashboard.tsx
git commit -m "Polish matchday live verification issues"
```

Expected: no uncommitted production/test changes remain.

## Execution Notes

- Use TDD. For every behavior task, write the failing test and run it before implementation.
- Keep generated JSON deterministic and committed.
- Do not add live sports API calls.
- Do not build a separate merchant HUD.
- Do not let Codex turn output mutate score, clock, replay position, or publish campaigns.
- Codex App Server turns are v1 requirements, but per-event turns are not.
- Keep money in minor units until the UI boundary.
- Server authorization must guard campaign draft creation before persistence.
