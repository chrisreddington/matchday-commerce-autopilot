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
});
