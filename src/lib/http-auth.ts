import { NextRequest, NextResponse } from "next/server";
import { getAppDatabase, getUserBySessionToken } from "./db";

export const sessionCookieName = "matchday_session";

export function getSessionToken(request: NextRequest) {
  return request.cookies.get(sessionCookieName)?.value ?? null;
}

export function getSignedInUser(request: NextRequest) {
  return getUserBySessionToken(getAppDatabase(), getSessionToken(request));
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(sessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(sessionCookieName, "", {
    expires: new Date(0),
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
}

export function toPublicUser(user: NonNullable<ReturnType<typeof getSignedInUser>>) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
    tenantName: user.tenantName,
  };
}
