import { describe, expect, it } from "vitest";
import { produceFanInsight } from "./fan-agent";
import { loadLiveMatchPackage } from "./loader";
import { reduceLiveMatchToIndex } from "./reducer";

describe("fan live agent fallback", () => {
  it("produces deterministic prediction and rationale from reduced state", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 80);

    const insight = produceFanInsight({ liveMatch, state });
    const repeatedInsight = produceFanInsight({ liveMatch, state });
    const visibleText = [
      insight.predictedScore,
      ...insight.rationaleTokens,
      ...insight.tournamentImpact,
    ].join(" ");

    expect(insight).toEqual(repeatedInsight);
    expect(insight.predictedScore).toMatch(/\d-\d/);
    expect(
      insight.probabilities.homeWin + insight.probabilities.draw + insight.probabilities.awayWin,
    ).toBe(100);
    expect(insight.rationaleTokens.length).toBeGreaterThan(3);
    expect(insight.rationaleTokens.join(" ")).toContain(liveMatch.fixture.homeTeamName);
    expect(insight.tournamentImpact.length).toBeGreaterThan(0);
    expect(visibleText).not.toMatch(/\bhome\b|\baway\b/i);
    expect(visibleText).not.toMatch(/local model|synthetic|demo context|fallback|deterministic/i);
  });

  it("uses natural early-match rationale before either team has chance volume", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 0);

    const insight = produceFanInsight({ liveMatch, state });
    const rationale = insight.rationaleTokens.join(" ");

    expect(rationale).toContain("first clear opening");
    expect(rationale).not.toMatch(/0 shots|0 on target|0\.00 xG|local model/i);
  });
});
