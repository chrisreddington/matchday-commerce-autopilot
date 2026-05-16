import { NextRequest, NextResponse } from "next/server";
import {
  createCampaignRecord,
  getAppDatabase,
  listCampaignsForTenant,
} from "@/lib/db";
import { MatchResult } from "@/lib/campaigns";
import { getSignedInUser } from "@/lib/http-auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = getSignedInUser(request);

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    campaigns: listCampaignsForTenant(getAppDatabase(), user.tenantId),
  });
}

export async function POST(request: NextRequest) {
  const user = getSignedInUser(request);

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = getAppDatabase();
    createCampaignRecord(db, user, parseCampaignInput(await request.json()));

    return NextResponse.json({
      campaigns: listCampaignsForTenant(db, user.tenantId),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Campaign creation failed";
    const status = message === "Forbidden" ? 403 : 400;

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
  };
}

function parseResult(value: unknown): MatchResult {
  if (value === "home-win" || value === "away-win" || value === "draw") {
    return value;
  }

  throw new Error("Match result is required");
}

function requiredString(value: unknown, label: string) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label} is required`);
  }

  return value;
}
