import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getAppDatabase } from "@/lib/db";
import {
  changeStoredUserPassword,
  findUserById,
  getFanPreferences,
  setFanPreferences,
  updateStoredUserProfile,
} from "@/lib/users";
import { normalizeFollowedMatchIds } from "@/lib/fan-preferences";
import { getTeamByCode } from "@/lib/tournament";

export const runtime = "nodejs";

export async function GET() {
  const account = await getSignedInAccount();

  if (!account) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(account);
}

export async function PATCH(request: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const db = getAppDatabase();
  const body = (await request.json()) as {
    currentPassword?: unknown;
    favoriteTeamCode?: unknown;
    followedMatchIds?: unknown;
    name?: unknown;
    newPassword?: unknown;
  };

  try {
    if (typeof body.name === "string") {
      updateStoredUserProfile(db, session.user.id, { name: body.name });
    }

    const hasPasswordChange =
      body.currentPassword !== undefined || body.newPassword !== undefined;

    if (hasPasswordChange) {
      const currentPassword = String(body.currentPassword ?? "");
      const newPassword = String(body.newPassword ?? "");

      if (newPassword.length < 8) {
        return NextResponse.json(
          { message: "Password must be at least 8 characters." },
          { status: 400 },
        );
      }

      const changed = await changeStoredUserPassword(db, session.user.id, {
        currentPassword,
        newPassword,
      });

      if (!changed) {
        return NextResponse.json(
          { message: "Current password is incorrect." },
          { status: 400 },
        );
      }
    }

    if (
      body.favoriteTeamCode !== undefined ||
      body.followedMatchIds !== undefined
    ) {
      setFanPreferences(db, session.user.id, {
        favoriteTeamCode: parseFavoriteTeamCode(body.favoriteTeamCode),
        followedMatchIds: Array.isArray(body.followedMatchIds)
          ? normalizeFollowedMatchIds(
              body.followedMatchIds.filter(
                (matchId): matchId is string => typeof matchId === "string",
              ),
            )
          : getFanPreferences(db, session.user.id).followedMatchIds,
      });
    }
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Unable to update account.",
      },
      { status: 400 },
    );
  }

  return NextResponse.json(
    getAccountResponse(db, session.user.id),
  );
}

function getSignedInAccount() {
  return auth().then((session) => {
    if (!session?.user?.id) {
      return null;
    }

    return getAccountResponse(getAppDatabase(), session.user.id);
  });
}

function getAccountResponse(db: ReturnType<typeof getAppDatabase>, userId: string) {
  const user = findUserById(db, userId);

  if (!user) {
    return {
      preferences: { favoriteTeamCode: null, followedMatchIds: [] },
      user: null,
    };
  }

  return {
    preferences: getFanPreferences(db, userId),
    user: {
      email: user.email,
      id: user.id,
      name: user.name,
      role: user.role,
      tenantId: user.tenantId,
    },
  };
}

function parseFavoriteTeamCode(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value !== "string" || !getTeamByCode(value)) {
    throw new Error("Favorite team is not in the local tournament data.");
  }

  return value;
}
