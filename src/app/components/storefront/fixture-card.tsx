"use client";

import Link from "next/link";
import { getMatchTitle } from "@/lib/fan-preferences";
import type { TournamentMatch } from "@/lib/tournament";

export type FixtureCardProps = {
  favoriteTeamCode?: string | null;
  isFollowed?: boolean;
  isSelected?: boolean;
  liveHref?: string | null;
  liveStatus?: "covered" | "uncovered";
  match: TournamentMatch;
  onSelect?: (matchId: string) => void;
  onToggleFollow?: (matchId: string) => void;
};

export function FixtureCard({
  favoriteTeamCode = null,
  isFollowed = false,
  isSelected = false,
  liveHref = null,
  liveStatus,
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
      className={`rounded-[1.35rem] border bg-white p-4 shadow-sm transition-[border-color,transform,box-shadow] duration-200 ${
        isSelected
          ? "border-[var(--matchday-accent,#062b22)] shadow-[0_18px_50px_rgba(18,19,15,0.12)]"
          : "border-[#12130f]/12"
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
          <span className="w-fit rounded-full bg-[var(--matchday-badge-bg,#e8f1ec)] px-3 py-1 text-xs font-bold text-[var(--matchday-badge-text,#124734)]">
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
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-[var(--matchday-accent,#062b22)]">
          {opponentLabel}
        </p>
      ) : null}

      {onSelect || onToggleFollow || liveStatus ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {liveStatus === "covered" && liveHref ? (
            <Link className="matchday-button-primary px-3 py-2 text-sm" href={liveHref}>
              Watch live
            </Link>
          ) : liveStatus === "uncovered" ? (
            <span className="rounded-full border border-[#12130f]/14 px-3 py-2 text-sm font-bold text-slate-500">
              No live coverage
            </span>
          ) : null}
          {onSelect ? (
            <button
              aria-pressed={isSelected}
              className="rounded-full bg-[var(--matchday-accent,#062b22)] px-3 py-2 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#f3c848] focus:ring-offset-2"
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
              className="rounded-full border border-[#12130f]/18 px-3 py-2 text-sm font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#f3c848] focus:ring-offset-2"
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
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/London",
  }).format(new Date(kickoffUtc));
}
