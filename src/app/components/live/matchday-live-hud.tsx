"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StorefrontThemeProvider } from "@/app/components/storefront/theme-provider";
import type { SessionUser } from "@/lib/authz";
import type {
  LiveAgentFanInsight,
  LiveAgentMerchantProposal,
  LiveAgentOrchestrationResult,
  LiveAgentTransparencyEvent,
  LiveAgentSource,
} from "@/lib/matchday-live/agent-orchestrator";
import type { LiveCoverageSummary } from "@/lib/matchday-live/coverage";
import { produceFanInsight } from "@/lib/matchday-live/fan-agent";
import type { MerchantLiveProposal } from "@/lib/matchday-live/merchant-agent";
import { produceMerchantProposals } from "@/lib/matchday-live/merchant-agent";
import type { LiveMatchState } from "@/lib/matchday-live/reducer";
import { reduceLiveMatchToIndex } from "@/lib/matchday-live/reducer";
import type { LiveMatchEvent, LiveMatchPackage } from "@/lib/matchday-live/schema";
import type { TenantProduct } from "@/lib/products";
import type { TeamCode } from "@/lib/tournament";
import { useReplayClock } from "./use-replay-clock";

type MatchdayLiveHudBaseProps = {
  coverage: LiveCoverageSummary;
  liveMatch: LiveMatchPackage;
  user: SessionUser;
};

type FanMatchdayLiveHudProps = MatchdayLiveHudBaseProps & {
  products?: never;
  role: "fan";
};

type MerchantMatchdayLiveHudProps = MatchdayLiveHudBaseProps & {
  products: readonly TenantProduct[];
  role: "merchant";
};

export type MatchdayLiveHudProps =
  | FanMatchdayLiveHudProps
  | MerchantMatchdayLiveHudProps;

type ProposalDraftState = {
  message: string;
  proposalId: string | null;
  tone: "error" | "idle" | "success";
};

type LiveAgentHudResult = {
  eventIndex: number;
  fan: LiveAgentOrchestrationResult["fan"];
  merchant?: LiveAgentOrchestrationResult["merchant"];
  transparency: LiveAgentTransparencyEvent[];
};

type AgentRunState = {
  sampledAtLabel: string | null;
  message: string;
  status: "error" | "fallback" | "idle" | "running" | "success";
};

type FanPredictionLogEntry = {
  eventIndex: number;
  id: string;
  insight: RenderableFanInsight;
  scoreLabel: string;
  source: LiveAgentSource;
  timestampLabel: string;
};

type RenderableFanInsight = ReturnType<typeof produceFanInsight> | LiveAgentFanInsight;
type RenderableMerchantProposal = MerchantLiveProposal | LiveAgentMerchantProposal;

const initialDraftState: ProposalDraftState = {
  message: "No merchant action taken.",
  proposalId: null,
  tone: "idle",
};

const initialAgentRunState: AgentRunState = {
  sampledAtLabel: null,
  message: "Awaiting the first live commentary update.",
  status: "idle",
};
const agentHeartbeatMatchSeconds = 60;
const maxFanPredictionLogEntries = 60;
const maxAgentAttemptsPerSample = 2;
const pitchOverlayWindowSeconds = 10 * 60;

