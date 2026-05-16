"use client";

import { getMatchTitle } from "@/lib/fan-preferences";
import type { TournamentMatch } from "@/lib/tournament";

export type FixtureCardProps = {
  favoriteTeamCode?: string | null;
  isFollowed?: boolean;
  isSelected?: boolean;
  match: TournamentMatch;
  onSelect?: (matchId: string) => void;
  onToggleFollow?: (matchId: string) => void;
};

export function FixtureCard({
  favoriteTeamCode = null,
  isFollowed = false,
  isSelected = false,
  match,
  onSelect,
  onToggleFollow,
}: FixtureCardProps) {
  const title = getMatchTitle(match);
  const opponentLabel = favoriteTeamCode
    ? getOpponentLabel(match, favoriteTeamCode)
    : null;

  return (
    <article
      className={`rounded-md border bg-white p-4 shadow-sm ${
        isSelected ? "border-[#124734]" : "border-slate-200"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
            Match {match.matchNumber} · {match.stage}
          </p>
          <h3 className="mt-2 text-base font-black text-slate-950">{title}</h3>
        </div>
        {match.group ? (
          <span className="w-fit rounded-full bg-[#124734]/10 px-3 py-1 text-xs font-bold text-[#124734]">
            Group {match.group}
          </span>
        ) : null}
      </div>

      <dl className="mt-4 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
        <div>
          <dt className="font-bold text-slate-950">Kickoff</dt>
          <dd>{formatKickoff(match.kickoffUtc)}</dd>
        </div>
        <div>
          <dt className="font-bold text-slate-950">Venue</dt>
          <dd>
            {match.venue.name} · {match.venue.city}
          </dd>
        </div>
      </dl>

      {opponentLabel ? (
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-[#d71920]">
          {opponentLabel}
        </p>
      ) : null}

      {onSelect || onToggleFollow ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {onSelect ? (
            <button
              aria-pressed={isSelected}
              className="rounded-md bg-[#124734] px-3 py-2 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2"
              type="button"
              onClick={() => onSelect(match.id)}
            >
              {isSelected ? "Selected match" : "Select match"}
            </button>
          ) : null}
          {onToggleFollow ? (
            <button
              aria-label={`${isFollowed ? "Unfollow" : "Follow"} ${title}`}
              aria-pressed={isFollowed}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2"
              type="button"
              onClick={() => onToggleFollow(match.id)}
            >
              {isFollowed ? "Following" : "Follow"}
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function getOpponentLabel(match: TournamentMatch, favoriteTeamCode: string) {
  if (match.homeTeamCode === favoriteTeamCode) {
    return `Opponent: ${match.awayTeamName ?? match.awayTeamPlaceholder ?? "TBD"}`;
  }

  if (match.awayTeamCode === favoriteTeamCode) {
    return `Opponent: ${match.homeTeamName ?? match.homeTeamPlaceholder ?? "TBD"}`;
  }

  return null;
}

function formatKickoff(kickoffUtc: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(kickoffUtc));
}
