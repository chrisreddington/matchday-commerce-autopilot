import { NextRequest, NextResponse } from "next/server";
import { createSession, createUser, getAppDatabase } from "@/lib/db";
import { setSessionCookie, toPublicUser } from "@/lib/http-auth";
import { UserRole } from "@/lib/campaigns";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const role = body.role === "viewer" ? "viewer" : "merchandiser";

  try {
    const db = getAppDatabase();
    const user = createUser(db, {
      name: requiredString(body.name, "Name"),
      email: requiredString(body.email, "Email"),
      password: requiredString(body.password, "Password"),
      tenantName: requiredString(body.tenantName, "Tenant name"),
      role: role satisfies UserRole,
    });
    const session = createSession(db, user.id);
    const response = NextResponse.json({ user: toPublicUser(user), campaigns: [] });

    setSessionCookie(response, session.token);

    return response;
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Signup failed" },
      { status: 400 },
    );
  }
}

function requiredString(value: unknown, label: string) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label} is required`);
  }

  return value;
}
