import { describe, expect, it } from "vitest";
import { loadLiveMatchPackage } from "./loader";
import { reduceLiveMatchToIndex } from "./reducer";
import type { LiveMatchEvent, LiveMatchPackage } from "./schema";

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

  it("tracks generated goal scoreline, cards, tackles, and current match beat", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");

    const state = reduceLiveMatchToIndex(liveMatch, liveMatch.events.length - 1);

    expect(state.score).toEqual(liveMatch.generated.scoreline);
    expect(state.stats.home.cards + state.stats.away.cards).toBeGreaterThan(0);
    expect(state.stats.home.tackles + state.stats.away.tackles).toBeGreaterThan(0);
    expect(state.stats.home.passAccuracy).toBeGreaterThan(0);
    expect(state.stats.away.passAccuracy).toBeGreaterThan(0);
    expect(state.timeline.map((item) => item.kind)).toEqual(
      expect.arrayContaining(["card", "goal", "half-time", "set-piece", "shot", "substitution"]),
    );
    expect(state.currentEvent?.id).toBe(liveMatch.events.at(-1)?.id);
    expect(state.clock).toMatchObject({
      minute: liveMatch.events.at(-1)?.minute,
      period: liveMatch.events.at(-1)?.period,
      second: liveMatch.events.at(-1)?.second,
    });
    expect(state.recentLocations.length).toBeGreaterThan(0);
    expect(state.momentum.value).toBeGreaterThanOrEqual(-100);
    expect(state.momentum.value).toBeLessThanOrEqual(100);
  });

  it("attributes momentum to the pressure-owning side when the current event belongs to the other team", () => {
    const liveMatch = createSyntheticPackage([
      createEvent({ index: 1, location: [104, 40], team: "home", type: "Shot", xg: 0.7 }),
      createEvent({ index: 2, location: [106, 39], team: "home", type: "Shot", xg: 0.6 }),
      createEvent({ index: 3, location: [32, 44], team: "away", type: "Pass" }),
    ]);

    const state = reduceLiveMatchToIndex(liveMatch, liveMatch.events.length - 1);

    expect(state.currentEvent?.team.name).toBe("Croatia");
    expect(state.momentum).toMatchObject({
      label: "England pressure",
      teamName: "England",
    });
    expect(state.momentum.value).toBeGreaterThan(0);
  });

  it("uses neutral momentum fallback labels when fixture team names are null", () => {
    const homePressureMatch = createSyntheticPackage(
      [
        createEvent({ index: 1, team: "home", type: "Shot", xg: 0.7 }),
        createEvent({ index: 2, team: "home", type: "Shot", xg: 0.6 }),
      ],
      { awayTeamName: null, homeTeamName: null },
    );
    const awayPressureMatch = createSyntheticPackage(
      [
        createEvent({ index: 1, team: "home", type: "Pass" }),
        createEvent({ index: 2, team: "away", type: "Shot", xg: 0.7 }),
        createEvent({ index: 3, team: "away", type: "Shot", xg: 0.6 }),
      ],
      { awayTeamName: null, homeTeamName: null },
    );

    const homePressure = reduceLiveMatchToIndex(
      homePressureMatch,
      homePressureMatch.events.length - 1,
    );
    const awayPressure = reduceLiveMatchToIndex(
      awayPressureMatch,
      awayPressureMatch.events.length - 1,
    );

    expect(homePressure.momentum).toMatchObject({
      label: "Primary team pressure",
      teamName: null,
    });
    expect(awayPressure.momentum).toMatchObject({
      label: "Secondary team pressure",
      teamName: null,
    });
    expect([homePressure.momentum.label, awayPressure.momentum.label]).not.toContain(
      "Home pressure",
    );
    expect([homePressure.momentum.label, awayPressure.momentum.label]).not.toContain(
      "Away pressure",
    );
  });

  it("accumulates xG without per-shot rounding drift", () => {
    const liveMatch = createSyntheticPackage([
      createEvent({ index: 1, team: "home", type: "Shot", xg: 0.015 }),
      createEvent({ index: 2, team: "home", type: "Shot", xg: 0.015 }),
      createEvent({ index: 3, team: "home", type: "Shot", xg: 0.015 }),
    ]);

    const state = reduceLiveMatchToIndex(liveMatch, liveMatch.events.length - 1);

    expect(state.stats.home.xg).toBeCloseTo(0.045, 5);
  });

  it("locks exact synthetic reducer math for team attribution, possession, stats, and recent trail", () => {
    const liveMatch = createSyntheticPackage([
      createEvent({ index: 1, location: [1, 1], team: "home", type: "Pass" }),
      createEvent({
        index: 2,
        location: [2, 2],
        passOutcome: "Incomplete",
        team: "home",
        type: "Pass",
      }),
      createEvent({ index: 3, location: [3, 3], team: "away", type: "Pass" }),
      createEvent({ index: 4, location: [4, 4], shotOutcome: "Goal", team: "home", type: "Shot", xg: 0.2 }),
      createEvent({ index: 5, location: [5, 5], shotOutcome: "Saved", team: "away", type: "Shot", xg: 0.1 }),
      createEvent({ index: 6, location: [6, 6], shotOutcome: "Off T", team: "away", type: "Shot", xg: 0.05 }),
      createEvent({ index: 7, location: [7, 7], team: "home", type: "Duel" }),
      createEvent({ index: 8, location: [8, 8], team: "away", type: "Duel" }),
      ...Array.from({ length: 10 }, (_, index) =>
        createEvent({
          index: index + 9,
          location: [index + 9, index + 9],
          team: index < 6 ? "home" : "away",
          type: "Carry",
        }),
      ),
    ]);

    const state = reduceLiveMatchToIndex(liveMatch, liveMatch.events.length - 1);

    expect(state.score).toEqual({ away: 0, home: 1 });
    expect(state.possession).toEqual({ away: 44, home: 56 });
    expect(state.stats.home).toMatchObject({
      passAccuracy: 50,
      passesAttempted: 2,
      passesCompleted: 1,
      shots: 1,
      shotsOnTarget: 1,
      tackles: 1,
    });
    expect(state.stats.away).toMatchObject({
      passAccuracy: 100,
      passesAttempted: 1,
      passesCompleted: 1,
      shots: 2,
      shotsOnTarget: 1,
      tackles: 1,
    });
    expect(state.recentLocations).toHaveLength(16);
    expect(state.recentLocations[0]).toMatchObject({ teamName: "Croatia", x: 3, y: 3 });
    expect(state.recentLocations.at(-1)).toMatchObject({ teamName: "Croatia", x: 18, y: 18 });
  });
});

