import { CampaignRecordInput } from "./db";
import { HistoricalContext, MatchEvent, MatchEventStream } from "./match-events";

export type TeamLiveStats = {
  tackles: number;
  shots: number;
  shotsOnTarget: number;
  possessionEvents: number;
  xg: number;
  cards: number;
  passes: number;
  completedPasses: number;
};

export type LiveScore = Record<string, number>;

export type LiveState = {
  clockSeconds: number;
  period: number;
  score: LiveScore;
  stats: Record<string, TeamLiveStats>;
  recentEvents: MatchEvent[];
  lastEvent: MatchEvent | null;
};

export type FanInsight = {
  stats: Array<{ label: string; home: string; away: string; comparison: string }>;
  probability: { homeWin: number; draw: number; awayWin: number };
  predictedFinalScore: string;
  rationale: string;
  tournamentImpact: string;
};

export type MerchantProposal = {
  id: string;
  triggerEventId: string;
  title: string;
  segment: string;
  discountPercent: number;
  durationMinutes: number;
  minimumBasketValueMinor: number;
  featuredProduct: string;
  rationale: string;
  status: "review" | "approved" | "dismissed";
  campaignDraft: CampaignRecordInput;
};

export type AgentFrame = {
  fanInsight: FanInsight;
  fanTokens: string[];
  merchantProposals: MerchantProposal[];
  transparency: string[];
};

export function createInitialLiveState(stream: MatchEventStream): LiveState {
  return {
    clockSeconds: 0,
    period: 1,
    score: { [stream.fixture.homeTeam]: 0, [stream.fixture.awayTeam]: 0 },
    stats: {
      [stream.fixture.homeTeam]: emptyStats(),
      [stream.fixture.awayTeam]: emptyStats(),
    },
    recentEvents: [],
    lastEvent: null,
  };
}

export function reduceMatchEvents(stream: MatchEventStream, throughIndex: number): LiveState {
  return stream.events.slice(0, throughIndex).reduce(applyMatchEvent, createInitialLiveState(stream));
}

export function applyMatchEvent(state: LiveState, event: MatchEvent): LiveState {
  const team = event.team.name;
  const teamStats = state.stats[team] ?? emptyStats();
  const nextStats = { ...teamStats, possessionEvents: teamStats.possessionEvents + 1 };
  const nextScore = { ...state.score };

  if (event.type.name === "Pass") {
    nextStats.passes += 1;
    if (!event.pass?.outcome) nextStats.completedPasses += 1;
  }

  if (event.type.name === "Duel" && event.duel?.type.name === "Tackle") {
    nextStats.tackles += 1;
  }

  if (event.type.name === "Shot") {
    nextStats.shots += 1;
    nextStats.xg += event.xg ?? event.shot?.statsbomb_xg ?? 0;
    if (event.shot?.outcome.name === "Goal" || event.shot?.outcome.name === "Saved") {
      nextStats.shotsOnTarget += 1;
    }
    if (event.shot?.outcome.name === "Goal") {
      nextScore[team] = (nextScore[team] ?? 0) + 1;
    }
  }

  if (event.bad_behaviour?.card) {
    nextStats.cards += 1;
  }

  const clockSeconds = event.minute * 60 + event.second;

  return {
    clockSeconds,
    period: event.period,
    score: nextScore,
    stats: { ...state.stats, [team]: nextStats },
    recentEvents: [...state.recentEvents, event].slice(-14),
    lastEvent: event,
  };
}

export function replayIndexForNow(stream: MatchEventStream, nowMs: number) {
  const startMs = Date.parse(stream.fixture.kickoffAt) + (stream.fixture.seed % 1800) * 1000;
  const elapsedMatchSeconds = Math.max(0, Math.floor((nowMs - startMs) / 1000) * 30);
  if (elapsedMatchSeconds <= 0) return 0;
  const normalised = elapsedMatchSeconds % (95 * 60);
  const nextIndex = stream.events.findIndex((event) => event.minute * 60 + event.second > normalised);
  return nextIndex === -1 ? stream.events.length : nextIndex;
}

export function possessionSplit(state: LiveState, homeTeam: string, awayTeam: string) {
  const home = state.stats[homeTeam]?.possessionEvents ?? 0;
  const away = state.stats[awayTeam]?.possessionEvents ?? 0;
  const total = Math.max(1, home + away);
  return { home: Math.round((home / total) * 100), away: Math.round((away / total) * 100) };
}

export function passAccuracy(stats: TeamLiveStats) {
  return stats.passes === 0 ? 0 : Math.round((stats.completedPasses / stats.passes) * 100);
}

