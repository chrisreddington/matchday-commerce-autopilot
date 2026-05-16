import {
  matches,
  teams,
  tournamentMetadata as metadata,
} from "./tournament-data";

export type TeamCode = string;

export type TournamentTeam = {
  code: TeamCode;
  name: string;
  group: string;
  confederation: string;
};

export type TournamentVenue = {
  name: string;
  city: string;
  country: string;
  countryCode: string;
  timeZone: string;
  localKickoff: string;
};

export type TournamentMatch = {
  id: string;
  matchNumber: number;
  stage: string;
  group: string | null;
  homeTeamCode: TeamCode | null;
  homeTeamName: string | null;
  homeTeamPlaceholder: string | null;
  awayTeamCode: TeamCode | null;
  awayTeamName: string | null;
  awayTeamPlaceholder: string | null;
  kickoffUtc: string;
  venue: TournamentVenue;
};

export type TournamentMetadata = {
  competition: string;
  sourceUrl: string;
  additionalSourceUrls: readonly string[];
  importedDate: string;
  fixtureCount: number;
};

export const tournamentMetadata: TournamentMetadata = metadata;

export function listTeams(): readonly TournamentTeam[] {
  return teams;
}

export function getTeamByCode(code: string): TournamentTeam | null {
  return teams.find((team) => team.code === code) ?? null;
}

export function listMatches(): readonly TournamentMatch[] {
  return matches;
}

export function getMatchById(id: string): TournamentMatch | null {
  return matches.find((match) => match.id === id) ?? null;
}

export function listMatchesForTeam(code: string): readonly TournamentMatch[] {
  return matches
    .filter(
      (match) => match.homeTeamCode === code || match.awayTeamCode === code,
    )
    .toSorted(
      (first, second) =>
        Date.parse(first.kickoffUtc) - Date.parse(second.kickoffUtc),
    );
}

export function getNextMatchForTeam(
  code: string,
  referenceDate: Date = new Date(),
): TournamentMatch | null {
  const referenceTime = referenceDate.getTime();

  return (
    listMatchesForTeam(code).find(
      (match) => Date.parse(match.kickoffUtc) > referenceTime,
    ) ?? null
  );
}
