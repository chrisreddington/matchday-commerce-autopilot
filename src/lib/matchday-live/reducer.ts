import type { LiveMatchEvent, LiveMatchPackage } from "./schema";

export type LiveMatchState = {
  clock: { minute: number; period: number; second: number };
  currentEvent: LiveMatchEvent | null;
  heatmap: Array<{ teamName: string; x: number; y: number; value: number }>;
  momentum: { label: string; teamName: string | null; value: number };
  phase: "first-half" | "half-time" | "second-half" | "full-time";
  possession: { away: number; home: number };
  recentLocations: Array<{ teamName: string; x: number; y: number }>;
  score: { away: number; home: number };
  stats: {
    away: LiveTeamStats;
    home: LiveTeamStats;
  };
  timeline: LiveTimelineItem[];
};

export type LiveTeamStats = {
  cards: number;
  passAccuracy: number;
  passesAttempted: number;
  passesCompleted: number;
  shots: number;
  shotsOnTarget: number;
  tackles: number;
  xg: number;
};

export type LiveTimelineItem = {
  eventId: string;
  kind: "card" | "goal" | "half-time" | "set-piece" | "shot" | "substitution";
  label: string;
  minute: number;
  teamName: string;
};

type TeamSide = "away" | "home";
type TeamSideResolver = {
  awayTeamName: string | null;
  homeTeamName: string | null;
};

const recentLocationLimit = 16;
const shotOnTargetOutcomes = new Set(["Goal", "Saved"]);
const setPiecePassTypes = new Set(["Corner", "Free Kick", "Goal Kick", "Throw-in"]);

export function reduceLiveMatchToIndex(
  liveMatch: LiveMatchPackage,
  eventIndex: number,
): LiveMatchState {
  const events = liveMatch.events.slice(0, Math.max(0, eventIndex + 1));
  const state = createInitialState(liveMatch);
  const sideResolver = createTeamSideResolver(liveMatch, events);

  for (const event of events) {
    applyEvent(state, event, liveMatch, sideResolver);
  }

  normalizePossession(state);
  computeMomentum(state, liveMatch);

  return state;
}

function createInitialState(liveMatch: LiveMatchPackage): LiveMatchState {
  return {
    clock: { minute: 0, period: 1, second: 0 },
    currentEvent: null,
    heatmap: [],
    momentum: { label: "Even", teamName: null, value: 0 },
    phase: "first-half",
    possession: { away: 0, home: 0 },
    recentLocations: [],
    score: { away: 0, home: 0 },
    stats: {
      away: createEmptyStats(),
      home: createEmptyStats(),
    },
    timeline: [],
  };
}

function createEmptyStats(): LiveTeamStats {
  return {
    cards: 0,
    passAccuracy: 0,
    passesAttempted: 0,
    passesCompleted: 0,
    shots: 0,
    shotsOnTarget: 0,
    tackles: 0,
    xg: 0,
  };
}

function applyEvent(
  state: LiveMatchState,
  event: LiveMatchEvent,
  liveMatch: LiveMatchPackage,
  sideResolver: TeamSideResolver,
): void {
  const side = getTeamSide(event, sideResolver);

  state.currentEvent = event;
  state.clock = { minute: event.minute, period: event.period, second: event.second };
  state.phase = getPhase(event);
  state.possession[side] += 1;

  if (event.location) {
    addLocation(state, event);
  }

  if (event.type.name === "Pass" && event.pass) {
    applyPass(state.stats[side], event);
  }

  if (event.type.name === "Shot" && event.shot) {
    applyShot(state, side, event);
  }

  if (event.type.name === "Foul Committed" && event.foul_committed?.card) {
    state.stats[side].cards += 1;
    state.timeline.push({
      eventId: event.id,
      kind: "card",
      label: `${event.foul_committed.card.name} for ${event.player?.name ?? event.team.name}`,
      minute: event.minute,
      teamName: event.team.name,
    });
  }

  if (event.type.name === "Duel" && isWonTackle(event)) {
    state.stats[side].tackles += 1;
  }

  if (event.type.name === "Substitution" && event.substitution) {
    state.timeline.push({
      eventId: event.id,
      kind: "substitution",
      label: `${event.substitution.replacement.name} on`,
      minute: event.minute,
      teamName: event.team.name,
    });
  }

  if (event.type.name === "Pass" && event.pass?.type && setPiecePassTypes.has(event.pass.type.name)) {
    state.timeline.push({
      eventId: event.id,
      kind: "set-piece",
      label: event.pass.type.name,
      minute: event.minute,
      teamName: event.team.name,
    });
  }

  if (event.type.name === "Half End") {
    state.timeline.push({
      eventId: event.id,
      kind: "half-time",
      label: "Half-time",
      minute: event.minute,
      teamName: event.team.name,
    });
  }
}

