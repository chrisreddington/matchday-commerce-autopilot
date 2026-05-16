import { describe, expect, it } from "vitest";
import {
  getSimulatedMatchScore,
  parseSimulatedMatchScore,
} from "./match-scores";

describe("simulated match scores", () => {
  it("parses local score text deterministically", () => {
    expect(
      parseSimulatedMatchScore(
        "matchId=400021507\nstatus=final\nminute=90+4\nhome=2\naway=1\n",
      ),
    ).toEqual({
      awayScore: 1,
      homeScore: 2,
      matchId: "400021507",
      minute: "90+4",
      status: "final",
    });
  });

  it("returns the local simulated score for a known fixture", () => {
    expect(getSimulatedMatchScore("400021507")).toMatchObject({
      homeScore: 2,
      awayScore: 1,
      status: "final",
    });
  });

  it("returns null for missing or malformed local score text", () => {
    expect(getSimulatedMatchScore("unknown")).toBeNull();
    expect(parseSimulatedMatchScore("matchId=broken\nstatus=final")).toBeNull();
  });
});
