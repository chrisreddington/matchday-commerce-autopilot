import { NextRequest, NextResponse } from "next/server";
import { MatchResult } from "@/lib/campaigns";
import { createCampaignRecord, getAppDatabase, listCampaignsForTenant } from "@/lib/db";
import { getSignedInUser } from "@/lib/http-auth";
import { getMatchEventStream } from "@/lib/match-events";

export const runtime = "nodejs";

export async function POST(request: NextRequest, context: { params: Promise<{ matchId: string }> }) {
  const user = getSignedInUser(request);
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (user.role !== "merchandiser") return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const { matchId } = await context.params;
  const stream = getMatchEventStream(matchId);
  if (!stream) return NextResponse.json({ message: "Live coverage not found" }, { status: 404 });

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const db = getAppDatabase();
    const campaign = createCampaignRecord(db, user, {
      name: requiredString(body.name, "Campaign name"),
      match: `${stream.fixture.homeTeam} v ${stream.fixture.awayTeam}`,
      featuredProduct: requiredString(body.featuredProduct, "Featured product"),
      discountPercent: Number(body.discountPercent),
      minimumBasketValueMinor: Number(body.minimumBasketValueMinor),
      requiredResult: parseResult(body.requiredResult),
      finalWhistleAt: requiredString(body.finalWhistleAt, "Final whistle time"),
    });

    return NextResponse.json({ campaign, campaigns: listCampaignsForTenant(db, user.tenantId) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Campaign draft creation failed";
    return NextResponse.json({ message }, { status: 400 });
  }
}

function parseResult(value: unknown): MatchResult {
  if (value === "home-win" || value === "away-win" || value === "draw") return value;
  throw new Error("Match result is required");
}

function requiredString(value: unknown, label: string) {
  if (typeof value !== "string" || value.trim().length === 0) throw new Error(`${label} is required`);
  return value;
}
