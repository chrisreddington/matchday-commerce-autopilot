import {
  runFanLiveTurn,
  runMerchantLiveTurn,
  type FanLivePromptContext,
  type FanLiveTurn,
  type MerchantLivePromptContext,
  type MerchantLiveTurn,
} from "./codex-live-agents";
import { produceFanInsight } from "./fan-agent";
import { produceMerchantProposals } from "./merchant-agent";
import type { LiveMatchState } from "./reducer";
import type { LiveMatchEvent, LiveMatchPackage } from "./schema";

export type LiveAgentSource = "codex" | "fallback";

export type LiveAgentSnapshot = {
  eventIndex: number;
  tick: number;
  timestampLabel: string;
};

export type LiveAgentTurnInput<TContext> = {
  context: TContext;
  snapshot: LiveAgentSnapshot;
};

export type LiveAgentTransparencyEvent = {
  eventIndex: number;
  id: string;
  message: string;
  source: "fan-agent" | "merchant-agent";
  status: "fallback" | "success";
  tick: number;
  timestampLabel: string;
};

export type LiveAgentFanInsight = {
  predictedScore: string;
  probabilities: { awayWin: number; draw: number; homeWin: number };
  rationaleTokens: string[];
  tournamentImpact: string[];
};

export type LiveAgentMerchantProposal = {
  audienceSegment: string;
  autoPublish: false;
  discountPercent: number;
  durationMinutes: number;
  featuredProduct: string;
  id: string;
  minimumBasketValueMinor: number;
  rationale: string;
  status: "proposed";
  targetMatchId: string;
  targetTeamCode: string | null;
  title: string;
  trigger: string;
};

type NormalizableMerchantProposal = {
  audienceSegment?: string;
  autoPublish?: boolean;
  discountPercent?: number;
  durationMinutes?: number;
  featuredProduct?: string;
  id?: string;
  minimumBasketValueMinor?: number;
  rationale?: string;
  status?: string;
  targetMatchId?: string;
  targetTeamCode?: string | null;
  title?: string;
  trigger?: string;
};

export type LiveAgentOrchestrationResult = {
  fan: {
    insight: LiveAgentFanInsight;
    source: LiveAgentSource;
  };
  merchant: {
    proposals: LiveAgentMerchantProposal[];
    source: LiveAgentSource;
  };
  transparency: LiveAgentTransparencyEvent[];
};

export type LiveAgentOrchestratorInput = {
  liveMatch: LiveMatchPackage;
  products: string[];
  runFanTurn?: (input: LiveAgentTurnInput<FanLivePromptContext>) => Promise<FanLiveTurn>;
  runMerchantTurn?: (
    input: LiveAgentTurnInput<MerchantLivePromptContext>,
  ) => Promise<MerchantLiveTurn>;
  state: LiveMatchState;
};

export async function orchestrateLiveAgents({
  liveMatch,
  products,
  runFanTurn = ({ context }) => runFanLiveTurn(context),
  runMerchantTurn = ({ context }) => runMerchantLiveTurn(context),
  state,
}: LiveAgentOrchestratorInput): Promise<LiveAgentOrchestrationResult> {
  const snapshot = buildSnapshot(state);
  const sharedContext = buildSharedContext(liveMatch, state);
  const fanContext: FanLivePromptContext = {
    ...sharedContext,
    clockLabel: snapshot.timestampLabel,
    statsLabel: buildStatsLabel(liveMatch, state),
    tournamentContext: liveMatch.context.tournamentImpact,
  };
  const merchantContext: MerchantLivePromptContext = {
    matchLabel: sharedContext.matchLabel,
    products,
    recentEvents: sharedContext.recentEvents,
    scoreLabel: sharedContext.scoreLabel,
  };

  const fanPromise = settleTurn(() => runFanTurn({ context: fanContext, snapshot }));
  const merchantPromise = settleTurn(() => runMerchantTurn({ context: merchantContext, snapshot }));
  const [fanResult, merchantResult] = await Promise.allSettled([fanPromise, merchantPromise]);
  const fan =
    fanResult.status === "fulfilled"
      ? {
          insight: normalizeCodexFanInsight(fanResult.value),
          source: "codex" as const,
        }
      : {
          insight: produceFanInsight({ liveMatch, state }),
          source: "fallback" as const,
        };
  const merchant =
    merchantResult.status === "fulfilled"
      ? {
          proposals: merchantResult.value.proposals.map((proposal, index) =>
            normalizeMerchantProposal(proposal, index, liveMatch),
          ),
          source: "codex" as const,
        }
      : {
          proposals: produceMerchantProposals({ liveMatch, state }).map((proposal, index) =>
            normalizeMerchantProposal(proposal, index, liveMatch),
          ),
          source: "fallback" as const,
        };

  return {
    fan,
    merchant,
    transparency: [
      buildTransparencyEvent("fan-agent", fan.source, snapshot, sharedContext.matchLabel),
      buildTransparencyEvent("merchant-agent", merchant.source, snapshot, sharedContext.matchLabel),
    ],
  };
}

