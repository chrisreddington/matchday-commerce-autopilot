import { NextRequest, NextResponse } from "next/server";
import { deleteSession, getAppDatabase } from "@/lib/db";
import { clearSessionCookie, getSessionToken } from "@/lib/http-auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const token = getSessionToken(request);

  if (token) {
    deleteSession(getAppDatabase(), token);
  }

  const response = NextResponse.json({ user: null, campaigns: [] });
  clearSessionCookie(response);

  return response;
}
