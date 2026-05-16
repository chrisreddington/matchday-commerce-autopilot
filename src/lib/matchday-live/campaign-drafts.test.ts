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
      id: "proposal-1",
      minimumBasketValueMinor: 7500,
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
      name: "Goal kit bundle",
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
      id: "proposal-2",
      minimumBasketValueMinor: 5000,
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
});
