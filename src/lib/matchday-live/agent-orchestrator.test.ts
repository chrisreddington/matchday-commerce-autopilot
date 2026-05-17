import { describe, expect, it } from "vitest";
import type { FanLiveTurn, MerchantLiveTurn } from "./codex-live-agents";
import { orchestrateFanLiveAgent, orchestrateLiveAgents } from "./agent-orchestrator";
import { loadLiveMatchPackage } from "./loader";
import { reduceLiveMatchToIndex } from "./reducer";

describe("live agent orchestrator", () => {
  it("starts fan and merchant turns concurrently from the same reduced event tick", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 50);
    const fanTurn = createDeferred<FanLiveTurn>();
    const merchantTurn = createDeferred<MerchantLiveTurn>();
    const started: Array<{ agent: "fan" | "merchant"; eventIndex: number; recentEvents: string[] }> =
      [];

    const orchestration = orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt", "Croatia Away Shirt"],
      runFanTurn: async ({ context, snapshot }) => {
        started.push({
          agent: "fan",
          eventIndex: snapshot.eventIndex,
          recentEvents: context.recentEvents,
        });

        return fanTurn.promise;
      },
      runMerchantTurn: async ({ context, snapshot }) => {
        started.push({
          agent: "merchant",
          eventIndex: snapshot.eventIndex,
          recentEvents: context.recentEvents,
        });
        expect(context.products).toEqual(["England Home Shirt", "Croatia Away Shirt"]);

        return merchantTurn.promise;
      },
      state,
    });

    await Promise.resolve();

    expect(started.map((entry) => entry.agent).toSorted()).toEqual(["fan", "merchant"]);
    expect(started.map((entry) => entry.eventIndex)).toEqual([
      state.currentEvent?.index,
      state.currentEvent?.index,
    ]);
    expect(started[0]?.recentEvents).toEqual(started[1]?.recentEvents);

    fanTurn.resolve({
      predictedScore: "England 1-0 Croatia",
      probabilities: { awayWin: 20, draw: 30, homeWin: 50 },
      rationale: "England pressure is rising.",
      tournamentImpact: ["England can lead Group L."],
    });
    merchantTurn.resolve({
      proposals: [
        {
          audienceSegment: "England favourite-team segment",
          autoPublish: false,
          discountPercent: 15,
          durationMinutes: 10,
          featuredProduct: "England Home Shirt",
          minimumBasketValueMinor: 7500,
          previewText: "England supporters get 15% off after the pressure spike.",
          rationale: "Pressure spike.",
          status: "proposed",
          title: "Pressure bundle",
          trigger: "Shot",
        },
      ],
    });

    const result = await orchestration;

    expect(result.fan).toMatchObject({
      insight: {
        predictedScore: "England 1-0 Croatia",
        rationaleTokens: ["England", "pressure", "is", "rising."],
      },
      source: "codex",
    });
    expect(result.merchant.source).toBe("codex");
    expect(result.merchant.proposals[0]).toMatchObject({
      autoPublish: false,
      status: "proposed",
    });
    expect(result.transparency).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventIndex: state.currentEvent?.index,
          source: "fan-agent",
          status: "success",
        }),
        expect.objectContaining({
          eventIndex: state.currentEvent?.index,
          source: "merchant-agent",
          status: "success",
        }),
      ]),
    );
    expect(result.transparency.map((event) => event.message).join(" ")).not.toMatch(
      /\bhome\b|\baway\b/i,
    );
  });

  it("uses a shared live-turn batch for default fan and merchant orchestration", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 50);
    const runLiveTurns = async () => ({
      fan: {
        status: "fulfilled" as const,
        value: {
          predictedScore: "England 1-0 Croatia",
          probabilities: { awayWin: 20, draw: 30, homeWin: 50 },
          rationale: "England pressure is rising.",
          tournamentImpact: ["England can lead Group L."],
        },
      },
      merchant: {
        status: "fulfilled" as const,
        value: {
          proposals: [
            {
              audienceSegment: "England favourite-team segment",
              autoPublish: false as const,
              discountPercent: 15,
              durationMinutes: 10,
              featuredProduct: "England Home Shirt",
              minimumBasketValueMinor: 7500,
              previewText: "England supporters get 15% off after the pressure spike.",
              rationale: "Pressure spike.",
              status: "proposed" as const,
              title: "Pressure bundle",
              trigger: "Shot",
            },
          ],
        },
      },
    });

    const result = await orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt"],
      runLiveTurns,
      state,
    });

    expect(result.fan.source).toBe("codex");
    expect(result.merchant.source).toBe("codex");
    expect(result.merchant.proposals[0]).toMatchObject({
      autoPublish: false,
      title: "Pressure bundle",
    });
  });

  it("falls back deterministically when Codex turns fail", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 50);

    const result = await orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt"],
      runFanTurn: async () => {
        throw new Error("timeout");
      },
      runMerchantTurn: async () => {
        throw new Error("invalid json");
      },
      state,
    });

    expect(result.fan.source).toBe("fallback");
    expect(result.fan.insight.rationaleTokens.length).toBeGreaterThan(3);
    expect(result.merchant.source).toBe("fallback");
    expect(result.merchant.proposals[0]).toMatchObject({
      autoPublish: false,
      status: "proposed",
      targetMatchId: liveMatch.fixture.id,
    });
    expect(result.transparency).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "Fan insight refreshed for England v Croatia.",
          source: "fan-agent",
          status: "fallback",
        }),
        expect.objectContaining({
          message: "Merchant proposals refreshed for England v Croatia.",
          source: "merchant-agent",
          status: "fallback",
        }),
      ]),
    );
  });

  it("still starts both agents when one injected turn throws synchronously", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 50);
    const started: string[] = [];

    const result = await orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt"],
      runFanTurn: () => {
        started.push("fan");
        throw new Error("parser failure");
      },
      runMerchantTurn: async () => {
        started.push("merchant");

        return {
          proposals: [
            {
              audienceSegment: "England favourite-team segment",
              autoPublish: false,
              discountPercent: 15,
              durationMinutes: 10,
              featuredProduct: "England Home Shirt",
              minimumBasketValueMinor: 7500,
              previewText: "England supporters get 15% off after the pressure spike.",
              rationale: "Pressure spike.",
              status: "proposed",
              title: "Pressure bundle",
              trigger: "Shot",
            },
          ],
        };
      },
      state,
    });

    expect(started).toEqual(["fan", "merchant"]);
    expect(result.fan.source).toBe("fallback");
    expect(result.merchant.source).toBe("codex");
  });

  it("falls back only fan insight when fulfilled fan output is unusable", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 50);

    const result = await orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt"],
      runFanTurn: async () =>
        ({
          predictedScore: "England 1-0 Croatia",
          probabilities: { awayWin: 20, draw: 30, homeWin: 50 },
          tournamentImpact: ["England can lead Group L."],
        }) as FanLiveTurn,
      runMerchantTurn: async () => ({
        proposals: [
          {
            audienceSegment: "England favourite-team segment",
            autoPublish: false,
            discountPercent: 15,
            durationMinutes: 10,
            featuredProduct: "England Home Shirt",
            minimumBasketValueMinor: 7500,
            previewText: "England supporters get 15% off after the pressure spike.",
            rationale: "Pressure spike.",
            status: "proposed",
            title: "Pressure bundle",
            trigger: "Shot",
          },
        ],
      }),
      state,
    });

    expect(result.fan.source).toBe("fallback");
    expect(result.merchant.source).toBe("codex");
    expect(result.transparency).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "fan-agent", status: "fallback" }),
        expect.objectContaining({ source: "merchant-agent", status: "success" }),
      ]),
    );
  });

  it("polishes early Codex fan rationale when the match has no chance volume yet", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 0);

    const result = await orchestrateFanLiveAgent({
      liveMatch,
      runFanTurn: async () => ({
        predictedScore: "England 0-0 Croatia",
        probabilities: { awayWin: 24, draw: 52, homeWin: 24 },
        rationale:
          "At 0:00, England v Croatia is still goalless with no shots and 0.00 xG for either side.",
        tournamentImpact: ["A win here would give England an early grip on Group L."],
      }),
      state,
    });

    const rationale = result.fan.insight.rationaleTokens.join(" ");

    expect(result.fan.source).toBe("codex");
    expect(rationale).toContain("first clear opening");
    expect(rationale).not.toMatch(/no shots|0\.00 xG|0 shots|0 on target/i);
  });

  it("falls back only merchant proposals when fulfilled merchant output is unusable", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 50);

    const result = await orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt"],
      runFanTurn: async () => ({
        predictedScore: "England 1-0 Croatia",
        probabilities: { awayWin: 20, draw: 30, homeWin: 50 },
        rationale: "England pressure is rising.",
        tournamentImpact: ["England can lead Group L."],
      }),
      runMerchantTurn: async () => ({}) as MerchantLiveTurn,
      state,
    });

    expect(result.fan.source).toBe("codex");
    expect(result.merchant.source).toBe("fallback");
    expect(result.merchant.proposals[0]).toMatchObject({
      autoPublish: false,
      status: "proposed",
      targetMatchId: liveMatch.fixture.id,
    });
    expect(result.transparency).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "fan-agent", status: "success" }),
        expect.objectContaining({ source: "merchant-agent", status: "fallback" }),
      ]),
    );
  });

  it("scopes generated Codex proposal IDs to the event tick instead of model-supplied IDs", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const firstState = reduceLiveMatchToIndex(liveMatch, 50);
    const nextState = reduceLiveMatchToIndex(liveMatch, 51);

    const firstResult = await orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt"],
      runFanTurn: async () => ({
        predictedScore: "England 1-0 Croatia",
        probabilities: { awayWin: 20, draw: 30, homeWin: 50 },
        rationale: "England pressure is rising.",
        tournamentImpact: ["England can lead Group L."],
      }),
      runMerchantTurn: async () => ({
        proposals: [
          {
            audienceSegment: "England favourite-team segment",
            autoPublish: false,
            discountPercent: 15,
            durationMinutes: 10,
            featuredProduct: "England Home Shirt",
            id: "model-proposal",
            minimumBasketValueMinor: 7500,
            previewText: "England supporters get 15% off after the pressure spike.",
            rationale: "Pressure spike.",
            status: "proposed",
            title: "Pressure bundle",
            trigger: "Shot",
          },
        ],
      }),
      state: firstState,
    });
    const nextResult = await orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt"],
      runFanTurn: async () => ({
        predictedScore: "England 1-0 Croatia",
        probabilities: { awayWin: 20, draw: 30, homeWin: 50 },
        rationale: "England pressure is rising.",
        tournamentImpact: ["England can lead Group L."],
      }),
      runMerchantTurn: async () => ({
        proposals: [
          {
            audienceSegment: "England favourite-team segment",
            autoPublish: false,
            discountPercent: 15,
            durationMinutes: 10,
            featuredProduct: "England Home Shirt",
            id: "model-proposal",
            minimumBasketValueMinor: 7500,
            previewText: "England supporters get 15% off after the pressure spike.",
            rationale: "Pressure spike.",
            status: "proposed",
            title: "Pressure bundle",
            trigger: "Shot",
          },
        ],
      }),
      state: nextState,
    });

    expect(firstResult.merchant.proposals[0].id).toBe(
      `${liveMatch.fixture.id}-${firstState.currentEvent?.index ?? 0}-codex-proposal-1`,
    );
    expect(nextResult.merchant.proposals[0].id).toBe(
      `${liveMatch.fixture.id}-${nextState.currentEvent?.index ?? 0}-codex-proposal-1`,
    );
    expect(firstResult.merchant.proposals[0].id).not.toBe(nextResult.merchant.proposals[0].id);
  });

  it("normalizes Codex output without changing score clock or campaign state", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const state = reduceLiveMatchToIndex(liveMatch, 50);
    const stateBefore = structuredClone(state);

    const result = await orchestrateLiveAgents({
      liveMatch,
      products: ["England Home Shirt"],
      runFanTurn: async () =>
        ({
          clock: { minute: 90, second: 0 },
          predictedScore: "England 2-0 Croatia",
          probabilities: { awayWin: 10, draw: 20, homeWin: 70 },
          rationale: "England have the stronger local signal.",
          score: { away: 0, home: 99 },
          tournamentImpact: ["England can lead Group L."],
        }) as FanLiveTurn,
      runMerchantTurn: async () =>
        ({
          campaigns: [{ id: "published-campaign" }],
          proposals: [
            {
              audienceSegment: "England favourite-team segment",
              autoPublish: true,
              discountPercent: 15,
              durationMinutes: 10,
              featuredProduct: "England Home Shirt",
              minimumBasketValueMinor: 7500,
              previewText: "England supporters get 15% off after the pressure spike.",
              rationale: "Pressure spike.",
              status: "drafted",
              title: "Pressure bundle",
              trigger: "Shot",
            },
          ],
        }) as unknown as MerchantLiveTurn,
      state,
    });

    expect(state).toEqual(stateBefore);
    expect(result).not.toHaveProperty("score");
    expect(result).not.toHaveProperty("clock");
    expect(result).not.toHaveProperty("campaigns");
    expect(result.merchant.proposals[0]).toMatchObject({
      autoPublish: false,
      status: "proposed",
    });
  });
});

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((promiseResolve) => {
    resolve = promiseResolve;
  });

  return { promise, resolve };
}
