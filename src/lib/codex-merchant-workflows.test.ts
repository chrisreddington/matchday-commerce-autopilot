import { describe, expect, it, vi } from "vitest";
import type { Product } from "./products";

const englandProduct: Product = {
  accentColor: "#C8102E",
  category: "kit",
  collection: "Host City Layers",
  currency: "GBP",
  id: "home-shirt",
  imageAlt: "Minimal red and white supporter shirt inspired by England matchdays",
  imageKind: "abstract-shirt",
  imageSrc: "/products/generated/england-terrace-scarf.png",
  name: "Home shirt",
  priceMinor: 8500,
  story: "A clean supporter layer for England watch parties, with no crests or official marks.",
  teamCode: "ENG",
};

describe("Codex merchant workflow contracts", () => {
  it("builds a constrained prompt for product metadata enrichment drafts", async () => {
    const { buildMerchantWorkflowPrompt } = await import(
      "./codex-merchant-workflows"
    );

    const prompt = buildMerchantWorkflowPrompt({
      mode: "product-metadata",
      product: englandProduct,
      merchantBrief: "  sharpen the Croatia opener copy  ",
    });

    expect(prompt).toContain("Mode: product-metadata");
    expect(prompt).toContain("Fixture: England v Croatia");
    expect(prompt).toContain("Product: Home shirt");
    expect(prompt).toContain("Price: £85.00");
    expect(prompt).toContain("Merchant brief: sharpen the Croatia opener copy");
    expect(prompt).toContain("Return only JSON");
    expect(prompt).toContain("merchantApproved\":false");
    expect(prompt).toContain("Do not publish or mutate storefront data");
  });

  it("normalizes Codex product metadata without allowing approval or price mutation", async () => {
    const { buildFallbackMerchantWorkflowDrafts, parseMerchantWorkflowArtifacts } =
      await import("./codex-merchant-workflows");
    const context = {
      mode: "product-metadata" as const,
      product: englandProduct,
    };
    const fallback = buildFallbackMerchantWorkflowDrafts(context);

    const parsed = parseMerchantWorkflowArtifacts({
      context,
      fallback,
      text: JSON.stringify({
        merchantNote: "Fresh opener copy is ready for review.",
        productUpdates: [
          {
            headline: "Croatia opener home layer",
            imageAlt: "White and red supporter shirt for England v Croatia",
            merchantApproved: true,
            priceMinor: 1,
            productId: "other-product",
            reason: "Connects the local fixture to the product story.",
            searchKeywords: ["England", "", "Croatia"],
            shortDescription: "A clean shirt for the England opener.",
            storefrontCopy: "Built for England v Croatia watch parties.",
          },
        ],
      }),
    });

    expect(parsed.source).toBe("codex-json");
    expect(parsed.merchantNote).toBe("Fresh opener copy is ready for review.");
    expect(parsed.result.productUpdates).toHaveLength(1);
    expect(parsed.result.productUpdates[0]).toMatchObject({
      merchantApproved: false,
      priceMinor: 8500,
      productId: "home-shirt",
      sourceProductName: "Home shirt",
    });
    expect(parsed.result.productUpdates[0].searchKeywords).toEqual([
      "England",
      "Croatia",
    ]);
  });

  it("falls back to deterministic fan moment and event suggestions when Codex output is unusable", async () => {
    const { buildFallbackMerchantWorkflowDrafts, parseMerchantWorkflowArtifacts } =
      await import("./codex-merchant-workflows");
    const context = {
      eventMinute: 78,
      mode: "live-match-events" as const,
      product: englandProduct,
      scoreSummary: "England 2-1 Croatia",
    };
    const fallback = buildFallbackMerchantWorkflowDrafts(context);

    const parsed = parseMerchantWorkflowArtifacts({
      context,
      fallback,
      text: "Codex wrote prose instead of JSON.",
    });

    expect(parsed.source).toBe("deterministic-fallback");
    expect(parsed.result.fanMoments[0]).toMatchObject({
      ctaLabel: "Review fan moment",
      merchantApproved: false,
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
    });
    expect(parsed.result.matchEventSuggestions[0]).toMatchObject({
      eventType: "lead-protect",
      minute: 78,
      merchantApproved: false,
      scoreSummary: "England 2-1 Croatia",
      targetMatchId: "400021507",
    });
    expect(parsed.result.matchEventSuggestions[0].suggestedCampaign).toMatchObject({
      discountPercent: 12,
      featuredProduct: "Home shirt",
      minimumBasketValueMinor: 8500,
      requiredResult: "win",
    });
  });

  it("uses an injected Codex runner and falls back to draft contracts if it fails", async () => {
    const { runMerchantWorkflow } = await import("./codex-merchant-workflows");
    const codexRunner = vi.fn().mockResolvedValue({
      events: [{ label: "Codex completed the turn.", tone: "success" }],
      text: JSON.stringify({
        fanMoments: [
          {
            body: "England fans can rally around a composed opener finish.",
            ctaLabel: "Build fan card",
            mood: "confident",
            title: "England composure check",
          },
        ],
        merchantNote: "Fan moment draft ready.",
      }),
      threadId: "thread-live",
      turnId: "turn-live",
    });

    const liveResult = await runMerchantWorkflow(
      { mode: "fan-moments", product: englandProduct },
      { codexRunner },
    );

    expect(codexRunner).toHaveBeenCalledWith({
      input: expect.stringContaining("Mode: fan-moments"),
    });
    expect(liveResult.source).toBe("app-server");
    expect(liveResult.proof.artifactSource).toBe("codex-json");
    expect(liveResult.threadId).toBe("thread-live");
    expect(liveResult.fanMoments[0].merchantApproved).toBe(false);

    codexRunner.mockRejectedValueOnce(new Error("transport unavailable"));
    await expect(
      runMerchantWorkflow(
        { mode: "fan-moments", product: englandProduct },
        { codexRunner },
      ),
    ).rejects.toThrow("Codex merchant workflow could not complete");
  });
});