export function MatchdayLiveHud(props: MatchdayLiveHudProps) {
  const { coverage, liveMatch, role } = props;
  const tick = useReplayClock({
    events: liveMatch.events,
    kickoffAt: coverage.kickoffAt,
  });
  const state = useMemo(
    () => reduceLiveMatchToIndex(liveMatch, tick.eventIndex),
    [liveMatch, tick.eventIndex],
  );
  const fanInsight = useMemo(
    () => produceFanInsight({ liveMatch, state }),
    [liveMatch, state],
  );
  const proposals = useMemo(
    () => (role === "merchant" ? produceMerchantProposals({ liveMatch, state }) : []),
    [liveMatch, role, state],
  );
  const transparency = useMemo(
    () => buildTransparencyEvents({ liveMatch, source: "fallback", state }),
    [liveMatch, state],
  );
  const [agentResult, setAgentResult] = useState<LiveAgentHudResult | null>(null);
  const [agentRunState, setAgentRunState] = useState<AgentRunState>(initialAgentRunState);
  const [agentRetryNonce, setAgentRetryNonce] = useState(0);
  const [fanPredictionLog, setFanPredictionLog] = useState<FanPredictionLogEntry[]>([]);
  const latestAgentRequestRef = useRef(0);
  const requestedAgentBucketRef = useRef<string | null>(null);
  const agentRequestAttemptsRef = useRef<Map<string, number>>(new Map());
  const agentRequestInFlightRef = useRef(false);
  const queuedAgentRequestRef = useRef(false);
  const teams = getFixtureTeamNames(liveMatch, coverage);
  const themeTeamCode = liveMatch.fixture.homeTeamCode as TeamCode | null;
  const productNames = role === "merchant" ? props.products.map((product) => product.name) : [];
  const isFullTime = tick.eventIndex >= liveMatch.events.length - 1;
  const replayClock = useMemo(() => getClockFromMatchSeconds(tick.matchSeconds), [tick.matchSeconds]);
  const agentSampleKey = getAgentSampleKey(state, tick.matchSeconds);
  const agentSampleLabel = formatClock(replayClock);
  const actualScoreLabel = formatActualScore(state.score);
  const displayedFanInsight = fanPredictionLog[0]?.insight ?? agentResult?.fan.insight ?? fanInsight;
  const displayedProposals =
    role === "merchant" ? agentResult?.merchant?.proposals ?? proposals : [];
  const displayedTransparency =
    role === "merchant" && agentResult?.merchant ? agentResult.transparency : transparency;
  const fanAgentSource = agentResult?.fan.source ?? "fallback";
  const merchantAgentSource = agentResult?.merchant?.source ?? "fallback";

  useEffect(() => {
    if (isFullTime) {
      return;
    }

    const requestBaseKey = `${liveMatch.fixture.id}-${role}-${agentSampleKey}`;
    const requestKey = `${requestBaseKey}-${agentRetryNonce}`;

    if (requestedAgentBucketRef.current === requestKey) {
      return;
    }

    const previousAttempts = agentRequestAttemptsRef.current.get(requestBaseKey) ?? 0;

    if (previousAttempts >= maxAgentAttemptsPerSample) {
      return;
    }

    const attempt = previousAttempts + 1;

    if (agentRequestInFlightRef.current) {
      queuedAgentRequestRef.current = true;
      return;
    }

    agentRequestAttemptsRef.current.set(requestBaseKey, attempt);
    requestedAgentBucketRef.current = requestKey;
    agentRequestInFlightRef.current = true;
    const requestToken = latestAgentRequestRef.current + 1;
    latestAgentRequestRef.current = requestToken;
    setAgentRunState({
      message:
        attempt > 1
          ? `Refreshing live commentary again for ${agentSampleLabel}.`
          : `Refreshing live commentary for ${agentSampleLabel}.`,
      sampledAtLabel: agentSampleLabel,
      status: "running",
    });

    let cancelled = false;
    let shouldRequestAgain = false;

    async function runAgentTick() {
      try {
        const response = await fetch(getAgentTickEndpoint(liveMatch.fixture.id), {
          body: JSON.stringify({
            eventIndex: tick.eventIndex,
            includeMerchant: role === "merchant",
          }),
          headers: { "content-type": "application/json" },
          method: "POST",
        });
        const payload = (await response.json()) as LiveAgentHudResult & { message?: string };

        if (!response.ok) {
          throw new Error(payload.message ?? "Codex agent endpoint rejected the tick.");
        }

        if (cancelled || latestAgentRequestRef.current !== requestToken) {
          return;
        }

        setAgentResult(payload);
        setFanPredictionLog((current) =>
          [
            {
              eventIndex: payload.eventIndex,
              id: `${payload.eventIndex}-${payload.fan.source}`,
              insight: payload.fan.insight,
              scoreLabel: actualScoreLabel,
              source: payload.fan.source,
              timestampLabel: agentSampleLabel,
            },
            ...current.filter((entry) => entry.eventIndex !== payload.eventIndex),
          ].slice(0, maxFanPredictionLogEntries),
        );
        const sources = [payload.fan.source, payload.merchant?.source].filter(Boolean);
        const allCodex = sources.length > 0 && sources.every((source) => source === "codex");
        setAgentRunState({
          message: allCodex
            ? "Live commentary refreshed."
            : "Live commentary refreshed from the current match state.",
          sampledAtLabel: agentSampleLabel,
          status: allCodex ? "success" : "fallback",
        });
        if (!allCodex && attempt < maxAgentAttemptsPerSample) {
          shouldRequestAgain = true;
        }
      } catch (error) {
        if (cancelled || latestAgentRequestRef.current !== requestToken) {
          return;
        }

        setAgentRunState({
          message: "Live commentary is refreshing again from the current match state.",
          sampledAtLabel: agentSampleLabel,
          status: "error",
        });
        if (attempt < maxAgentAttemptsPerSample) {
          shouldRequestAgain = true;
        }
      } finally {
        if (latestAgentRequestRef.current === requestToken) {
          agentRequestInFlightRef.current = false;
        }

        if (shouldRequestAgain || queuedAgentRequestRef.current) {
          queuedAgentRequestRef.current = false;
          setAgentRetryNonce((nonce) => nonce + 1);
        }
      }
    }

    void runAgentTick();

    return () => {
      cancelled = true;
      if (
        latestAgentRequestRef.current === requestToken &&
        requestedAgentBucketRef.current === requestKey
      ) {
        requestedAgentBucketRef.current = null;
      }
    };
  }, [actualScoreLabel, agentRetryNonce, agentSampleKey, isFullTime, liveMatch.fixture.id, role]);

  return (
    <StorefrontThemeProvider
      className="matchday-live-shell matchday-themed-canvas"
      teamCode={themeTeamCode}
    >
      <main className="mx-auto min-h-[calc(100vh-5rem)] max-w-[94rem] px-4 py-6 sm:px-6 lg:py-8">
        <ScoreBar
          clock={replayClock}
          isFullTime={isFullTime}
          liveMatch={liveMatch}
          state={state}
          teams={teams}
        />

        <div
          className="matchday-live-grid mt-4"
          data-role={role}
        >
          <section
            aria-labelledby="live-pitch-heading"
            className="matchday-live-panel matchday-live-pitch-panel"
          >
            <div className="matchday-live-panel-heading">
              <div>
                <p className="matchday-section-kicker">Local replay feed</p>
                <h2 id="live-pitch-heading">Pressure map</h2>
              </div>
              <span className="matchday-live-clock">{formatClock(replayClock)}</span>
            </div>
            <LivePitch
              events={liveMatch.events}
              eventIndex={tick.eventIndex}
              matchSeconds={tick.matchSeconds}
              state={state}
              teams={teams}
            />
            <PitchLegend />
            <TimelineRibbon
              isFullTime={isFullTime}
              state={state}
            />
          </section>

          <section
            aria-labelledby="live-intelligence-heading"
            className="matchday-live-panel matchday-live-intelligence-panel"
          >
            <div className="matchday-live-panel-heading">
              <div>
                <p className="matchday-section-kicker">Fan intelligence</p>
                <h2 id="live-intelligence-heading">Fan prediction</h2>
              </div>
              <div className="matchday-live-agent-pills">
                <span className="matchday-live-pill">{state.momentum.label}</span>
                <AgentSourceBadge
                  label="Fan agent"
                  runState={agentRunState}
                  source={fanAgentSource}
                />
              </div>
            </div>
            <StatTiles state={state} teams={teams} />
            <FanPrediction
              currentScoreLabel={actualScoreLabel}
              entries={fanPredictionLog}
              insight={displayedFanInsight}
              teams={teams}
            />
          </section>

          {role === "merchant" ? (
            <MerchantProposalQueue
              matchId={liveMatch.fixture.id}
              merchantAgentSource={merchantAgentSource}
              agentRunState={agentRunState}
              productNames={productNames}
              proposals={displayedProposals}
            />
          ) : null}
        </div>

        {role === "merchant" ? <TransparencyTicker events={displayedTransparency} /> : null}
      </main>
    </StorefrontThemeProvider>
  );
}