function createTeamSideResolver(
  liveMatch: LiveMatchPackage,
  events: LiveMatchEvent[],
): TeamSideResolver {
  const distinctTeamNames = Array.from(new Set(events.map((event) => event.team.name)));

  return {
    awayTeamName: liveMatch.fixture.awayTeamName ?? distinctTeamNames[1] ?? null,
    homeTeamName: liveMatch.fixture.homeTeamName ?? distinctTeamNames[0] ?? null,
  };
}

function getTeamSide(event: LiveMatchEvent, sideResolver: TeamSideResolver): TeamSide {
  if (event.team.name === sideResolver.homeTeamName) {
    return "home";
  }

  return "away";
}

function getPhase(event: LiveMatchEvent): LiveMatchState["phase"] {
  if (event.type.name === "Half End") {
    return event.period === 2 ? "full-time" : "half-time";
  }

  return event.period === 2 ? "second-half" : "first-half";
}

function addLocation(state: LiveMatchState, event: LiveMatchEvent): void {
  if (!event.location) {
    return;
  }

  const [rawX, rawY] = event.location;
  const x = Math.round(rawX);
  const y = Math.round(rawY);
  const heatmapX = Math.floor(x / 10) * 10;
  const heatmapY = Math.floor(y / 10) * 10;
  const existingBin = state.heatmap.find(
    (bin) => bin.teamName === event.team.name && bin.x === heatmapX && bin.y === heatmapY,
  );

  if (existingBin) {
    existingBin.value += 1;
  } else {
    state.heatmap.push({ teamName: event.team.name, value: 1, x: heatmapX, y: heatmapY });
  }

  state.recentLocations.push({ teamName: event.team.name, x, y });

  if (state.recentLocations.length > recentLocationLimit) {
    state.recentLocations = state.recentLocations.slice(-recentLocationLimit);
  }
}

function applyPass(stats: LiveTeamStats, event: LiveMatchEvent): void {
  stats.passesAttempted += 1;

  if (event.pass?.outcome === null) {
    stats.passesCompleted += 1;
  }

  stats.passAccuracy = getPercentage(stats.passesCompleted, stats.passesAttempted);
}

function applyShot(state: LiveMatchState, side: TeamSide, event: LiveMatchEvent): void {
  if (!event.shot) {
    return;
  }

  const stats = state.stats[side];
  const outcomeName = event.shot.outcome.name;

  stats.shots += 1;
  stats.xg += event.shot.statsbomb_xg;

  if (shotOnTargetOutcomes.has(outcomeName)) {
    stats.shotsOnTarget += 1;
  }

  if (outcomeName === "Goal") {
    state.score[side] += 1;
    state.timeline.push({
      eventId: event.id,
      kind: "goal",
      label: `Goal by ${event.player?.name ?? event.team.name}`,
      minute: event.minute,
      teamName: event.team.name,
    });
  } else {
    state.timeline.push({
      eventId: event.id,
      kind: "shot",
      label: `${outcomeName} shot by ${event.player?.name ?? event.team.name}`,
      minute: event.minute,
      teamName: event.team.name,
    });
  }
}

function isWonTackle(event: LiveMatchEvent): boolean {
  return event.duel?.type.name === "Tackle" && event.duel.outcome?.name === "Won";
}

function normalizePossession(state: LiveMatchState): void {
  const total = state.possession.home + state.possession.away;

  if (total === 0) {
    state.possession = { away: 50, home: 50 };
    return;
  }

  const home = Math.round((state.possession.home / total) * 100);
  state.possession = { away: 100 - home, home };
}

function computeMomentum(state: LiveMatchState, liveMatch: LiveMatchPackage): void {
  const homeSignal = getMomentumSignal(state, "home");
  const awaySignal = getMomentumSignal(state, "away");
  const value = clamp(Math.round((homeSignal - awaySignal) * 10), -100, 100);

  if (value > 8) {
    const teamName = liveMatch.fixture.homeTeamName;
    state.momentum = {
      label: `${teamName ?? "Primary team"} pressure`,
      teamName,
      value,
    };
    return;
  }

  if (value < -8) {
    const teamName = liveMatch.fixture.awayTeamName;
    state.momentum = {
      label: `${teamName ?? "Secondary team"} pressure`,
      teamName,
      value,
    };
    return;
  }

  state.momentum = { label: "Even", teamName: null, value };
}

function getMomentumSignal(state: LiveMatchState, side: TeamSide): number {
  const stats = state.stats[side];

  return stats.shots * 1.5 + stats.shotsOnTarget * 1.25 + stats.xg * 3 + state.score[side] * 2;
}

function getPercentage(numerator: number, denominator: number): number {
  if (denominator === 0) {
    return 0;
  }

  return Math.round((numerator / denominator) * 100);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
