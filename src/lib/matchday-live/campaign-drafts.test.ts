import { describe, expect, it } from "vitest";
import { proposalToCampaignDraftInput } from "./campaign-drafts";
import type { MerchantLiveProposal } from "./merchant-agent";

describe("live proposal campaign drafts", () => {
  it("maps proposal money and targeting into draft campaign input", () => {
    const proposal: MerchantLiveProposal = {
      audienceSegment: "England favourite-team segment",
      autoPublish: false,
      discountPercent: 15,
      durationMinutes: 10,
      featuredProduct: "Home shirt",
      id: "400021507-430-proposal-1",
      minimumBasketValueMinor: 7500,
      previewText: "England supporters get 15% off after the goal.",
      rationale: "Goal spike.",
      status: "proposed",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
      title: "Goal kit bundle",
      trigger: "Goal",
    };

    const input = proposalToCampaignDraftInput({
      createdByUserId: "user-1",
      finalWhistleAt: "2026-06-17T21:50",
      matchLabel: "England v Croatia",
      proposal,
      tenantId: "england-retail",
    });

    expect(input).toEqual({
      createdByUserId: "user-1",
      discountPercent: 15,
      featuredProduct: "Home shirt",
      finalWhistleAt: "2026-06-17T21:50",
      match: "England v Croatia",
      minimumBasketValueMinor: 7500,
      name: "Goal kit bundle (live tick 430)",
      requiredResult: "win",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
      tenantId: "england-retail",
    });
    expect(input).not.toHaveProperty("status");
    expect(input).not.toHaveProperty("autoPublish");
    expect(input.minimumBasketValueMinor).toBe(7500);
  });

  it("keeps non-goal proposal drafts gated behind an explicit draw result", () => {
    const proposal: MerchantLiveProposal = {
      audienceSegment: "England favourite-team segment",
      autoPublish: false,
      discountPercent: 10,
      durationMinutes: 10,
      featuredProduct: "Home shirt",
      id: "400021507-50-codex-proposal-1",
      minimumBasketValueMinor: 5000,
      previewText: "England supporters get 10% off while pressure builds.",
      rationale: "Momentum swing.",
      status: "proposed",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
      title: "Momentum bundle",
      trigger: "Momentum swing",
    };

    expect(
      proposalToCampaignDraftInput({
        createdByUserId: "user-1",
        finalWhistleAt: "2026-06-17T21:50",
        matchLabel: "England v Croatia",
        proposal,
        tenantId: "england-retail",
      }).requiredResult,
    ).toBe("draw");
  });

  it("uses the same stable draft name for fallback and Codex proposals from the same tick", () => {
    const baseProposal: MerchantLiveProposal = {
      audienceSegment: "England favourite-team segment",
      autoPublish: false,
      discountPercent: 10,
      durationMinutes: 10,
      featuredProduct: "Home shirt",
      id: "400021507-50-proposal-1",
      minimumBasketValueMinor: 5000,
      previewText: "England supporters get 10% off while pressure builds.",
      rationale: "Momentum swing.",
      status: "proposed",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
      title: "Momentum bundle",
      trigger: "Momentum swing",
    };

    const fallbackInput = proposalToCampaignDraftInput({
      createdByUserId: "user-1",
      finalWhistleAt: "2026-06-17T21:50",
      matchLabel: "England v Croatia",
      proposal: baseProposal,
      tenantId: "england-retail",
    });
    const codexInput = proposalToCampaignDraftInput({
      createdByUserId: "user-1",
      finalWhistleAt: "2026-06-17T21:50",
      matchLabel: "England v Croatia",
      proposal: { ...baseProposal, id: "400021507-50-codex-proposal-1" },
      tenantId: "england-retail",
    });

    expect(fallbackInput.name).toBe("Momentum bundle (live tick 50)");
    expect(codexInput.name).toBe(fallbackInput.name);
  });
});