function AgentSourceBadge({
  label,
  runState,
  source,
}: {
  label: "Fan agent" | "Merchant agent";
  runState: AgentRunState;
  source: LiveAgentSource;
}) {
  const labelText = label === "Fan agent" ? "Live commentary" : "Promo ideas";
  const statusLabel =
    runState.status === "running"
      ? `${labelText} updating`
      : runState.status === "error"
        ? `${labelText} refreshing`
        : `${labelText} updated`;

  return (
    <span
      aria-label={`${label} status`}
      className="matchday-live-agent-source"
      data-status={runState.status === "running" ? "running" : source}
      role="status"
      title={runState.message}
    >
      {statusLabel}
      {runState.sampledAtLabel ? <small>last updated {runState.sampledAtLabel}</small> : null}
    </span>
  );
}

function ScoreBar({
  clock,
  isFullTime,
  liveMatch,
  state,
  teams,
}: {
  clock: LiveMatchState["clock"];
  isFullTime: boolean;
  liveMatch: LiveMatchPackage;
  state: LiveMatchState;
  teams: FixtureTeamNames;
}) {
  const scoreLabel = `${teams.home} ${state.score.home}-${state.score.away} ${teams.away}`;
  const phaseLabel = isFullTime ? "Full time" : formatPhase(state.phase);

  return (
    <header
      aria-label={`${teams.home} v ${teams.away} live score`}
      className="matchday-live-scorebar"
      role="banner"
    >
      <div className="matchday-live-scorebar__team">
        <span>{teams.home}</span>
        <strong key={`home-score-${state.score.home}`}>{state.score.home}</strong>
      </div>
      <div className="matchday-live-scorebar__center">
        <span className="matchday-live-pill">Matchday Live</span>
        <p>{scoreLabel}</p>
        <small data-replay-seed={liveMatch.generated.seed}>{formatClock(clock)} · {phaseLabel}</small>
      </div>
      <div className="matchday-live-scorebar__team matchday-live-scorebar__team--away">
        <strong key={`away-score-${state.score.away}`}>{state.score.away}</strong>
        <span>{teams.away}</span>
      </div>
    </header>
  );
}

