import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  createCampaignRecord,
  getAppDatabase,
  getTenantNameById,
  listCampaignsForTenant,
  updateCampaignRecord,
} from "@/lib/db";
import { normalizeMatchResult, type MatchResult } from "@/lib/campaigns";
import { canAccessAdmin } from "@/lib/authz";
import { getMatchById, getTeamByCode } from "@/lib/tournament";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCampaignUser();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!canAccessAdmin(user) || !user.tenantId) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({
    campaigns: listCampaignsForTenant(getAppDatabase(), user.tenantId),
  });
}

export async function POST(request: NextRequest) {
  const user = await getCampaignUser();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!canAccessAdmin(user) || !user.tenantId) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  try {
    const db = getAppDatabase();
    const tenantId = user.tenantId;
    createCampaignRecord(
      db,
      { id: user.id, role: user.role, tenantId },
      parseCampaignInput(await request.json()),
    );

    return NextResponse.json({
      campaigns: listCampaignsForTenant(db, tenantId),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Campaign creation failed";
    const status = message === "Forbidden" ? 403 : 400;

    return NextResponse.json({ message }, { status });
  }
}

export async function PUT(request: NextRequest) {
  const user = await getCampaignUser();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!canAccessAdmin(user) || !user.tenantId) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const campaignId = requiredString(body.id, "Campaign id");
    const db = getAppDatabase();
    const tenantId = user.tenantId;
    const updatedCampaign = updateCampaignRecord(
      db,
      { id: user.id, role: user.role, tenantId },
      campaignId,
      parseCampaignInput(body),
    );
    const campaigns = listCampaignsForTenant(db, tenantId);

    return NextResponse.json({
      campaigns: [
        updatedCampaign,
        ...campaigns.filter((campaign) => campaign.id !== updatedCampaign.id),
      ],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Campaign update failed";
    const status = message === "Forbidden" ? 403 : message === "Campaign not found" ? 404 : 400;

    return NextResponse.json({ message }, { status });
  }
}

function parseCampaignInput(body: Record<string, unknown>) {
  return {
    name: requiredString(body.name, "Campaign name"),
    match: requiredString(body.match, "Match"),
    featuredProduct: requiredString(body.featuredProduct, "Featured product"),
    discountPercent: Number(body.discountPercent),
    minimumBasketValueMinor: Number(body.minimumBasketValueMinor),
    requiredResult: parseResult(body.requiredResult),
    finalWhistleAt: requiredString(body.finalWhistleAt, "Final whistle time"),
    targetTeamCode: parseTargetTeamCode(body.targetTeamCode),
    targetMatchId: parseTargetMatchId(body.targetMatchId, body.targetTeamCode),
  };
}

function parseResult(value: unknown): MatchResult {
  const result = normalizeMatchResult(value);

  if (result) {
    return result;
  }

  throw new Error("Match result is required");
}

function requiredString(value: unknown, label: string) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label} is required`);
  }

  return value;
}

function optionalString(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    throw new Error("Campaign target is invalid");
  }

  return value.trim() || null;
}

function parseTargetTeamCode(value: unknown) {
  const teamCode = optionalString(value);

  if (teamCode && !getTeamByCode(teamCode)) {
    throw new Error("Target team is not in the local tournament data");
  }

  return teamCode;
}

function parseTargetMatchId(value: unknown, teamValue: unknown) {
  const matchId = optionalString(value);

  if (!matchId) {
    return null;
  }

  const match = getMatchById(matchId);

  if (!match) {
    throw new Error("Target match is not in the local tournament data");
  }

  const teamCode = optionalString(teamValue);

  if (
    teamCode &&
    match.homeTeamCode !== teamCode &&
    match.awayTeamCode !== teamCode
  ) {
    throw new Error("Target match must include the target team");
  }

  return matchId;
}

async function getCampaignUser() {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
    tenantName: user.tenantId
      ? getTenantNameById(getAppDatabase(), user.tenantId)
      : "",
  };
}
