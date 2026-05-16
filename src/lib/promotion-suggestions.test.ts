import { describe, expect, it } from "vitest";
import { suggestPromotions } from "./promotion-suggestions";

describe("promotion suggestions", () => {
  it("creates deterministic matchday options from local fixture data", () => {
    expect(
      suggestPromotions({
        teamCode: "ENG",
        matchId: "400021507",
      }),
    ).toEqual([
      {
        label: "England win kit boost",
        match: "England v Croatia",
        targetTeamCode: "ENG",
        targetMatchId: "400021507",
        discountPercent: 20,
        minimumBasketValueMinor: 7500,
        requiredResult: "home-win",
        scoreSummary: "Final: England 2-1 Croatia (90+4)",
      },
      {
        label: "England final-whistle basket lift",
        match: "England v Croatia",
        targetTeamCode: "ENG",
        targetMatchId: "400021507",
        discountPercent: 15,
        minimumBasketValueMinor: 9000,
        requiredResult: "draw",
        scoreSummary: "Final: England 2-1 Croatia (90+4)",
      },
    ]);
  });

  it("returns no options when the team and match do not line up", () => {
    expect(
      suggestPromotions({
        teamCode: "ENG",
        matchId: "400021456",
      }),
    ).toEqual([]);
  });
});
