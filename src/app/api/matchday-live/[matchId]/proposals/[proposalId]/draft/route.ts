import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import { canAccessAdmin } from "@/lib/authz";
import {
  createCampaignRecord,
  getAppDatabase,
  listCampaignsForTenant,
  listProductsForTenant,
} from "@/lib/db";
import type { Campaign } from "@/lib/campaigns";
import { proposalToCampaignDraftInput } from "@/lib/matchday-live/campaign-drafts";
import { getLiveCoverageForMatch } from "@/lib/matchday-live/coverage";
import { loadLiveMatchPackage } from "@/lib/matchday-live/loader";
import type { MerchantLiveProposal } from "@/lib/matchday-live/merchant-agent";
import { produceMerchantProposals } from "@/lib/matchday-live/merchant-agent";
import { reduceLiveMatchToIndex } from "@/lib/matchday-live/reducer";
import type { LiveMatchPackage } from "@/lib/matchday-live/schema";

export const runtime = "nodejs";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ matchId: string; proposalId: string }> },
) {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!canAccessAdmin(user) || !user.tenantId) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const { matchId, proposalId } = await context.params;
  const coverage = getLiveCoverageForMatch(matchId);

  if (!coverage) {
    return NextResponse.json({ message: "Live coverage not found" }, { status: 404 });
  }

  const liveMatch = await loadLiveMatchPackage(matchId);

  if (!liveMatch) {
    return NextResponse.json({ message: "Live coverage not found" }, { status: 404 });
  }

  const proposal = resolveProposalForApproval(liveMatch, matchId, proposalId);

  if (!proposal) {
    return NextResponse.json({ message: "Proposal not found" }, { status: 404 });
  }

  const db = getAppDatabase();
  const productExists = listProductsForTenant(db, user.tenantId).some(
    (product) => namesMatch(product.name, proposal.featuredProduct),
  );

  if (!productExists) {
    return NextResponse.json({ message: "Proposal product was not found" }, { status: 400 });
  }

  const input = proposalToCampaignDraftInput({
    createdByUserId: user.id,
    finalWhistleAt: deriveSimulatedFinalWhistleAt(liveMatch.fixture.kickoffUtc),
    matchLabel: coverage.label,
    proposal,
    tenantId: user.tenantId,
  });
  const existingDraft = findExistingDraftCampaign(
    listCampaignsForTenant(db, user.tenantId),
    input,
  );

  if (existingDraft) {
    return NextResponse.json(
      {
        campaign: existingDraft,
        proposal: { campaignId: existingDraft.id, id: proposal.id, status: "drafted" },
      },
      { status: 200 },
    );
  }

  const campaign = createCampaignRecord(
    db,
    { id: user.id, role: user.role, tenantId: user.tenantId },
    input,
  );

  return NextResponse.json(
    {
      campaign,
      proposal: { campaignId: campaign.id, id: proposal.id, status: "drafted" },
    },
    { status: 201 },
  );
}

function resolveProposalForApproval(
  liveMatch: LiveMatchPackage,
  matchId: string,
  proposalId: string,
): MerchantLiveProposal | null {
  const parsed = parseProposalId(matchId, proposalId);

  if (!parsed) {
    return null;
  }

  const eventPosition = liveMatch.events.findIndex(
    (event) => event.index === parsed.eventIndex,
  );

  if (eventPosition < 0) {
    return null;
  }

  const state = reduceLiveMatchToIndex(liveMatch, eventPosition);
  const fallbackProposal = produceMerchantProposals({ liveMatch, state })[0];

  if (!fallbackProposal) {
    return null;
  }

  if (parsed.source === "codex") {
    return { ...fallbackProposal, id: proposalId };
  }

  return fallbackProposal.id === proposalId ? fallbackProposal : null;
}

function parseProposalId(matchId: string, proposalId: string) {
  const match = new RegExp(
    `^${escapeRegExp(matchId)}-(0|[1-9]\\d*)-(codex-)?proposal-(0|[1-9]\\d*)$`,
  ).exec(proposalId);

  if (!match) {
    return null;
  }

  const eventIndex = Number(match[1]);

  if (!Number.isSafeInteger(eventIndex) || eventIndex < 0) {
    return null;
  }

  return {
    eventIndex,
    source: match[2] ? "codex" : "fallback",
  } as const;
}

function findExistingDraftCampaign(
  campaigns: readonly Campaign[],
  input: ReturnType<typeof proposalToCampaignDraftInput>,
) {
  return (
    campaigns.find(
      (campaign) =>
        campaign.status === "draft" &&
        campaign.targetMatchId === input.targetMatchId &&
        namesMatch(campaign.featuredProduct, input.featuredProduct) &&
        campaign.name === input.name,
    ) ?? null
  );
}

function namesMatch(left: string, right: string) {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

function deriveSimulatedFinalWhistleAt(kickoffUtc: string) {
  return new Date(Date.parse(kickoffUtc) + 110 * 60 * 1000).toISOString();
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