function LivePitch({
  events,
  eventIndex,
  matchSeconds,
  state,
  teams,
}: {
  events: readonly LiveMatchEvent[];
  eventIndex: number;
  matchSeconds: number;
  state: LiveMatchState;
  teams: FixtureTeamNames;
}) {
  const overlayWindowStartSeconds = Math.max(0, matchSeconds - pitchOverlayWindowSeconds);
  const recentEvents = events
    .slice(0, Math.max(0, eventIndex + 1))
    .filter((event) => toMatchSeconds(event) >= overlayWindowStartSeconds);
  const heatmap = buildPitchHeatmap(recentEvents);
  const shotEvents = recentEvents.filter((event) => event.type.name === "Shot" && event.location);
  const trail = state.recentLocations.map((location) => `${toPitchX(location.x)},${toPitchY(location.y)}`);
  const current = state.recentLocations.at(-1);

  return (
    <svg
      aria-label={`${teams.home} v ${teams.away} live pressure map`}
      className="matchday-live-pitch"
      role="img"
      viewBox="0 0 120 80"
    >
      <rect className="matchday-live-pitch__grass" height="80" width="120" x="0" y="0" />
      <rect className="matchday-live-pitch__line" height="68" width="108" x="6" y="6" />
      <line className="matchday-live-pitch__line" x1="60" x2="60" y1="6" y2="74" />
      <circle className="matchday-live-pitch__line" cx="60" cy="40" r="10" />
      <rect className="matchday-live-pitch__line" height="36" width="18" x="6" y="22" />
      <rect className="matchday-live-pitch__line" height="36" width="18" x="96" y="22" />
      {heatmap.map((bin) => (
        <circle
          className="matchday-live-pitch__heat"
          cx={toPitchX(bin.x)}
          cy={toPitchY(bin.y)}
          data-team={bin.teamName}
          key={`${bin.teamName}-${bin.x}-${bin.y}`}
          r={Math.min(7, 2 + bin.value)}
          style={{ opacity: Math.min(0.42, 0.12 + bin.value * 0.035) }}
        />
      ))}
      {trail.length > 1 ? (
        <polyline className="matchday-live-pitch__trail" points={trail.join(" ")} />
      ) : null}
      {shotEvents.map((event) => {
        const [x, y] = event.location ?? [0, 0];
        const age = Math.max(0, matchSeconds - toMatchSeconds(event));
        return (
          <circle
            className="matchday-live-pitch__shot"
            cx={toPitchX(x)}
            cy={toPitchY(y)}
            key={event.id}
            r="3.4"
            style={{ opacity: Math.max(0.28, 1 - age / pitchOverlayWindowSeconds) }}
          />
        );
      })}
      {current ? (
        <g className="matchday-live-pitch__current">
          <circle
            className="matchday-live-pitch__current-ring"
            cx={toPitchX(current.x)}
            cy={toPitchY(current.y)}
            r="4.2"
          />
          <circle
            className="matchday-live-pitch__current-core"
            cx={toPitchX(current.x)}
            cy={toPitchY(current.y)}
            r="1.5"
          />
        </g>
      ) : null}
    </svg>
  );
}

