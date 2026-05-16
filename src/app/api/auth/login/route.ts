import { NextRequest, NextResponse } from "next/server";
import {
  authenticateUser,
  createSession,
  getAppDatabase,
  listCampaignsForTenant,
} from "@/lib/db";
import { setSessionCookie, toPublicUser } from "@/lib/http-auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const db = getAppDatabase();
  const user = authenticateUser(db, String(body.email ?? ""), String(body.password ?? ""));

  if (!user) {
    return NextResponse.json({ message: "Invalid email or password" }, { status: 401 });
  }

  const session = createSession(db, user.id);
  const response = NextResponse.json({
    user: toPublicUser(user),
    campaigns: listCampaignsForTenant(db, user.tenantId),
  });

  setSessionCookie(response, session.token);

  return response;
}
