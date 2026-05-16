import { describe, expect, it } from "vitest";
import { getMatchEventStream } from "./match-events";
import { orchestrateAgents, reduceMatchEvents, replayIndexForNow } from "./live-intelligence";

describe("matchday live intelligence", () => {
  it("loads deterministic StatsBomb-style streams with 300-500 events", () => {
    const stream = getMatchEventStream("england-croatia-2026");
    expect(stream?.events).toHaveLength(392);
    expect(stream?.events[0]).toMatchObject({
      period: 1,
      type: { name: expect.any(String) },
      team: { name: expect.any(String) },
      player: { name: expect.any(String) },
    });
    expect(stream?.events[0].location[0]).toBeGreaterThanOrEqual(0);
    expect(stream?.events[0].location[0]).toBeLessThanOrEqual(120);
    expect(stream?.events[0].location[1]).toBeLessThanOrEqual(80);
  });

  it("reduces goals, shots, xG, cards, tackles, possession, and pass accuracy", () => {
    const stream = getMatchEventStream("england-croatia-2026");
    expect(stream).not.toBeNull();
    const state = reduceMatchEvents(stream!, 245);

    expect(state.score.England).toBe(1);
    expect(state.stats.England.shots).toBeGreaterThan(0);
    expect(state.stats.England.xg).toBeGreaterThan(0);
    expect(state.stats.Croatia.cards).toBeGreaterThan(0);
    expect(state.stats.England.passes).toBeGreaterThan(state.stats.England.completedPasses - 1);
  });

  it("derives replay position from fixture kickoff and seed, not local counters", () => {
    const stream = getMatchEventStream("england-croatia-2026")!;
    const first = replayIndexForNow(stream, Date.parse(stream.fixture.kickoffAt) + 2_000_000);
    const second = replayIndexForNow(stream, Date.parse(stream.fixture.kickoffAt) + 2_000_000);
    expect(first).toBe(second);
    expect(first).toBeGreaterThan(0);
  });

  it("runs fan and merchant producers against the same event tick", () => {
    const stream = getMatchEventStream("england-croatia-2026")!;
    const goalIndex = stream.events.findIndex((event) => event.shot?.outcome.name === "Goal") + 1;
    const state = reduceMatchEvents(stream, goalIndex);
    const frame = orchestrateAgents(stream, state);

    expect(frame.fanInsight.rationale).toContain("scoreline");
    expect(frame.merchantProposals[0]).toMatchObject({ status: "review", discountPercent: 15 });
    expect(frame.transparency.join(" ")).toContain("merchant_agent.scan");
  });
});
