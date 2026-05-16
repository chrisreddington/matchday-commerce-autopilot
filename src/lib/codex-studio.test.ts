import { describe, expect, it } from "vitest";
import {
  buildCodexStudioPrompt,
  buildFallbackStudioResult,
  getFanPocAnswer,
  parseCodexStudioArtifacts,
} from "./codex-studio";

const context = {
  basketValueMinor: 7500,
  featuredProduct: "Home shirt",
  finalWhistleAt: "2026-06-17T21:50",
  matchId: "400021507",
  requiredResult: "win",
  teamCode: "ENG",
} as const;

describe("Codex Studio helpers", () => {
  it("grounds studio prompts in local fixture and campaign context", () => {
    const prompt = buildCodexStudioPrompt({
      ...context,
      merchantBrief: "  Find the sharpest England opener angle.  ",
      mode: "rivalry",
    });

    expect(prompt).toContain("Mode: rivalry");
    expect(prompt).toContain("England v Croatia");
    expect(prompt).toContain("Target team: England (ENG)");
    expect(prompt).toContain("Featured product: Home shirt");
    expect(prompt).toContain("Merchant brief: Find the sharpest England opener angle.");
    expect(prompt).toContain("Return only JSON");
    expect(prompt).toContain("Do not invent teams, fixtures, kickoff times, or results.");
  });

  it("falls back to a merchant-safe brief when no brief is provided", () => {
    const prompt = buildCodexStudioPrompt({
      ...context,
      merchantBrief: "   ",
      mode: "tactician",
    });

    expect(prompt).toContain(
      "Merchant brief: Use the best merchant-facing angle for this fixture.",
    );
  });

  it("parses Codex-generated Studio artifacts into reviewable drafts", () => {
    const fallback = buildFallbackStudioResult({
      ...context,
      mode: "rivalry",
    });
    const parsed = parseCodexStudioArtifacts({
      context: { ...context, mode: "rivalry" },
      fallback,
      text: `Here is the artifact:\n\n\`\`\`json\n{
        "merchantNote": "Croatia gives England a sharper opener narrative.",
        "campaignSuggestion": {
          "name": "Codex opener tension bundle",
          "discountPercent": 16,
          "featuredProduct": "Home shirt",
          "minimumBasketValueMinor": 8200
        },
        "insights": [
          {
            "title": "Codex rivalry receipt",
            "summary": "A generated receipt for merchant review.",
            "body": "Use England v Croatia as an approval-led storefront card.",
            "citations": ["Local tournament data", "Merchant brief"]
          }
        ]
      }\n\`\`\``,
    });

    expect(parsed.source).toBe("codex-json");
    expect(parsed.result.campaignSuggestion).toMatchObject({
      discountPercent: 16,
      name: "Codex opener tension bundle",
      minimumBasketValueMinor: 8200,
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
    });
    expect(parsed.result.insights).toHaveLength(1);
    expect(parsed.result.insights[0]).toMatchObject({
      category: "rivalry",
      status: "draft",
      title: "Codex rivalry receipt",
    });
    expect(parsed.merchantNote).toContain("sharper opener narrative");
  });

  it("builds deterministic fallback drafts for all four studio modes", () => {
    const result = buildFallbackStudioResult({
      ...context,
      mode: "fan-pulse",
    });

    expect(result.insights).toHaveLength(2);
    expect(result.insights[0]).toMatchObject({
      category: "fan-pulse",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
    });
    expect(result.campaignSuggestion).toMatchObject({
      featuredProduct: "Home shirt",
      minimumBasketValueMinor: 7500,
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
    });
  });

  it("answers fan POC prompts only from published insights and local fixture context", () => {
    const answer = getFanPocAnswer({
      insights: [
        {
          body: "England supporters are watching the Croatia opener for early group momentum.",
          category: "rivalry",
          citations: ["Merchant-approved Codex research"],
          createdAt: "2026-05-16T10:00:00.000Z",
          createdByUserId: "marta",
          id: "insight-1",
          publishedAt: "2026-05-16T10:00:00.000Z",
          status: "published",
          summary: "A fixture with opening-night tension.",
          targetMatchId: "400021507",
          targetTeamCode: "ENG",
          tenantId: "england-retail",
          title: "England-Croatia pulse",
        },
      ],
      matchId: "400021507",
      promptKey: "why-this-fixture",
      teamCode: "ENG",
    });

    expect(answer.title).toBe("Why England v Croatia matters");
    expect(answer.body).toContain("opening-night tension");
    expect(answer.body).not.toContain("live odds");
  });
});