export function runFanAgent(stream: MatchEventStream, state: LiveState): FanInsight {
  const { homeTeam, awayTeam, group } = stream.fixture;
  const home = state.stats[homeTeam];
  const away = state.stats[awayTeam];
  const possession = possessionSplit(state, homeTeam, awayTeam);
  const goalDiff = (state.score[homeTeam] ?? 0) - (state.score[awayTeam] ?? 0);
  const xgDiff = home.xg - away.xg;
  const timeFactor = Math.min(0.38, state.clockSeconds / (95 * 60) * 0.38);
  const homeWin = clamp(42 + goalDiff * 22 + xgDiff * 10 + timeFactor * 10, 8, 86);
  const awayWin = clamp(34 - goalDiff * 22 - xgDiff * 10 + timeFactor * 4, 6, 82);
  const draw = Math.max(4, 100 - homeWin - awayWin);
  const adjusted = normalise(homeWin, draw, awayWin);

  return {
    stats: buildStatComparisons(stream.historicalContext, homeTeam, awayTeam, home, away, possession),
    probability: { homeWin: adjusted[0], draw: adjusted[1], awayWin: adjusted[2] },
    predictedFinalScore: `${homeTeam} ${Math.max(state.score[homeTeam] ?? 0, Math.round(home.xg))}-${Math.max(state.score[awayTeam] ?? 0, Math.round(away.xg))} ${awayTeam}`,
    rationale: `${homeTeam} are ${possession.home >= possession.away ? "controlling" : "chasing"} territory at ${possession.home}% possession, with xG ${home.xg.toFixed(2)}-${away.xg.toFixed(2)} and a ${state.score[homeTeam]}-${state.score[awayTeam]} scoreline.`,
    tournamentImpact: `${group}: live result currently moves ${goalDiff >= 0 ? homeTeam : awayTeam} into the strongest opener position while head-to-head tiebreak pressure rises.`,
  };
}

export function runMerchantAgent(stream: MatchEventStream, state: LiveState): MerchantProposal[] {
  const event = state.lastEvent;
  if (!event) return [];
  const { homeTeam, awayTeam } = stream.fixture;
  const team = event.team.name;
  const requiredResult = team === homeTeam ? "home-win" : team === awayTeam ? "away-win" : "draw";
  if (event.shot?.outcome.name === "Goal") {
    return [proposal(stream, event, `Goal spike: ${team} kit flash`, "favourite-team segment", 15, "Home kit", requiredResult)];
  }
  if (event.type.name === "Shot") {
    return [proposal(stream, event, `${team} pressure: scarf + cap bundle`, "recent match viewers", 10, "Scarf bundle", requiredResult)];
  }
  if (event.bad_behaviour?.card) {
    return [proposal(stream, event, "Derby tension: free scarf threshold", "high-intent basket segment", 8, "Match scarf", requiredResult)];
  }
  return [];
}

export function orchestrateAgents(stream: MatchEventStream, state: LiveState): AgentFrame {
  const fanInsight = runFanAgent(stream, state);
  const merchantProposals = runMerchantAgent(stream, state);
  return {
    fanInsight,
    fanTokens: fanInsight.rationale.split(" "),
    merchantProposals,
    transparency: [
      `fan_agent.reduce(event=${state.lastEvent?.id ?? "kickoff"})`,
      `fan_agent.predict(score=${Object.values(state.score).join("-")})`,
      `merchant_agent.scan(trigger=${state.lastEvent?.type.name ?? "none"}, proposals=${merchantProposals.length})`,
    ],
  };
}

function buildStatComparisons(context: HistoricalContext, homeTeam: string, awayTeam: string, home: TeamLiveStats, away: TeamLiveStats, possession: { home: number; away: number }) {
  const homeAvg = context.teamTournamentAverages[homeTeam];
  const awayAvg = context.teamTournamentAverages[awayTeam];
  return [
    { label: "Tackles", home: String(home.tackles), away: String(away.tackles), comparison: `avg ${homeAvg.tackles}/${awayAvg.tackles}; H2H ${context.lastHeadToHead.score}` },
    { label: "Shots", home: String(home.shots), away: String(away.shots), comparison: `avg ${homeAvg.shots}/${awayAvg.shots}` },
    { label: "On target", home: String(home.shotsOnTarget), away: String(away.shotsOnTarget), comparison: `avg ${homeAvg.shotsOnTarget}/${awayAvg.shotsOnTarget}` },
    { label: "Possession", home: `${possession.home}%`, away: `${possession.away}%`, comparison: `avg ${homeAvg.possession}/${awayAvg.possession}` },
    { label: "xG", home: home.xg.toFixed(2), away: away.xg.toFixed(2), comparison: `avg ${homeAvg.xg}/${awayAvg.xg}` },
    { label: "Cards", home: String(home.cards), away: String(away.cards), comparison: `avg ${homeAvg.cards}/${awayAvg.cards}` },
    { label: "Pass acc.", home: `${passAccuracy(home)}%`, away: `${passAccuracy(away)}%`, comparison: `avg ${homeAvg.passAccuracy}/${awayAvg.passAccuracy}` },
  ];
}

function proposal(stream: MatchEventStream, event: MatchEvent, title: string, segment: string, discountPercent: number, featuredProduct: string, requiredResult: "home-win" | "away-win" | "draw"): MerchantProposal {
  return {
    id: `proposal-${event.id}`,
    triggerEventId: event.id,
    title,
    segment,
    discountPercent,
    durationMinutes: 10,
    minimumBasketValueMinor: 5000,
    featuredProduct,
    rationale: `${event.type.name} at ${event.minute}:${String(event.second).padStart(2, "0")} creates a deterministic commerce moment.`,
    status: "review",
    campaignDraft: {
      name: title,
      match: `${stream.fixture.homeTeam} v ${stream.fixture.awayTeam}`,
      featuredProduct,
      discountPercent,
      minimumBasketValueMinor: 5000,
      requiredResult,
      finalWhistleAt: stream.fixture.kickoffAt,
    },
  };
}

function emptyStats(): TeamLiveStats {
  return { tackles: 0, shots: 0, shotsOnTarget: 0, possessionEvents: 0, xg: 0, cards: 0, passes: 0, completedPasses: 0 };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalise(home: number, draw: number, away: number): [number, number, number] {
  const total = home + draw + away;
  return [Math.round((home / total) * 100), Math.round((draw / total) * 100), Math.round((away / total) * 100)];
}