type SyntheticEventOptions = {
  index: number;
  location?: [number, number];
  passOutcome?: "Incomplete" | null;
  shotOutcome?: "Goal" | "Off T" | "Saved";
  team: "away" | "home";
  type: "Carry" | "Duel" | "Pass" | "Shot";
  xg?: number;
};

function createSyntheticPackage(
  events: LiveMatchEvent[],
  fixtureOverrides: Partial<LiveMatchPackage["fixture"]> = {},
): LiveMatchPackage {
  return {
    context: {
      lastHeadToHead: "Synthetic 0-0 fixture",
      recentForm: { away: [], home: [] },
      teamAverages: {
        away: { passAccuracy: 80, possession: 50, shots: 10, tackles: 10, xg: 1 },
        home: { passAccuracy: 80, possession: 50, shots: 10, tackles: 10, xg: 1 },
      },
      topScorers: { away: [], home: [] },
      tournamentImpact: [],
    },
    events,
    fixture: {
      awayTeamCode: "AWY",
      awayTeamName: "Croatia",
      homeTeamCode: "HOM",
      homeTeamName: "England",
      id: "synthetic",
      kickoffUtc: "2026-06-17T20:00:00Z",
      ...fixtureOverrides,
    },
    generated: {
      eventCount: events.length,
      generatorVersion: "test",
      scoreline: { away: 0, home: 0 },
      seed: "synthetic",
    },
  };
}

function createEvent(options: SyntheticEventOptions): LiveMatchEvent {
  const team = options.team === "home" ? { id: 1, name: "England" } : { id: 2, name: "Croatia" };
  const event: LiveMatchEvent = {
    id: `synthetic-${options.index}`,
    index: options.index,
    minute: options.index,
    period: 1,
    second: 0,
    team,
    timestamp: `00:${String(options.index).padStart(2, "0")}:00.000`,
    type: getEventType(options.type),
  };

  if (options.location) {
    event.location = options.location;
  }

  if (options.type === "Carry") {
    event.carry = { end_location: options.location ?? [60, 40] };
  }

  if (options.type === "Duel") {
    event.duel = {
      outcome: { id: 1, name: "Won" },
      type: { id: 1, name: "Tackle" },
    };
  }

  if (options.type === "Pass") {
    event.pass = {
      end_location: options.location ?? [60, 40],
      outcome:
        options.passOutcome === "Incomplete"
          ? { id: 1, name: "Incomplete" }
          : null,
    };
  }

  if (options.type === "Shot") {
    event.shot = {
      end_location: [120, 40],
      outcome: { id: 1, name: options.shotOutcome ?? "Saved" },
      statsbomb_xg: options.xg ?? 0.1,
    };
  }

  return event;
}

function getEventType(type: SyntheticEventOptions["type"]): LiveMatchEvent["type"] {
  const ids = {
    Carry: 43,
    Duel: 4,
    Pass: 30,
    Shot: 16,
  } satisfies Record<SyntheticEventOptions["type"], number>;

  return { id: ids[type], name: type };
}
