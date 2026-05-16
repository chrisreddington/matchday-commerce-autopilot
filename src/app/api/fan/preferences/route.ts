import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getAppDatabase } from "@/lib/db";
import { getFanPreferences, setFanPreferences } from "@/lib/users";
import { normalizeFollowedMatchIds } from "@/lib/fan-preferences";
import { getTeamByCode } from "@/lib/tournament";

export const runtime = "nodejs";

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    preferences: getFanPreferences(getAppDatabase(), session.user.id),
  });
}

export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    favoriteTeamCode?: unknown;
    followedMatchIds?: unknown;
  };
  const favoriteTeamCode = parseFavoriteTeamCode(body.favoriteTeamCode);
  const followedMatchIds = Array.isArray(body.followedMatchIds)
    ? normalizeFollowedMatchIds(
        body.followedMatchIds.filter(
          (matchId): matchId is string => typeof matchId === "string",
        ),
      )
    : [];

  setFanPreferences(getAppDatabase(), session.user.id, {
    favoriteTeamCode,
    followedMatchIds,
  });

  return NextResponse.json({
    preferences: getFanPreferences(getAppDatabase(), session.user.id),
  });
}

function parseFavoriteTeamCode(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value !== "string" || !getTeamByCode(value)) {
    throw new Error("Favorite team is not in the local tournament data");
  }

  return value;
}
