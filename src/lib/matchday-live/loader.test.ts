import { describe, expect, it, vi } from "vitest";

import { loadLiveMatchPackage } from "./loader";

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
      second: 0,
      team: { id: 1, name: "England" },
      timestamp: "00:00:00.000",
      type: { id: 30, name: "Pass" },
      pass: {
        end_location: [64, 42],
        outcome: null,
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
    eventCount: 1,
    generatorVersion: "1",
    scoreline: { away: 0, home: 1 },
    seed: "seed",
  },
};

describe("live match loader", () => {
  it("loads generated live coverage for England v Croatia", async () => {
    const loadGeneratedMatchPackage = vi.fn().mockResolvedValue(validPackage);

    await expect(loadLiveMatchPackage("400021507", loadGeneratedMatchPackage)).resolves.toMatchObject({
      events: [{ index: 1 }],
      fixture: { id: "400021507" },
      generated: { eventCount: 1 },
    });
    expect(loadGeneratedMatchPackage).toHaveBeenCalledWith("400021507");
  });

  it("rejects covered generated packages that fail schema validation", async () => {
    const loadGeneratedMatchPackage = vi.fn().mockResolvedValue({
      ...validPackage,
      context: {
        ...validPackage.context,
        recentForm: { ...validPackage.context.recentForm, home: ["W", 1] },
      },
    });

    await expect(loadLiveMatchPackage("400021507", loadGeneratedMatchPackage)).rejects.toThrow(
      "context.recentForm.home must be an array of strings",
    );
  });

  it("returns null for uncovered matches", async () => {
    const loadGeneratedMatchPackage = vi.fn().mockResolvedValue(validPackage);

    await expect(loadLiveMatchPackage("400021510", loadGeneratedMatchPackage)).resolves.toBeNull();
    expect(loadGeneratedMatchPackage).not.toHaveBeenCalled();
  });
});
