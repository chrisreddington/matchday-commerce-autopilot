import { MatchResult } from "./campaigns";
import { getSimulatedMatchScore } from "./match-scores";
import { getMatchById, getTeamByCode } from "./tournament";

export type PromotionSuggestion = {
  label: string;
  match: string;
  targetTeamCode: string;
  targetMatchId: string;
  discountPercent: number;
  minimumBasketValueMinor: number;
  requiredResult: MatchResult;
  scoreSummary: string | null;
};

export function suggestPromotions({
  matchId,
  teamCode,
}: {
  matchId: string | null;
  teamCode: string | null;
}): PromotionSuggestion[] {
  if (!teamCode || !matchId) {
    return [];
  }

  const team = getTeamByCode(teamCode);
  const match = getMatchById(matchId);

  if (
    !team ||
    !match ||
    (match.homeTeamCode !== teamCode && match.awayTeamCode !== teamCode)
  ) {
    return [];
  }

  const matchLabel = `${match.homeTeamName} v ${match.awayTeamName}`;
  const teamWinResult: MatchResult =
    match.homeTeamCode === teamCode ? "home-win" : "away-win";
  const score = getSimulatedMatchScore(matchId);
  const scoreSummary = score
    ? `${capitalize(score.status)}: ${match.homeTeamName} ${score.homeScore}-${score.awayScore} ${match.awayTeamName} (${score.minute})`
    : null;

  return [
    {
      label: `${team.name} win kit boost`,
      match: matchLabel,
      targetTeamCode: team.code,
      targetMatchId: match.id,
      discountPercent: 20,
      minimumBasketValueMinor: 7500,
      requiredResult: teamWinResult,
      scoreSummary,
    },
    {
      label: `${team.name} final-whistle basket lift`,
      match: matchLabel,
      targetTeamCode: team.code,
      targetMatchId: match.id,
      discountPercent: 15,
      minimumBasketValueMinor: 9000,
      requiredResult: "draw",
      scoreSummary,
    },
  ];
}

function capitalize(value: string) {
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}
