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
    expect(getLiveRouteForMatch("400021507", "merchant")).toBe(
      "/admin/live/400021507",
    );
    expect(getLiveRouteForMatch("missing", "fan")).toBeNull();
  });

  it("returns false for fixtures without generated live coverage", () => {
    expect(hasLiveCoverage("400021510")).toBe(false);
  });
});
