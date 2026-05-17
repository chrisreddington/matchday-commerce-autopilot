import { describe, expect, it, vi } from "vitest";
import {
  buildFanLivePrompt,
  buildMerchantLivePrompt,
  fanLiveOutputSchema,
  merchantLiveOutputSchema,
  parseFanLiveTurn,
  parseMerchantLiveTurn,
  runFanLiveTurn,
  runLiveAgentTurns,
  runMerchantLiveTurn,
} from "./codex-live-agents";

describe("Codex live agents", () => {
  it("builds fan prompts constrained to supplied local match facts and team names", () => {
    const prompt = buildFanLivePrompt({
      clockLabel: "22:15",
      matchLabel: "England v Croatia",
      recentEvents: ["22' England shot saved"],
      scoreLabel: "England 0-0 Croatia",
      statsLabel: "England xG 0.42, Croatia xG 0.18",
      tournamentContext: ["Winner leads Group L."],
    });

    expect(prompt).toContain("Use only the supplied local match facts");
    expect(prompt).toContain("Do not call live sports APIs");
    expect(prompt).toContain("Do not invent official facts");
    expect(prompt).toContain("England v Croatia");
    expect(prompt).toContain("England 0-0 Croatia");
    expect(prompt).not.toMatch(/\bhome team\b|\baway team\b|\bhome side\b|\baway side\b/i);
  });

  it("parses structured fan live turns", () => {
    expect(
      parseFanLiveTurn(
        JSON.stringify({
          predictedScore: "England 2-1 Croatia",
          probabilities: { awayWin: 22, draw: 28, homeWin: 50 },
          rationale: "England pressure is rising.",
          tournamentImpact: ["England can lead Group L."],
        }),
      ),
    ).toEqual({
      predictedScore: "England 2-1 Croatia",
      probabilities: { awayWin: 22, draw: 28, homeWin: 50 },
      rationale: "England pressure is rising.",
      tournamentImpact: ["England can lead Group L."],
    });
  });

  it("rejects malformed fan live turns", () => {
    expect(() =>
      parseFanLiveTurn(
        JSON.stringify({
          predictedScore: "England 2-1 Croatia",
          probabilities: { awayWin: 20, draw: 20, homeWin: 20 },
          rationale: "England pressure is rising.",
          tournamentImpact: ["England can lead Group L."],
        }),
      ),
    ).toThrow("probabilities");

    expect(() =>
      parseFanLiveTurn(
        JSON.stringify({
          predictedScore: "England 2-1 Croatia",
          probabilities: { awayWin: 20, draw: Number.NaN, homeWin: 80 },
          rationale: "England pressure is rising.",
          tournamentImpact: ["England can lead Group L."],
        }),
      ),
    ).toThrow("probabilities");

    expect(() =>
      parseFanLiveTurn(
        JSON.stringify({
          predictedScore: "England 2-1 Croatia",
          probabilities: { awayWin: 20, draw: 20, homeWin: 60 },
          rationale: "England pressure is rising.",
          tournamentImpact: "England can lead Group L.",
        }),
      ),
    ).toThrow("tournamentImpact");
  });

  it("builds merchant prompts that keep proposals review-only", () => {
    const prompt = buildMerchantLivePrompt({
      matchLabel: "England v Croatia",
      products: ["England Home Shirt"],
      recentEvents: ["68' England goal"],
      scoreLabel: "England 1-0 Croatia",
    });

    expect(prompt).toContain("Use only the supplied local match facts");
    expect(prompt).toContain("Do not call live sports APIs");
    expect(prompt).toContain("structured proposal candidates");
    expect(prompt).toContain("review candidates");
    expect(prompt).toContain("Never publish");
    expect(prompt).toContain("England v Croatia");
    expect(prompt).not.toMatch(/\bhome team\b|\baway team\b|\bhome side\b|\baway side\b/i);
  });

  it("parses structured merchant live turns as proposed-only minor-unit proposals", () => {
    expect(
      parseMerchantLiveTurn(
        JSON.stringify({
          proposals: [
            {
              audienceSegment: "England favourite-team segment",
              autoPublish: true,
              discountPercent: 15,
              durationMinutes: 10,
              featuredProduct: "England Home Shirt",
              id: "model-id-1",
              minimumBasketValueMinor: 7500,
              previewText: "England supporters get 15% off after the goal.",
              rationale: "Goal spike.",
              status: "drafted",
              targetMatchId: "400021507",
              targetTeamCode: "ENG",
              title: "Goal kit bundle",
              trigger: "Goal",
            },
          ],
        }),
      ).proposals[0],
    ).toEqual({
      audienceSegment: "England favourite-team segment",
      autoPublish: false,
      discountPercent: 15,
      durationMinutes: 10,
      featuredProduct: "England Home Shirt",
      id: "model-id-1",
      minimumBasketValueMinor: 7500,
      previewText: "England supporters get 15% off after the goal.",
      rationale: "Goal spike.",
      status: "proposed",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
      title: "Goal kit bundle",
      trigger: "Goal",
    });
  });

  it("accepts numeric merchant fields when Codex serializes them as digit strings", () => {
    expect(
      parseMerchantLiveTurn(
        JSON.stringify({
          proposals: [
            {
              audienceSegment: "England favourite-team segment",
              discountPercent: "15",
              durationMinutes: "10",
              featuredProduct: "England Home Shirt",
              minimumBasketValueMinor: "7500",
              previewText: "England supporters get 15% off after the pressure spike.",
              rationale: "Pressure spike.",
              title: "Pressure bundle",
              trigger: "Pressure",
            },
          ],
        }),
      ).proposals[0],
    ).toMatchObject({
      discountPercent: 15,
      durationMinutes: 10,
      minimumBasketValueMinor: 7500,
    });
  });

  it("parses merchant JSON when Codex wraps it in assistant text", () => {
    const turn = parseMerchantLiveTurn(`Here is the review-only proposal:
{
      "proposals": [
    {
      "audienceSegment": "England favourite-team segment",
      "discountPercent": 12,
      "durationMinutes": 10,
      "featuredProduct": "Home shirt",
      "minimumBasketValueMinor": 7500,
      "previewText": "England supporters get 12% off Home shirt after the pressure spike.",
      "rationale": "England pressure is rising.",
      "title": "Codex pressure bundle",
      "trigger": "Momentum swing"
    }
  ]
}`);

    expect(turn.proposals[0]).toMatchObject({
      autoPublish: false,
      featuredProduct: "Home shirt",
      status: "proposed",
      title: "Codex pressure bundle",
    });
  });

  it("rejects malformed merchant live proposals", () => {
    expect(() =>
      parseMerchantLiveTurn(
        JSON.stringify({
          proposals: [
            {
              audienceSegment: "England favourite-team segment",
              discountPercent: 100,
              durationMinutes: 10,
              featuredProduct: "England Home Shirt",
              minimumBasketValueMinor: 7500,
              rationale: "Goal spike.",
              title: "Goal kit bundle",
              trigger: "Goal",
            },
          ],
        }),
      ),
    ).toThrow("discountPercent");

    expect(() =>
      parseMerchantLiveTurn(
        JSON.stringify({
          proposals: [
            {
              audienceSegment: "England favourite-team segment",
              discountPercent: 15,
              durationMinutes: 10,
              featuredProduct: "England Home Shirt",
              minimumBasketValue: 75,
              rationale: "Goal spike.",
              title: "Goal kit bundle",
              trigger: "Goal",
            },
          ],
        }),
      ),
    ).toThrow("minimumBasketValueMinor");
  });

  it("runs fan and merchant turns with built prompts through an injected runner", async () => {
    const runner = vi.fn(async ({ input }: { input: string; outputSchema?: unknown }) => ({
      events: [],
      text: input.includes("fan-facing")
        ? JSON.stringify({
            predictedScore: "England 2-1 Croatia",
            probabilities: { awayWin: 22, draw: 28, homeWin: 50 },
            rationale: "England pressure is rising.",
            tournamentImpact: ["England can lead Group L."],
          })
        : JSON.stringify({
            proposals: [
              {
                audienceSegment: "England favourite-team segment",
                discountPercent: 15,
                durationMinutes: 10,
                featuredProduct: "England Home Shirt",
                minimumBasketValueMinor: 7500,
                previewText: "England supporters get 15% off after the goal.",
                rationale: "Goal spike.",
                title: "Goal kit bundle",
                trigger: "Goal",
              },
            ],
          }),
      threadId: "thread-live",
      turnId: "turn-live",
    }));

    await expect(
      runFanLiveTurn(
        {
          clockLabel: "22:15",
          matchLabel: "England v Croatia",
          recentEvents: ["22' England shot saved"],
          scoreLabel: "England 0-0 Croatia",
          statsLabel: "England xG 0.42, Croatia xG 0.18",
          tournamentContext: ["Winner leads Group L."],
        },
        { runTurn: runner, timeoutMs: 500 },
      ),
    ).resolves.toMatchObject({ predictedScore: "England 2-1 Croatia" });

    await expect(
      runMerchantLiveTurn(
        {
          matchLabel: "England v Croatia",
          products: ["England Home Shirt"],
          recentEvents: ["68' England goal"],
          scoreLabel: "England 1-0 Croatia",
        },
        { runTurn: runner, timeoutMs: 500 },
      ),
    ).resolves.toMatchObject({
      proposals: [expect.objectContaining({ autoPublish: false, status: "proposed" })],
    });

    expect(runner).toHaveBeenCalledTimes(2);
    expect(runner.mock.calls[0][0].input).toContain("England v Croatia");
    expect(runner.mock.calls[0][0]).not.toHaveProperty("model");
    expect(runner.mock.calls[0][0].outputSchema).toBe(fanLiveOutputSchema);
    expect(runner.mock.calls[0][0].outputSchema).toMatchObject({
      properties: {
        predictedScore: { type: "string" },
        probabilities: expect.objectContaining({
          properties: expect.objectContaining({
            awayWin: expect.objectContaining({ type: "number" }),
            draw: expect.objectContaining({ type: "number" }),
            homeWin: expect.objectContaining({ type: "number" }),
          }),
        }),
      },
      required: ["predictedScore", "probabilities", "rationale", "tournamentImpact"],
      type: "object",
    });
    expect(runner.mock.calls[1][0].input).toContain("Never publish");
    expect(runner.mock.calls[1][0]).not.toHaveProperty("model");
    expect(runner.mock.calls[1][0].outputSchema).toBe(merchantLiveOutputSchema);
    expect(runner.mock.calls[1][0].outputSchema).toMatchObject({
      properties: {
        proposals: expect.objectContaining({
          items: expect.objectContaining({
            additionalProperties: false,
            properties: expect.objectContaining({
              audienceSegment: expect.objectContaining({ type: "string" }),
              autoPublish: expect.objectContaining({ enum: [false], type: "boolean" }),
              discountPercent: expect.objectContaining({ type: "number" }),
              durationMinutes: expect.objectContaining({ type: "number" }),
              featuredProduct: expect.objectContaining({ type: "string" }),
              id: expect.objectContaining({ type: "string" }),
              minimumBasketValueMinor: expect.objectContaining({ type: "number" }),
              previewText: expect.objectContaining({ type: "string" }),
              rationale: expect.objectContaining({ type: "string" }),
              status: expect.objectContaining({ enum: ["proposed"], type: "string" }),
              targetMatchId: expect.objectContaining({ type: "string" }),
              targetTeamCode: expect.objectContaining({ type: ["string", "null"] }),
              title: expect.objectContaining({ type: "string" }),
              trigger: expect.objectContaining({ type: "string" }),
            }),
            required: [
              "audienceSegment",
              "autoPublish",
              "discountPercent",
              "durationMinutes",
              "featuredProduct",
              "id",
              "minimumBasketValueMinor",
              "previewText",
              "rationale",
              "status",
              "targetMatchId",
              "targetTeamCode",
              "title",
              "trigger",
            ],
          }),
        }),
      },
      required: ["proposals"],
      type: "object",
    });
  });

  it("times out slow injected Codex live turns", async () => {
    await expect(
      runFanLiveTurn(
        {
          clockLabel: "22:15",
          matchLabel: "England v Croatia",
          recentEvents: ["22' England shot saved"],
          scoreLabel: "England 0-0 Croatia",
          statsLabel: "England xG 0.42, Croatia xG 0.18",
          tournamentContext: ["Winner leads Group L."],
        },
        {
          runTurn: () => new Promise(() => {}),
          timeoutMs: 1,
        },
      ),
    ).rejects.toThrow("Codex live turn timed out");
  });

  it("runs fan and merchant live turns through one shared app-server batch", async () => {
    const runTurns = vi.fn(
      async ({ turns }: { turns: readonly { input: string; outputSchema?: unknown }[] }) => {
        expect(turns).toHaveLength(2);

        return [
          {
            events: [],
            text: JSON.stringify({
              predictedScore: "England 1-0 Croatia",
              probabilities: { awayWin: 20, draw: 30, homeWin: 50 },
              rationale: "England have pressure.",
              tournamentImpact: ["England move top of Group L."],
            }),
            threadId: "thread-live",
            turnId: "turn-fan",
          },
          {
            events: [],
            text: JSON.stringify({
              proposals: [
                {
                  audienceSegment: "England favourite-team segment",
                  autoPublish: false,
                  discountPercent: 12,
                  durationMinutes: 10,
                  featuredProduct: "Home shirt",
                  id: "model-proposal",
                  minimumBasketValueMinor: 7500,
                  previewText: "England supporters get 12% off Home shirt after the pressure spike.",
                  rationale: "England pressure is growing.",
                  status: "proposed",
                  targetMatchId: "400021507",
                  targetTeamCode: "ENG",
                  title: "Codex pressure bundle",
                  trigger: "Momentum swing",
                },
              ],
            }),
            threadId: "thread-live",
            turnId: "turn-merchant",
          },
        ];
      },
    );

    const result = await runLiveAgentTurns(
      {
        fanContext: {
          clockLabel: "22:15",
          matchLabel: "England v Croatia",
          recentEvents: ["22' England shot saved"],
          scoreLabel: "England 0-0 Croatia",
          statsLabel: "England xG 0.42, Croatia xG 0.18",
          tournamentContext: ["Winner leads Group L."],
        },
        merchantContext: {
          matchLabel: "England v Croatia",
          products: ["Home shirt"],
          recentEvents: ["22' England shot saved"],
          scoreLabel: "England 0-0 Croatia",
        },
      },
      { runTurns, timeoutMs: 500 },
    );

    expect(result.fan).toMatchObject({
      status: "fulfilled",
      value: { predictedScore: "England 1-0 Croatia" },
    });
    expect(result.merchant).toMatchObject({
      status: "fulfilled",
      value: {
        proposals: [expect.objectContaining({ title: "Codex pressure bundle" })],
      },
    });
    expect(runTurns).toHaveBeenCalledWith({
      turns: [
        expect.objectContaining({ outputSchema: fanLiveOutputSchema }),
        expect.objectContaining({ outputSchema: merchantLiveOutputSchema }),
      ],
    });
  });
});
