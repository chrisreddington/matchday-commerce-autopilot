"use client";

import { useMemo, useState } from "react";
import { normalizeFollowedMatchIds } from "@/lib/fan-preferences";
import { listMatches, listTeams } from "@/lib/tournament";
import { FixtureCard } from "./fixture-card";

export type FixtureExplorerProps = {
  favoriteTeamCode?: string | null;
  followedMatchIds?: readonly string[];
  selectedMatchId?: string | null;
  onSelectMatch?: (matchId: string) => void;
  onToggleFollow?: (matchId: string) => void;
};

export function FixtureExplorer({
  favoriteTeamCode = null,
  followedMatchIds = [],
  selectedMatchId = null,
  onSelectMatch,
  onToggleFollow,
}: FixtureExplorerProps) {
  const groupOptions = useMemo(() => getGroupOptions(), []);
  const [groupFilter, setGroupFilter] = useState("all");
  const [teamFilter, setTeamFilter] = useState(favoriteTeamCode ?? "all");
  const followedIds = useMemo(
    () => new Set(normalizeFollowedMatchIds(followedMatchIds)),
    [followedMatchIds],
  );
  const visibleMatches = useMemo(
    () =>
      listMatches()
        .filter((match) => groupFilter === "all" || match.group === groupFilter)
        .filter(
          (match) =>
            teamFilter === "all" ||
            match.homeTeamCode === teamFilter ||
            match.awayTeamCode === teamFilter,
        )
        .toSorted(
          (first, second) =>
            Date.parse(first.kickoffUtc) - Date.parse(second.kickoffUtc),
        ),
    [groupFilter, teamFilter],
  );

  return (
    <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d71920]">
            Plan the tournament
          </p>
          <h2 className="mt-2 text-xl font-black text-slate-950">Fixtures</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-bold text-slate-950">
            Group
            <select
              className="rounded-md border border-slate-300 bg-white px-3 py-2"
              value={groupFilter}
              onChange={(event) => setGroupFilter(event.target.value)}
            >
              <option value="all">All groups</option>
              {groupOptions.map((group) => (
                <option key={group} value={group}>
                  Group {group}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold text-slate-950">
            Team
            <select
              className="rounded-md border border-slate-300 bg-white px-3 py-2"
              value={teamFilter}
              onChange={(event) => setTeamFilter(event.target.value)}
            >
              <option value="all">All teams</option>
              {listTeams().map((team) => (
                <option key={team.code} value={team.code}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {visibleMatches.length > 0 ? (
        <div className="mt-5 grid gap-3 lg:grid-cols-2">
          {visibleMatches.map((match) => (
            <FixtureCard
              favoriteTeamCode={favoriteTeamCode}
              isFollowed={followedIds.has(match.id)}
              isSelected={selectedMatchId === match.id}
              key={match.id}
              match={match}
              onSelect={onSelectMatch}
              onToggleFollow={onToggleFollow}
            />
          ))}
        </div>
      ) : (
        <p className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
          No local fixtures match those filters.
        </p>
      )}
    </section>
  );
}

function getGroupOptions() {
  return [...new Set(listTeams().map((team) => team.group))].toSorted();
}
