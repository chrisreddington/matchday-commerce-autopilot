import { getMatchById } from "@/lib/tournament";
import type { TeamCode, TournamentMatch } from "@/lib/tournament";

export type LiveCoverageRole = "fan" | "merchant";

export type LiveCoverageSummary = {
  headline: boolean;
  label: string;
  match: TournamentMatch;
  matchId: string;
  primaryTeamCode: TeamCode;
  replayStartedAt: string;
};

const liveCoverageConfig = [
  {
    headline: true,
    matchId: "400021507",
    primaryTeamCode: "ENG",
    replayStartedAt: "2026-06-17T20:00:00Z",
  },
  {
    headline: false,
    matchId: "400021458",
    primaryTeamCode: "USA",
    replayStartedAt: "2026-06-13T01:00:00Z",
  },
  {
    headline: false,
    matchId: "400021456",
    primaryTeamCode: "BRA",
    replayStartedAt: "2026-06-13T22:00:00Z",
  },
  {
    headline: false,
    matchId: "400021464",
    primaryTeamCode: "GER",
    replayStartedAt: "2026-06-14T17:00:00Z",
  },
] as const;

export function getLiveCoverageSummaries(): LiveCoverageSummary[] {
  return liveCoverageConfig.map((coverage) => {
    const match = getMatchById(coverage.matchId);

    if (!match) {
      throw new Error(`Live coverage references unknown fixture ${coverage.matchId}`);
    }

    return {
      ...coverage,
      label: getCoverageLabel(match),
      match,
    };
  });
}

export function getLiveCoverageForMatch(matchId: string) {
  return getLiveCoverageSummaries().find((coverage) => coverage.matchId === matchId) ?? null;
}

export function hasLiveCoverage(matchId: string) {
  return Boolean(getLiveCoverageForMatch(matchId));
}

export function getLiveRouteForMatch(matchId: string, role: LiveCoverageRole) {
  if (!hasLiveCoverage(matchId)) {
    return null;
  }

  return role === "merchant" ? `/admin/live/${matchId}` : `/matchday/live/${matchId}`;
}

function getCoverageLabel(match: TournamentMatch) {
  return `${match.homeTeamName ?? match.homeTeamPlaceholder ?? "Unknown"} v ${
    match.awayTeamName ?? match.awayTeamPlaceholder ?? "Unknown"
  }`;
}
