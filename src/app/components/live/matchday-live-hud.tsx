"use client";

import { useMemo, useRef, useState } from "react";
import { StorefrontThemeProvider } from "@/app/components/storefront/theme-provider";
import type { SessionUser } from "@/lib/authz";
import type {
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

const initialDraftState: ProposalDraftState = {
  message: "No merchant action taken.",
  proposalId: null,
  tone: "idle",
};

export function MatchdayLiveHud(props: MatchdayLiveHudProps) {
  const { coverage, liveMatch, role } = props;
  const tick = useReplayClock({
    events: liveMatch.events,
    replayStartedAt: coverage.replayStartedAt,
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
  const teams = getFixtureTeamNames(liveMatch, coverage);
  const themeTeamCode = liveMatch.fixture.homeTeamCode as TeamCode | null;
  const productNames = role === "merchant" ? props.products.map((product) => product.name) : [];

  return (
    <StorefrontThemeProvider
      className="matchday-live-shell matchday-themed-canvas"
      teamCode={themeTeamCode}
    >
      <main className="mx-auto min-h-[calc(100vh-5rem)] max-w-[94rem] px-4 py-6 sm:px-6 lg:py-8">
        <ScoreBar liveMatch={liveMatch} state={state} teams={teams} />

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
              <span className="matchday-live-clock">{formatClock(state.clock)}</span>
            </div>
            <LivePitch
              events={liveMatch.events}
              eventIndex={tick.eventIndex}
              state={state}
              teams={teams}
            />
            <PitchLegend />
            <TimelineRibbon state={state} />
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
              <span className="matchday-live-pill">{state.momentum.label}</span>
            </div>
            <StatTiles state={state} teams={teams} />
            <FanPrediction
              insight={fanInsight}
              teams={teams}
            />
          </section>

          {role === "merchant" ? (
            <MerchantProposalQueue
              matchId={liveMatch.fixture.id}
              productNames={productNames}
              proposals={proposals}
            />
          ) : null}
        </div>

        {role === "merchant" ? <TransparencyTicker events={transparency} /> : null}
      </main>
    </StorefrontThemeProvider>
  );
}

function ScoreBar({
  liveMatch,
  state,
  teams,
}: {
  liveMatch: LiveMatchPackage;
  state: LiveMatchState;
  teams: FixtureTeamNames;
}) {
  const scoreLabel = `${teams.home} ${state.score.home}-${state.score.away} ${teams.away}`;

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
        <small>
          {formatClock(state.clock)} · {formatPhase(state.phase)} · replay seed{" "}
          {liveMatch.generated.seed}
        </small>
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
  state,
  teams,
}: {
  events: readonly LiveMatchEvent[];
  eventIndex: number;
  state: LiveMatchState;
  teams: FixtureTeamNames;
}) {
  const shotEvents = events
    .slice(0, Math.max(0, eventIndex + 1))
    .filter((event) => event.type.name === "Shot" && event.location);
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
      {state.heatmap.slice(-18).map((bin) => (
        <circle
          className="matchday-live-pitch__heat"
          cx={toPitchX(bin.x)}
          cy={toPitchY(bin.y)}
          data-team={bin.teamName}
          key={`${bin.teamName}-${bin.x}-${bin.y}`}
          r={Math.min(7, 2 + bin.value)}
        />
      ))}
      {trail.length > 1 ? (
        <polyline className="matchday-live-pitch__trail" points={trail.join(" ")} />
      ) : null}
      {shotEvents.slice(-5).map((event) => {
        const [x, y] = event.location ?? [0, 0];
        return (
          <circle
            className="matchday-live-pitch__shot"
            cx={toPitchX(x)}
            cy={toPitchY(y)}
            key={event.id}
            r="3.4"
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
        Recent shots
      </li>
      <li>
        <span className="matchday-live-pitch-legend__key matchday-live-pitch-legend__key--heat" />
        Pressure heat
      </li>
      <li>
        <span className="matchday-live-pitch-legend__key matchday-live-pitch-legend__key--trail" />
        Recent sequence
      </li>
    </ul>
  );
}

function TimelineRibbon({ state }: { state: LiveMatchState }) {
  const events = state.timeline.slice(-6);

  return (
    <section
      aria-label="Match timeline"
      className="matchday-live-timeline"
    >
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
          <span>{stat.label}</span>
          <strong key={stat.value}>{stat.value}</strong>
        </div>
      ))}
    </div>
  );
}

function FanPrediction({
  insight,
  teams,
}: {
  insight: ReturnType<typeof produceFanInsight>;
  teams: FixtureTeamNames;
}) {
  const probabilities = [
    { label: `${teams.home} win`, value: insight.probabilities.homeWin },
    { label: "Draw", value: insight.probabilities.draw },
    { label: `${teams.away} win`, value: insight.probabilities.awayWin },
  ];

  return (
    <div className="matchday-live-prediction">
      <div className="matchday-live-prediction__score">
        <span>Projected FT</span>
        <strong key={insight.predictedScore}>{insight.predictedScore}</strong>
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
      <ul className="matchday-live-impact">
        {insight.tournamentImpact.slice(0, 2).map((impact) => (
          <li key={impact}>{impact}</li>
        ))}
      </ul>
    </div>
  );
}

function MerchantProposalQueue({
  matchId,
  productNames,
  proposals,
}: {
  matchId: string;
  productNames: readonly string[];
  proposals: readonly MerchantLiveProposal[];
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
        <span className="matchday-live-pill">{productNames.length} products</span>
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
        <p key={event.id}>
          {event.timestampLabel} · {event.message}
        </p>
      ))}
    </footer>
  );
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
      message: `${source} fan insight from ${matchLabel}`,
      source: "fan-agent",
      status: source === "codex" ? "success" : "fallback",
      tick,
      timestampLabel,
    },
    {
      eventIndex: tick,
      id: `${liveMatch.fixture.id}-${tick}-merchant-transparency`,
      message: `${source} merchant proposals from ${matchLabel}`,
      source: "merchant-agent",
      status: source === "codex" ? "success" : "fallback",
      tick,
      timestampLabel,
    },
  ];
}

function getProposalDraftEndpoint(matchId: string, proposalId: string) {
  return `/api/matchday-live/${matchId}/proposals/${proposalId}/draft`;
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

function toPitchX(x: number) {
  return Math.max(0, Math.min(120, x));
}

function toPitchY(y: number) {
  return Math.max(0, Math.min(80, y));
}
