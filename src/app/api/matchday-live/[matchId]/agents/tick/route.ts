import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import { canAccessAdmin } from "@/lib/authz";
import { getAppDatabase, listProductsForTenant } from "@/lib/db";
import {
  orchestrateFanLiveAgent,
  orchestrateLiveAgents,
} from "@/lib/matchday-live/agent-orchestrator";
import { getLiveCoverageForMatch } from "@/lib/matchday-live/coverage";
import { loadLiveMatchPackage } from "@/lib/matchday-live/loader";
import { reduceLiveMatchToIndex } from "@/lib/matchday-live/reducer";
import type { LiveMatchPackage } from "@/lib/matchday-live/schema";

export const runtime = "nodejs";

type AgentTickRequestBody = {
  eventIndex?: unknown;
  includeMerchant?: unknown;
};

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ matchId: string }> },
) {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { matchId } = await context.params;
  const coverage = getLiveCoverageForMatch(matchId);

  if (!coverage) {
    return NextResponse.json({ message: "Live coverage not found" }, { status: 404 });
  }

  const body = await readRequestBody(request);
  const includeMerchant = body.includeMerchant === true;

  if (includeMerchant && (!canAccessAdmin(user) || !user.tenantId)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const liveMatch = await loadLiveMatchPackage(matchId);

  if (!liveMatch) {
    return NextResponse.json({ message: "Live coverage not found" }, { status: 404 });
  }

  const eventIndex = clampEventIndex(body.eventIndex, liveMatch);
  const state = reduceLiveMatchToIndex(liveMatch, eventIndex);

  if (!includeMerchant) {
    const result = await orchestrateFanLiveAgent({ liveMatch, state });

    return NextResponse.json({
      eventIndex,
      ...result,
    });
  }

  const tenantId = user.tenantId;

  if (!tenantId) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const products = listProductsForTenant(getAppDatabase(), tenantId).map(
    (product) => product.name,
  );
  const result = await orchestrateLiveAgents({ liveMatch, products, state });

  return NextResponse.json({
    eventIndex,
    ...result,
  });
}

async function readRequestBody(request: NextRequest): Promise<AgentTickRequestBody> {
  try {
    const parsed = (await request.json()) as AgentTickRequestBody;

    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function clampEventIndex(value: unknown, liveMatch: LiveMatchPackage) {
  const index = typeof value === "number" && Number.isFinite(value) ? Math.floor(value) : 0;

  return Math.max(0, Math.min(liveMatch.events.length - 1, index));
}