function buildSnapshot(state: LiveMatchState): LiveAgentSnapshot {
  const eventIndex = state.currentEvent?.index ?? 0;

  return {
    eventIndex,
    tick: eventIndex,
    timestampLabel: formatClockLabel(state.clock.minute, state.clock.second),
  };
}

function settleTurn<T>(runTurn: () => Promise<T>): Promise<T> {
  try {
    return Promise.resolve(runTurn());
  } catch (error) {
    return Promise.reject(error);
  }
}

function buildSharedContext(liveMatch: LiveMatchPackage, state: LiveMatchState) {
  const teamNames = getFixtureTeamNames(liveMatch);

  return {
    matchLabel: `${teamNames.home} v ${teamNames.away}`,
    recentEvents: buildRecentEventLabels(state),
    scoreLabel: `${teamNames.home} ${state.score.home}-${state.score.away} ${teamNames.away}`,
  };
}

function buildStatsLabel(liveMatch: LiveMatchPackage, state: LiveMatchState): string {
  const teamNames = getFixtureTeamNames(liveMatch);

  return [
    `${teamNames.home} xG ${state.stats.home.xg.toFixed(2)}, ${state.stats.home.shots} shots`,
    `${teamNames.away} xG ${state.stats.away.xg.toFixed(2)}, ${state.stats.away.shots} shots`,
    `Momentum: ${state.momentum.label}`,
  ].join("; ");
}

function buildRecentEventLabels(state: LiveMatchState): string[] {
  const timelineEvents = state.timeline.slice(-4).map((event) => {
    return `${event.minute}' ${event.teamName}: ${event.label}`;
  });

  if (timelineEvents.length > 0) {
    return timelineEvents;
  }

  if (state.currentEvent) {
    return [formatMatchEvent(state.currentEvent)];
  }

  return ["Replay awaiting first local event"];
}

function formatMatchEvent(event: LiveMatchEvent): string {
  const playerLabel = event.player ? ` by ${event.player.name}` : "";

  return `${event.minute}' ${event.team.name}: ${event.type.name}${playerLabel}`;
}

function normalizeCodexFanInsight(turn: FanLiveTurn): LiveAgentFanInsight {
  return {
    predictedScore: turn.predictedScore,
    probabilities: turn.probabilities,
    rationaleTokens: tokenizeRationale(turn.rationale),
    tournamentImpact: turn.tournamentImpact,
  };
}

function normalizeMerchantProposal(
  proposal: NormalizableMerchantProposal,
  index: number,
  liveMatch: LiveMatchPackage,
): LiveAgentMerchantProposal {
  return {
    audienceSegment: proposal.audienceSegment ?? "Matchday segment",
    autoPublish: false,
    discountPercent: proposal.discountPercent ?? 10,
    durationMinutes: proposal.durationMinutes ?? 10,
    featuredProduct: proposal.featuredProduct ?? "Matchday product",
    id: proposal.id ?? `${liveMatch.fixture.id}-codex-proposal-${index + 1}`,
    minimumBasketValueMinor: proposal.minimumBasketValueMinor ?? 0,
    rationale: proposal.rationale ?? "Local live signal detected.",
    status: "proposed",
    targetMatchId: proposal.targetMatchId ?? liveMatch.fixture.id,
    targetTeamCode: proposal.targetTeamCode ?? null,
    title: proposal.title ?? "Matchday live proposal",
    trigger: proposal.trigger ?? "Live match signal",
  };
}

function buildTransparencyEvent(
  source: LiveAgentTransparencyEvent["source"],
  resultSource: LiveAgentSource,
  snapshot: LiveAgentSnapshot,
  matchLabel: string,
): LiveAgentTransparencyEvent {
  const succeeded = resultSource === "codex";
  const agentLabel = source === "fan-agent" ? "Fan insight" : "Merchant proposals";

  return {
    eventIndex: snapshot.eventIndex,
    id: `${snapshot.eventIndex}-${source}`,
    message: succeeded
      ? `${agentLabel} prepared for ${matchLabel}.`
      : `${agentLabel} used deterministic fallback for ${matchLabel}.`,
    source,
    status: succeeded ? "success" : "fallback",
    tick: snapshot.tick,
    timestampLabel: snapshot.timestampLabel,
  };
}

function getFixtureTeamNames(liveMatch: LiveMatchPackage): { away: string; home: string } {
  return {
    away: liveMatch.fixture.awayTeamName ?? "Secondary team",
    home: liveMatch.fixture.homeTeamName ?? "Primary team",
  };
}

function formatClockLabel(minute: number, second: number): string {
  return `${minute}:${String(second).padStart(2, "0")}`;
}

function tokenizeRationale(rationale: string): string[] {
  const trimmed = rationale.trim();

  return trimmed.length > 0 ? trimmed.split(/\s+/) : [];
}
