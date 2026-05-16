import type { CreateCampaignInput, MatchResult } from "@/lib/campaigns";
import type { MerchantLiveProposal } from "./merchant-agent";

export function proposalToCampaignDraftInput({
  createdByUserId,
  finalWhistleAt,
  matchLabel,
  proposal,
  tenantId,
}: {
  createdByUserId: string;
  finalWhistleAt: string;
  matchLabel: string;
  proposal: MerchantLiveProposal;
  tenantId: string;
}): CreateCampaignInput {
  return {
    createdByUserId,
    discountPercent: proposal.discountPercent,
    featuredProduct: proposal.featuredProduct,
    finalWhistleAt,
    match: matchLabel,
    minimumBasketValueMinor: proposal.minimumBasketValueMinor,
    name: proposal.title,
    requiredResult: inferRequiredResult(proposal),
    targetMatchId: proposal.targetMatchId,
    targetTeamCode: proposal.targetTeamCode,
    tenantId,
  };
}

function inferRequiredResult(proposal: MerchantLiveProposal): MatchResult {
  return proposal.trigger === "Goal" ? "win" : "draw";
}