function PitchLegend() {
  return (
    <ul
      aria-label="Pressure map legend"
      className="matchday-live-pitch-legend"
    >
      <li>
        <span className="matchday-live-pitch-legend__key matchday-live-pitch-legend__key--current" />
        Current action
      </li>
      <li>
        <span className="matchday-live-pitch-legend__key matchday-live-pitch-legend__key--shot" />
        Shots · last 10 min
      </li>
      <li>
        <span className="matchday-live-pitch-legend__key matchday-live-pitch-legend__key--heat" />
        Heat · last 10 min
      </li>
      <li>
        <span className="matchday-live-pitch-legend__key matchday-live-pitch-legend__key--trail" />
        Recent sequence
      </li>
    </ul>
  );
}

function TimelineRibbon({
  isFullTime,
  state,
}: {
  isFullTime: boolean;
  state: LiveMatchState;
}) {
  const events = [...state.timeline].reverse();

  return (
    <section
      aria-label="Match timeline"
      className="matchday-live-timeline"
    >
      {isFullTime ? (
        <div
          className="matchday-live-timeline__item"
          data-kind="full-time"
        >
          <span>{state.clock.minute}&apos;</span>
          <strong>Full time</strong>
          <p>Replay complete. The match state is frozen until refresh.</p>
        </div>
      ) : null}
      {events.length > 0 ? (
        events.map((event) => (
          <div
            className="matchday-live-timeline__item"
            data-kind={event.kind}
            key={event.eventId}
          >
            <span>{event.minute}&apos;</span>
            <strong>{event.teamName}</strong>
            <p>{event.label}</p>
          </div>
        ))
      ) : (
        <p>Replay building from the opening whistle.</p>
      )}
    </section>
  );
}

function StatTiles({
  state,
  teams,
}: {
  state: LiveMatchState;
  teams: FixtureTeamNames;
}) {
  const statRows = [
    {
      label: "xG",
      help:
        "Expected goals - the model's estimate of how many goals each team's chances should have produced.",
      value: `${teams.home} xG ${state.stats.home.xg.toFixed(2)} · ${teams.away} ${state.stats.away.xg.toFixed(2)}`,
    },
    {
      label: "Shots",
      value: `${teams.home} ${state.stats.home.shots} · ${teams.away} ${state.stats.away.shots}`,
    },
    {
      label: "Possession",
      value: `${teams.home} ${state.possession.home}% · ${teams.away} ${state.possession.away}%`,
    },
    {
      label: "Pass accuracy",
      value: `${teams.home} ${state.stats.home.passAccuracy}% · ${teams.away} ${state.stats.away.passAccuracy}%`,
    },
  ];

  return (
    <div className="matchday-live-stat-grid">
      {statRows.map((stat) => (
        <div className="matchday-live-stat" key={stat.label}>
          <span>
            {stat.label}
            {stat.help ? (
              <button
                aria-label="What is xG?"
                className="matchday-live-help"
                title={stat.help}
                type="button"
              >
                i
              </button>
            ) : null}
          </span>
          <strong key={stat.value}>{stat.value}</strong>
        </div>
      ))}
    </div>
  );
}

