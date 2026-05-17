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

  it("rejects unknown event type names", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        events: [
          {
            ...validPackage.events[0],
            type: { id: 99, name: "Dance Break" },
          },
        ],
      }),
    ).toThrow("Event type must be one of");
  });

  it("rejects periods outside normal time halves", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        events: [{ ...validPackage.events[0], period: 3 }, validPackage.events[1]],
      }),
    ).toThrow("event.period must be 1 or 2");
  });

  it("rejects malformed event coordinates before checking pitch bounds", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        events: [{ ...validPackage.events[0], location: [60, Number.NaN] }],
      }),
    ).toThrow("Event location must include two or three finite numeric coordinates");
  });

  it("rejects non-finite shot xG before range checking", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        events: [
          {
            ...validPackage.events[1],
            shot: { ...validPackage.events[1].shot, statsbomb_xg: Number.NaN },
          },
        ],
      }),
    ).toThrow("Shot xG must be a finite number");
  });

  it("rejects generated event counts that do not match events", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        generated: { ...validPackage.generated, eventCount: 3 },
      }),
    ).toThrow("generated.eventCount must match events length");
  });

  it("rejects invalid generated scorelines", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        generated: {
          ...validPackage.generated,
          scoreline: { away: 0, home: -1 },
        },
      }),
    ).toThrow("generated.scoreline.home must be a non-negative integer");
  });

  it("rejects missing fixture strings", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        fixture: { ...validPackage.fixture, id: "" },
      }),
    ).toThrow("fixture.id must be a non-empty string");
  });

  it("rejects invalid nullable fixture fields", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        fixture: { ...validPackage.fixture, awayTeamCode: 123 },
      }),
    ).toThrow("fixture.awayTeamCode must be a string or null");
  });

  it("rejects context arrays with non-string values", () => {
    expect(() =>
      validateLiveMatchPackage({
        ...validPackage,
        context: {
          ...validPackage.context,
          recentForm: { ...validPackage.context.recentForm, home: ["W", 1] },
        },
      }),
    ).toThrow("context.recentForm.home must be an array of strings");
  });
});
