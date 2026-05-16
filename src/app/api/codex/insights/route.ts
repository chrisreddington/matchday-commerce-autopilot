import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { canAccessAdmin } from "@/lib/authz";
import {
  createMatchdayInsightRecord,
  getAppDatabase,
  listInsightsForTenant,
} from "@/lib/db";
import type { CodexStudioMode, MatchdayInsightInput } from "@/lib/matchday-insights";
import { getMatchById, getTeamByCode, type TeamCode } from "@/lib/tournament";

export const runtime = "nodejs";

export async function GET() {
  const user = await getAdminUser();

  if (!user.response.ok) {
    return user.response;
  }

  return NextResponse.json({
    insights: listInsightsForTenant(getAppDatabase(), user.value.tenantId),
  });
}

export async function POST(request: NextRequest) {
  const user = await getAdminUser();

  if (!user.response.ok) {
    return user.response;
  }

  try {
    const body = (await request.json()) as { insights?: unknown };
    const insights = Array.isArray(body.insights)
      ? body.insights.map(parseInsightInput)
      : [parseInsightInput(body)];
    const db = getAppDatabase();

    for (const insight of insights) {
      createMatchdayInsightRecord(db, user.value, insight);
    }

    return NextResponse.json({
      insights: listInsightsForTenant(db, user.value.tenantId),
    });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Insight publish failed" },
      { status: 400 },
    );
  }
}

async function getAdminUser() {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    return {
      response: NextResponse.json({ message: "Unauthorized" }, { status: 401 }),
      value: null as never,
    };
  }

  if (!canAccessAdmin(user) || !user.tenantId) {
    return {
      response: NextResponse.json({ message: "Forbidden" }, { status: 403 }),
      value: null as never,
    };
  }

  return {
    response: NextResponse.json({}),
    value: {
      id: user.id,
      role: user.role,
      tenantId: user.tenantId,
    },
  };
}

function parseInsightInput(value: unknown): MatchdayInsightInput {
  const body = value as Record<string, unknown>;
  const targetTeamCode = parseTargetTeamCode(body.targetTeamCode);
  const targetMatchId = parseTargetMatchId(body.targetMatchId, targetTeamCode);

  return {
    body: requiredString(body.body, "Insight body"),
    category: parseMode(body.category),
    citations: Array.isArray(body.citations)
      ? body.citations.filter((item): item is string => typeof item === "string")
      : [],
    status: "published",
    summary: requiredString(body.summary, "Insight summary"),
    targetMatchId,
    targetTeamCode,
    title: requiredString(body.title, "Insight title"),
  };
}

function parseMode(value: unknown): CodexStudioMode {
  if (
    value === "tactician" ||
    value === "rivalry" ||
    value === "final-whistle" ||
    value === "fan-pulse"
  ) {
    return value;
  }

  throw new Error("Insight category is required");
}

function requiredString(value: unknown, label: string) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} is required`);
  }

  return value.trim();
}

function optionalString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseTargetTeamCode(value: unknown): TeamCode | null {
  const teamCode = optionalString(value);

  if (!teamCode) {
    return null;
  }

  if (!getTeamByCode(teamCode)) {
    throw new Error("Target team is not in the local tournament data");
  }

  return teamCode as TeamCode;
}

function parseTargetMatchId(value: unknown, teamCode: TeamCode | null) {
  const matchId = optionalString(value);

  if (!matchId) {
    return null;
  }

  const match = getMatchById(matchId);

  if (!match) {
    throw new Error("Target match is not in the local tournament data");
  }

  if (
    teamCode &&
    match.homeTeamCode !== teamCode &&
    match.awayTeamCode !== teamCode
  ) {
    throw new Error("Target match does not include the selected team");
  }

  return matchId;
}