function FanPrediction({
  currentScoreLabel,
  entries,
  insight,
  teams,
}: {
  currentScoreLabel: string;
  entries: readonly FanPredictionLogEntry[];
  insight: RenderableFanInsight;
  teams: FixtureTeamNames;
}) {
  const probabilities = [
    { label: `${teams.home} win`, value: insight.probabilities.homeWin },
    { label: "Draw", value: insight.probabilities.draw },
    { label: `${teams.away} win`, value: insight.probabilities.awayWin },
  ];
  const historyEntries = entries.slice(1);

  return (
    <div className="matchday-live-prediction">
      <section
        aria-label="Latest fan prediction"
        className="matchday-live-prediction-current"
      >
        <div className="matchday-live-prediction__context">
          <span>Match outlook</span>
          <strong>Projected score {formatProjectedScore(insight.predictedScore)}</strong>
        </div>
        <div className="matchday-live-probabilities">
          {probabilities.map((probability) => (
            <div key={probability.label}>
              <span>{probability.label}</span>
              <meter max="100" min="0" value={probability.value}>
                {probability.value}%
              </meter>
              <strong>{probability.value}%</strong>
            </div>
          ))}
        </div>
        <p
          aria-label="Prediction rationale"
          className="matchday-live-token-stream"
        >
          {insight.rationaleTokens.map((token, index) => (
            <span key={`${token}-${index}`}>{token} </span>
          ))}
        </p>
      </section>
      <ul className="matchday-live-impact">
        {insight.tournamentImpact.slice(0, 2).map((impact) => (
          <li key={impact}>{impact}</li>
        ))}
      </ul>
      <section
        aria-label="Fan prediction log"
        className="matchday-live-prediction-log"
        role="log"
      >
        {historyEntries.map((entry, index) => (
          <article
            aria-label={`Fan prediction at ${entry.timestampLabel}`}
            className="matchday-live-prediction-log__entry"
            data-latest={index === 0 ? "true" : "false"}
            key={entry.id}
          >
              <div className="matchday-live-prediction-log__header">
                <span>{entry.timestampLabel}</span>
                <strong aria-label={`Score at ${entry.timestampLabel}`}>{entry.scoreLabel}</strong>
              </div>
            <p>
              {teams.home} {entry.insight.probabilities.homeWin}% · Draw{" "}
              {entry.insight.probabilities.draw}% · {teams.away}{" "}
              {entry.insight.probabilities.awayWin}%
            </p>
            <p className="matchday-live-token-stream">
              {entry.insight.rationaleTokens.map((token, tokenIndex) => (
                <span key={`${entry.id}-${token}-${tokenIndex}`}>{token} </span>
              ))}
            </p>
          </article>
        ))}
      </section>
    </div>
  );
}

