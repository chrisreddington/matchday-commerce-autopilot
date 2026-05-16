import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { canAccessAdmin } from "@/lib/authz";
import { runCodexStudio } from "@/lib/codex-studio-runner";
import { normalizeMatchResult, type MatchResult } from "@/lib/campaigns";
import type { CodexStudioMode } from "@/lib/matchday-insights";
import { getMatchById, getTeamByCode, type TeamCode } from "@/lib/tournament";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!canAccessAdmin(user) || !user.tenantId) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const teamCode = parseTargetTeamCode(body.targetTeamCode);
    const matchId = parseTargetMatchId(body.targetMatchId, teamCode);
    const result = await runCodexStudio({
      basketValueMinor: requiredNumber(body.basketValueMinor, "Basket value"),
      featuredProduct: requiredString(body.featuredProduct, "Featured product"),
      finalWhistleAt: requiredString(body.finalWhistleAt, "Final whistle"),
      matchId,
      merchantBrief: optionalString(body.merchantBrief) ?? undefined,
      mode: parseMode(body.mode),
      requiredResult: parseResult(body.requiredResult),
      teamCode,
    });

    return NextResponse.json({ result });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Studio run failed" },
      { status: 400 },
    );
  }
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

  throw new Error("Studio mode is required");
}

function parseResult(value: unknown): MatchResult {
  const result = normalizeMatchResult(value);

  if (result) {
    return result;
  }

  throw new Error("Required result is invalid");
}

function requiredNumber(value: unknown, label: string) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(`${label} is required`);
  }

  return number;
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
