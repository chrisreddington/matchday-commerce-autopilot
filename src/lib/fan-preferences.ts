import {
  getMatchById,
  getTeamByCode,
  listMatchesForTeam,
} from "./tournament";
import type { TeamCode, TournamentMatch } from "./tournament";

export type FavoriteTeamRole = "home" | "away" | null;

export type MatchContext = {
  id: string;
  match: TournamentMatch;
  matchNumber: number;
  title: string;
  group: string | null;
  stage: string;
  kickoffUtc: string;
  venueLabel: string;
  favoriteTeamCode: TeamCode | null;
  favoriteTeamRole: FavoriteTeamRole;
  opponentCode: TeamCode | null;
  opponentName: string | null;
};

export function normalizeFollowedMatchIds(
  matchIds: readonly string[] | null | undefined,
): string[] {
  const uniqueIds = new Set<string>();

  for (const matchId of matchIds ?? []) {
    if (!matchId || uniqueIds.has(matchId) || !getMatchById(matchId)) {
      continue;
    }

    uniqueIds.add(matchId);
  }

  return [...uniqueIds];
}

export function getFavoriteTeamFixtures(teamCode: TeamCode): MatchContext[] {
  if (!getTeamByCode(teamCode)) {
    return [];
  }

  return listMatchesForTeam(teamCode).map((match) =>
    buildMatchContext(match, teamCode),
  );
}

export function getFollowedMatchContexts(
  matchIds: readonly string[] | null | undefined,
  favoriteTeamCode: TeamCode | null = null,
): MatchContext[] {
  return normalizeFollowedMatchIds(matchIds)
    .map((matchId) => getMatchById(matchId))
    .filter((match): match is TournamentMatch => Boolean(match))
    .map((match) => buildMatchContext(match, favoriteTeamCode))
    .toSorted(
      (first, second) =>
        Date.parse(first.kickoffUtc) - Date.parse(second.kickoffUtc),
    );
}

export function getSelectedMatchContext(
  matchId: string | null | undefined,
  favoriteTeamCode: TeamCode | null = null,
): MatchContext | null {
  if (!matchId) {
    return null;
  }

  const match = getMatchById(matchId);

  return match ? buildMatchContext(match, favoriteTeamCode) : null;
}

export function getMatchTitle(match: TournamentMatch): string {
  return `${getHomeLabel(match)} v ${getAwayLabel(match)}`;
}

function buildMatchContext(
  match: TournamentMatch,
  favoriteTeamCode: TeamCode | null,
): MatchContext {
  const favoriteTeamRole = getFavoriteTeamRole(match, favoriteTeamCode);
  const opponent = getOpponent(match, favoriteTeamRole);

  return {
    id: match.id,
    match,
    matchNumber: match.matchNumber,
    title: getMatchTitle(match),
    group: match.group,
    stage: match.stage,
    kickoffUtc: match.kickoffUtc,
    venueLabel: `${match.venue.name} · ${match.venue.city}`,
    favoriteTeamCode,
    favoriteTeamRole,
    opponentCode: opponent.code,
    opponentName: opponent.name,
  };
}

function getFavoriteTeamRole(
  match: TournamentMatch,
  favoriteTeamCode: TeamCode | null,
): FavoriteTeamRole {
  if (!favoriteTeamCode) {
    return null;
  }

  if (match.homeTeamCode === favoriteTeamCode) {
    return "home";
  }

  if (match.awayTeamCode === favoriteTeamCode) {
    return "away";
  }

  return null;
}

function getOpponent(match: TournamentMatch, favoriteTeamRole: FavoriteTeamRole) {
  if (favoriteTeamRole === "home") {
    return {
      code: match.awayTeamCode,
      name: match.awayTeamName ?? match.awayTeamPlaceholder ?? "TBD",
    };
  }

  if (favoriteTeamRole === "away") {
    return {
      code: match.homeTeamCode,
      name: match.homeTeamName ?? match.homeTeamPlaceholder ?? "TBD",
    };
  }

  return {
    code: null,
    name: null,
  };
}

function getHomeLabel(match: TournamentMatch): string {
  return match.homeTeamName ?? match.homeTeamPlaceholder ?? "TBD";
}

function getAwayLabel(match: TournamentMatch): string {
  return match.awayTeamName ?? match.awayTeamPlaceholder ?? "TBD";
}
