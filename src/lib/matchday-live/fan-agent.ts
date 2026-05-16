import type { LiveMatchState } from "./reducer";
import type { LiveMatchPackage } from "./schema";

// Deterministic fallback only. Real Codex fan turns enter through
// orchestrateFanLiveAgent/runFanLiveTurn so the HUD can always render offline.
export type FanInsight = {
  predictedScore: string;
  probabilities: { awayWin: number; draw: number; homeWin: number };
  rationaleTokens: string[];
  tournamentImpact: string[];
};

export function produceFanInsight({
  liveMatch,
  state,
}: {
  liveMatch: LiveMatchPackage;
  state: LiveMatchState;
}): FanInsight {
  const teamNames = getFixtureTeamNames(liveMatch);
  const homeSignal = getResultSignal(state, "home");
  const awaySignal = getResultSignal(state, "away");
  const drawSignal = Math.max(8, 34 - Math.abs(homeSignal - awaySignal) * 6);
  const probabilities = normalizeProbabilities({
    awayWin: 34 + awaySignal * 9,
    draw: drawSignal,
    homeWin: 34 + homeSignal * 9,
  });
  const predictedHome = Math.max(
    state.score.home,
    Math.round(state.score.home + state.stats.home.xg / 2),
  );
  const predictedAway = Math.max(
    state.score.away,
    Math.round(state.score.away + state.stats.away.xg / 2),
  );
  const leadingTeam =
    homeSignal >= awaySignal
      ? { name: teamNames.home, stats: state.stats.home }
      : { name: teamNames.away, stats: state.stats.away };
  const rationale = buildRationale(leadingTeam);

  return {
    predictedScore: `${predictedHome}-${predictedAway}`,
    probabilities,
    rationaleTokens: rationale.split(" "),
    tournamentImpact: liveMatch.context.tournamentImpact,
  };
}

function buildRationale({
  name,
  stats,
}: {
  name: string;
  stats: LiveMatchState["stats"]["home"];
}) {
  if (stats.shots === 0 && stats.shotsOnTarget === 0 && stats.xg === 0) {
    return "The match is settling into its early shape, with both sides still looking for the first clear opening.";
  }

  if (stats.shots === 0) {
    return `${name} are shading the exchanges territorially, but the first meaningful chance is still to arrive.`;
  }

  return `${name} are shading the exchanges with ${stats.shots} ${
    stats.shots === 1 ? "shot" : "shots"
  }, ${stats.shotsOnTarget} on target and ${stats.xg.toFixed(2)} xG.`;
}

function getFixtureTeamNames(liveMatch: LiveMatchPackage): { away: string; home: string } {
  return {
    away: liveMatch.fixture.awayTeamName ?? "Secondary team",
    home: liveMatch.fixture.homeTeamName ?? "Primary team",
  };
}

function getResultSignal(state: LiveMatchState, side: "away" | "home"): number {
  const stats = state.stats[side];

  return (
    state.score[side] * 2.5 +
    stats.xg * 1.4 +
    stats.shotsOnTarget * 0.6 +
    stats.shots * 0.2 +
    state.possession[side] / 100
  );
}

function normalizeProbabilities(raw: {
  awayWin: number;
  draw: number;
  homeWin: number;
}): FanInsight["probabilities"] {
  const total = raw.awayWin + raw.draw + raw.homeWin;
  const homeWin = clamp(Math.round((raw.homeWin / total) * 100), 5, 85);
  const awayWin = clamp(Math.round((raw.awayWin / total) * 100), 5, 85);
  const draw = 100 - homeWin - awayWin;

  if (draw >= 5) {
    return { awayWin, draw, homeWin };
  }

  const drawFloor = 5;
  const excess = drawFloor - draw;

  if (homeWin >= awayWin) {
    return { awayWin, draw: drawFloor, homeWin: homeWin - excess };
  }

  return { awayWin: awayWin - excess, draw: drawFloor, homeWin };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
