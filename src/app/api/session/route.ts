import { NextRequest, NextResponse } from "next/server";
import { getAppDatabase, listCampaignsForTenant } from "@/lib/db";
import { getSignedInUser, toPublicUser } from "@/lib/http-auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = getSignedInUser(request);

  if (!user) {
    return NextResponse.json({ user: null, campaigns: [] });
  }

  return NextResponse.json({
    user: toPublicUser(user),
    campaigns: listCampaignsForTenant(getAppDatabase(), user.tenantId),
  });
}
