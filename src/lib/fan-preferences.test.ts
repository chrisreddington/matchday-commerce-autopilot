import { describe, expect, it } from "vitest";
import {
  getFavoriteTeamFixtures,
  getSelectedMatchContext,
  normalizeFollowedMatchIds,
} from "./fan-preferences";

describe("fan preference helpers", () => {
  it("dedupes followed match ids while preserving the first valid order", () => {
    expect(
      normalizeFollowedMatchIds([
        "400021507",
        "400021506",
        "400021507",
        "400021529",
        "400021506",
      ]),
    ).toEqual(["400021507", "400021506", "400021529"]);
  });

  it("ignores followed match ids that do not exist in local tournament fixtures", () => {
    expect(
      normalizeFollowedMatchIds([
        "400021507",
        "invented-match",
        "",
        "400021506",
      ]),
    ).toEqual(["400021507", "400021506"]);
  });

  it("returns favorite-team fixtures in chronological order", () => {
    const fixtures = getFavoriteTeamFixtures("ENG");

    expect(fixtures.map((fixture) => fixture.match.matchNumber)).toEqual([
      22, 45, 67,
    ]);
    expect(fixtures.map((fixture) => fixture.title)).toEqual([
      "England v Croatia",
      "England v Ghana",
      "Panama v England",
    ]);
  });

  it("builds selected match context from local fixtures only", () => {
    expect(getSelectedMatchContext("400021507", "ENG")).toMatchObject({
      id: "400021507",
      title: "England v Croatia",
      favoriteTeamRole: "home",
      opponentName: "Croatia",
      group: "L",
      venueLabel: "Dallas Stadium · Dallas",
    });

    expect(getSelectedMatchContext("invented-match", "ENG")).toBeNull();
  });
});