function MerchantProposalQueue({
  agentRunState,
  merchantAgentSource,
  matchId,
  productNames,
  proposals,
}: {
  agentRunState: AgentRunState;
  matchId: string;
  merchantAgentSource: LiveAgentSource;
  productNames: readonly string[];
  proposals: readonly RenderableMerchantProposal[];
}) {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());
  const [draftState, setDraftState] = useState<ProposalDraftState>(initialDraftState);
  const [pendingProposalIds, setPendingProposalIds] = useState<Set<string>>(() => new Set());
  const latestDraftRequestRef = useRef(0);
  const pendingProposalIdsRef = useRef<Set<string>>(new Set());
  const visibleProposals = proposals.filter((proposal) => !dismissedIds.has(proposal.id));

  async function prepareDraft(proposal: MerchantLiveProposal) {
    if (pendingProposalIdsRef.current.has(proposal.id)) {
      return;
    }

    const requestToken = latestDraftRequestRef.current + 1;
    const endpoint = getProposalDraftEndpoint(matchId, proposal.id);
    latestDraftRequestRef.current = requestToken;
    pendingProposalIdsRef.current = new Set(pendingProposalIdsRef.current).add(proposal.id);
    setPendingProposalIds(new Set(pendingProposalIdsRef.current));
    setDraftState({
      message: `Preparing ${proposal.title} as a draft campaign.`,
      proposalId: proposal.id,
      tone: "idle",
    });

    try {
      const response = await fetch(endpoint, { method: "POST" });
      const body = (await response.json()) as {
        campaign?: { id?: string };
        message?: string;
        proposal?: { campaignId?: string; status?: string };
      };

      if (!response.ok) {
        throw new Error(body.message ?? "Draft endpoint rejected the proposal.");
      }

      const campaignId = body.proposal?.campaignId ?? body.campaign?.id ?? "new draft";
      if (latestDraftRequestRef.current !== requestToken) {
        return;
      }

      setDraftState({
        message: `Draft campaign ${campaignId} is ready for review.`,
        proposalId: proposal.id,
        tone: "success",
      });
    } catch (error) {
      if (latestDraftRequestRef.current !== requestToken) {
        return;
      }

      setDraftState({
        message: error instanceof Error ? error.message : "Draft request failed.",
        proposalId: proposal.id,
        tone: "error",
      });
    } finally {
      pendingProposalIdsRef.current = new Set(pendingProposalIdsRef.current);
      pendingProposalIdsRef.current.delete(proposal.id);
      setPendingProposalIds(new Set(pendingProposalIdsRef.current));
    }
  }

  return (
    <section
      aria-labelledby="merchant-proposal-heading"
      className="matchday-live-panel matchday-live-proposal-panel"
    >
      <div className="matchday-live-panel-heading">
        <div>
          <p className="matchday-section-kicker">Merchant control</p>
          <h2 id="merchant-proposal-heading">Merchant proposal queue</h2>
        </div>
        <div className="matchday-live-agent-pills">
          <span className="matchday-live-pill">{productNames.length} products</span>
          <AgentSourceBadge
            label="Merchant agent"
            runState={agentRunState}
            source={merchantAgentSource}
          />
        </div>
      </div>
      <div className="matchday-live-proposals">
        {visibleProposals.length > 0 ? (
          visibleProposals.map((proposal) => {
            const endpoint = getProposalDraftEndpoint(matchId, proposal.id);
            const isPending = pendingProposalIds.has(proposal.id);
            return (
              <article className="matchday-live-proposal" key={proposal.id}>
                <div>
                  <span>{proposal.trigger}</span>
                  <h3>{proposal.title}</h3>
                  <p>{proposal.rationale}</p>
                </div>
                <div className="matchday-live-proposal-preview">
                  <span>Preview</span>
                  <p>{proposal.previewText}</p>
                </div>
                <dl>
                  <div>
                    <dt>Product</dt>
                    <dd>{proposal.featuredProduct}</dd>
                  </div>
                  <div>
                    <dt>Offer</dt>
                    <dd>
                      {proposal.discountPercent}% · {formatMoney(proposal.minimumBasketValueMinor)} basket
                    </dd>
                  </div>
                  <div>
                    <dt>Audience</dt>
                    <dd>{proposal.audienceSegment}</dd>
                  </div>
                </dl>
                <div className="matchday-live-proposal__actions">
                  <button
                    aria-busy={isPending}
                    aria-label={`Prepare draft for ${proposal.title}`}
                    className="matchday-button-primary matchday-live-action"
                    data-draft-endpoint={endpoint}
                    data-proposal-id={proposal.id}
                    disabled={isPending}
                    onClick={() => void prepareDraft(proposal)}
                    type="button"
                  >
                    {isPending ? "Preparing draft" : "Prepare draft"}
                  </button>
                  <button
                    aria-label={`Dismiss ${proposal.title}`}
                    className="matchday-button-secondary matchday-live-action"
                    onClick={() =>
                      setDismissedIds((current) => new Set(current).add(proposal.id))
                    }
                    type="button"
                  >
                    Dismiss
                  </button>
                </div>
              </article>
            );
          })
        ) : (
          <p className="matchday-copy">No proposal is currently queued for this replay tick.</p>
        )}
      </div>
      <p
        aria-label="Proposal status"
        className="matchday-live-proposal-status"
        data-tone={draftState.tone}
        role="status"
      >
        {draftState.proposalId ? draftState.message : "Merchant proposals are draft-only."}
      </p>
    </section>
  );
}

function TransparencyTicker({ events }: { events: readonly LiveAgentTransparencyEvent[] }) {
  return (
    <footer
      aria-label="Transparency ticker"
      className="matchday-live-ticker"
      role="status"
    >
      <span>Transparency ticker</span>
      {events.map((event) => (
        <p
          data-agent-source={event.source}
          data-agent-status={event.status}
          key={event.id}
        >
          {event.timestampLabel} · {formatTransparencyMessage(event)}
        </p>
      ))}
    </footer>
  );
}

function formatTransparencyMessage(event: LiveAgentTransparencyEvent) {
  return event.source === "fan-agent" ? "Fan model refreshed" : "Merchant proposals refreshed";
}

type FixtureTeamNames = {
  away: string;
  home: string;
};

function getFixtureTeamNames(
  liveMatch: LiveMatchPackage,
  coverage: LiveCoverageSummary,
): FixtureTeamNames {
  return {
    away:
      liveMatch.fixture.awayTeamName ??
      coverage.match.awayTeamName ??
      coverage.match.awayTeamPlaceholder ??
      "Secondary side",
    home:
      liveMatch.fixture.homeTeamName ??
      coverage.match.homeTeamName ??
      coverage.match.homeTeamPlaceholder ??
      "Primary side",
  };
}

