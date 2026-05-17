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

    for (const entry of manifest.matches) {
      expect(entry).toEqual({
        eventCount: expect.any(Number),
        fixtureHash: expect.any(String),
        generatorVersion: expect.any(String),
        matchId: expect.any(String),
        scoreline: {
          away: expect.any(Number),
          home: expect.any(Number),
        },
        seed: expect.any(String),
      });
    }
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
      expect(liveMatch.events.some((event) => event.pass?.type?.name === "Goal Kick")).toBe(true);

      for (const event of liveMatch.events) {
        expect([1, 2]).toContain(event.period);

        const locations = [event.location, event.pass?.end_location, event.carry?.end_location, event.shot?.end_location];

        for (const location of locations) {
          if (location === undefined) {
            continue;
          }

          expect(location[0]).toBeGreaterThanOrEqual(0);
          expect(location[0]).toBeLessThanOrEqual(120);
          expect(location[1]).toBeGreaterThanOrEqual(0);
          expect(location[1]).toBeLessThanOrEqual(80);
        }
      }

      const goalShots = liveMatch.events.filter(
        (event) => event.type.name === "Shot" && event.shot?.outcome.name === "Goal",
      );
      const homeGoals = goalShots.filter((event) => event.team.name === liveMatch.fixture.homeTeamName).length;
      const awayGoals = goalShots.filter((event) => event.team.name === liveMatch.fixture.awayTeamName).length;

      expect(homeGoals).toBe(liveMatch.generated.scoreline.home);
      expect(awayGoals).toBe(liveMatch.generated.scoreline.away);

      const eventIds = new Set<string>();
      let previousReplaySecond = -1;
      let previousTimestampSecond = -1;
      const halfEndIndex = liveMatch.events.findIndex((event) => event.type.name === "Half End");

      expect(halfEndIndex).toBeGreaterThan(0);
      expect(halfEndIndex).toBeLessThan(liveMatch.events.length - 1);
      expect(liveMatch.events[halfEndIndex - 1].period).toBe(1);
      expect(liveMatch.events[halfEndIndex].period).toBe(1);
      expect(liveMatch.events[halfEndIndex + 1].period).toBe(2);
      expect(liveMatch.events[halfEndIndex + 1].type.name).toBe("Half Start");

      liveMatch.events.forEach((event, index) => {
        expect(event.index).toBe(index + 1);
        expect(eventIds.has(event.id)).toBe(false);
        eventIds.add(event.id);

        const replaySecond = replaySecondFor(event);
        const timestampSecond = timestampSecondFor(event.timestamp);

        expect(replaySecond).toBeGreaterThanOrEqual(previousReplaySecond);
        expect(timestampSecond).toBeGreaterThanOrEqual(previousTimestampSecond);
        previousReplaySecond = replaySecond;
        previousTimestampSecond = timestampSecond;
      });
    }
  });

  it("keeps broadcast-facing static context free of implementation/demo disclaimers", async () => {
    for (const coverage of getLiveCoverageSummaries()) {
      const mod = await packages[coverage.matchId as keyof typeof packages]();
      const liveMatch = validateLiveMatchPackage(mod.default);
      const visibleContext = [
        liveMatch.context.lastHeadToHead,
        ...liveMatch.context.tournamentImpact,
      ].join(" ");

      expect(visibleContext).not.toMatch(
        /synthetic|demo context|modelled from|local .*fixture|[a-f0-9]{8}:/i,
      );
    }
  });
});

function replaySecondFor(event: { minute: number; period: number; second: number }) {
  const periodOffset = event.period === 1 ? 0 : 45 * 60;
  const periodMinute = event.period === 1 ? event.minute : Math.max(0, event.minute - 45);

  return periodOffset + periodMinute * 60 + event.second;
}

function timestampSecondFor(timestamp: string) {
  const parts = timestamp.split(":").map((part) => Number.parseInt(part, 10));

  return parts[0] * 60 * 60 + parts[1] * 60 + parts[2];
}