function buildTransparencyEvents({
  liveMatch,
  source,
  state,
}: {
  liveMatch: LiveMatchPackage;
  source: LiveAgentSource;
  state: LiveMatchState;
}): LiveAgentTransparencyEvent[] {
  const tick = state.currentEvent?.index ?? 0;
  const timestampLabel = formatClock(state.clock);
  const matchLabel = `${liveMatch.fixture.homeTeamName} v ${liveMatch.fixture.awayTeamName}`;

  return [
    {
      eventIndex: tick,
      id: `${liveMatch.fixture.id}-${tick}-fan-transparency`,
      message: `Fan model refreshed for ${matchLabel}.`,
      source: "fan-agent",
      status: source === "codex" ? "success" : "fallback",
      tick,
      timestampLabel,
    },
    {
      eventIndex: tick,
      id: `${liveMatch.fixture.id}-${tick}-merchant-transparency`,
      message: `Merchant proposals refreshed for ${matchLabel}.`,
      source: "merchant-agent",
      status: source === "codex" ? "success" : "fallback",
      tick,
      timestampLabel,
    },
  ];
}

function getAgentSampleKey(state: LiveMatchState, matchSeconds: number) {
  const event = state.currentEvent;

  if (event && isSignificantAgentEvent(event)) {
    return `event-${event.index}-${event.type.name}`;
  }

  return `heartbeat-${Math.floor(matchSeconds / agentHeartbeatMatchSeconds)}`;
}

function isSignificantAgentEvent(event: LiveMatchEvent) {
  return (
    event.type.name === "Shot" ||
    event.type.name === "Substitution" ||
    event.type.name === "Half End" ||
    (event.type.name === "Foul Committed" && Boolean(event.foul_committed?.card)) ||
    (event.type.name === "Pass" &&
      Boolean(event.pass?.type && ["Corner", "Free Kick", "Throw-in"].includes(event.pass.type.name)))
  );
}

function buildPitchHeatmap(events: readonly LiveMatchEvent[]) {
  const bins = new Map<string, { teamName: string; value: number; x: number; y: number }>();

  for (const event of events) {
    if (!event.location) {
      continue;
    }

    const [rawX, rawY] = event.location;
    const x = Math.floor(Math.round(rawX) / 10) * 10;
    const y = Math.floor(Math.round(rawY) / 10) * 10;
    const key = `${event.team.name}-${x}-${y}`;
    const bin = bins.get(key);

    if (bin) {
      bin.value += 1;
    } else {
      bins.set(key, { teamName: event.team.name, value: 1, x, y });
    }
  }

  return Array.from(bins.values());
}

function getProposalDraftEndpoint(matchId: string, proposalId: string) {
  return `/api/matchday-live/${matchId}/proposals/${proposalId}/draft`;
}

function getAgentTickEndpoint(matchId: string) {
  return `/api/matchday-live/${matchId}/agents/tick`;
}

function getClockFromMatchSeconds(matchSeconds: number): LiveMatchState["clock"] {
  const safeMatchSeconds = Math.max(0, Math.floor(matchSeconds));

  return {
    minute: Math.floor(safeMatchSeconds / 60),
    period: safeMatchSeconds >= 45 * 60 ? 2 : 1,
    second: safeMatchSeconds % 60,
  };
}

function formatClock(clock: LiveMatchState["clock"]) {
  return `${clock.minute}:${clock.second.toString().padStart(2, "0")}`;
}

function formatPhase(phase: LiveMatchState["phase"]) {
  return phase
    .split("-")
    .map((part) => `${part[0].toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

function formatMoney(valueMinor: number) {
  return new Intl.NumberFormat("en-GB", {
    currency: "GBP",
    style: "currency",
  }).format(valueMinor / 100);
}

function formatProjectedScore(score: string) {
  const scoreMatch = /(\d+)\s*-\s*(\d+)/.exec(score);

  return scoreMatch ? `${scoreMatch[1]}-${scoreMatch[2]}` : score;
}

function formatActualScore(score: LiveMatchState["score"]) {
  return `${score.home}-${score.away}`;
}

function toPitchX(x: number) {
  return Math.max(0, Math.min(120, x));
}

function toPitchY(y: number) {
  return Math.max(0, Math.min(80, y));
}

function toMatchSeconds(event: LiveMatchEvent) {
  return event.minute * 60 + event.second;
}
