"use client";

import { useMemo, useState } from "react";
import { normalizeFollowedMatchIds } from "@/lib/fan-preferences";
import { getTeamByCode, listMatches, listTeams } from "@/lib/tournament";
import type { TournamentMatch } from "@/lib/tournament";
import { FixtureCard } from "./fixture-card";

export type FixtureLiveCoverage = {
  href?: string | null;
  status: "covered" | "uncovered";
};

export type FixtureExplorerProps = {
  favoriteTeamCode?: string | null;
  followedMatchIds?: readonly string[];
  liveCoverageByMatchId?: Record<string, FixtureLiveCoverage>;
  selectedMatchId?: string | null;
  onSelectMatch?: (matchId: string) => void;
  onToggleFollow?: (matchId: string) => void;
};

export function FixtureExplorer({
  favoriteTeamCode = null,
  followedMatchIds = [],
  liveCoverageByMatchId,
  selectedMatchId = null,
  onSelectMatch,
  onToggleFollow,
}: FixtureExplorerProps) {
  const groupOptions = useMemo(() => getGroupOptions(), []);
  const teamOptions = useMemo(() => listTeamsByName(), []);
  const favoriteTeam = favoriteTeamCode ? getTeamByCode(favoriteTeamCode) : null;
  const [groupFilter, setGroupFilter] = useState("all");
  const [teamFilter, setTeamFilter] = useState(favoriteTeamCode ?? "all");
  const filteredTeam = teamFilter !== "all" ? getTeamByCode(teamFilter) : null;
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
  const previewMatches = getPreviewMatches(visibleMatches, liveCoverageByMatchId);

  return (
    <section className="matchday-panel-light p-5 sm:p-6">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="matchday-section-kicker">
            Plan the tournament
          </p>
          <h2 className="mt-2 text-3xl font-black text-slate-950">Fixtures</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-bold text-slate-950">
            Group
            <select
              className="matchday-input"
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
          <div className="flex flex-col gap-2">
            <label className="flex flex-col gap-1 text-sm font-bold text-slate-950">
              Team
              <select
                className="matchday-input"
                value={teamFilter}
                onChange={(event) => setTeamFilter(event.target.value)}
              >
                <option value="all">All teams</option>
                {teamOptions.map((team) => (
                  <option key={team.code} value={team.code}>
                    {team.name}
                  </option>
                ))}
              </select>
            </label>
            {teamFilter !== "all" ? (
              <button
                className="w-fit rounded-full border border-[#12130f]/18 bg-white px-4 py-2 text-sm font-black text-slate-950 focus:outline-none focus:ring-2 focus:ring-[#e9be48] focus:ring-offset-2"
                type="button"
                onClick={() => setTeamFilter("all")}
              >
                Reset team filter
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <p
        aria-live="polite"
        className="mt-4 rounded-2xl border border-[#12130f]/12 bg-[#f5f0e5] p-3 text-sm font-semibold text-slate-700"
      >
        {filteredTeam
          ? favoriteTeam?.code === filteredTeam.code
            ? `${filteredTeam.name} fixtures are pinned from your favorite team.`
            : `Showing fixtures for ${filteredTeam.name}.`
          : favoriteTeam
            ? `All tournament fixtures are showing; ${favoriteTeam.name} is still your favorite team.`
            : "All tournament fixtures are showing."}
      </p>

      {visibleMatches.length > 0 ? (
        <>
        <div className="mt-5 grid gap-3 lg:grid-cols-2">
          {previewMatches.map((match) => {
            const liveCoverage = liveCoverageByMatchId
              ? liveCoverageByMatchId[match.id] ?? {
                  status: "uncovered" as const,
                }
              : null;

            return (
              <FixtureCard
                favoriteTeamCode={favoriteTeamCode}
                isFollowed={followedIds.has(match.id)}
                isSelected={selectedMatchId === match.id}
                key={match.id}
                liveHref={liveCoverage?.href}
                liveStatus={liveCoverage?.status}
                match={match}
                onSelect={onSelectMatch}
                onToggleFollow={onToggleFollow}
              />
            );
          })}
        </div>
        {visibleMatches.length > previewMatches.length ? (
          <p className="mt-4 rounded-2xl border border-[#12130f]/12 bg-[#f5f0e5] p-3 text-sm font-semibold text-slate-600">
            Showing {previewMatches.length} of {visibleMatches.length} local
            fixtures. Filter by group or team to narrow the slate.
          </p>
        ) : null}
        </>
      ) : (
        <div className="mt-5 rounded-[1.35rem] border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
          <p className="font-semibold text-slate-950">
            No fixtures match that combination.
          </p>
          <p className="mt-2 leading-6">
            {filteredTeam && groupFilter !== "all"
              ? `${filteredTeam.name} are in Group ${filteredTeam.group}, so Group ${groupFilter} will not show their matches.`
              : "Try a broader group or team filter to get back to the tournament slate."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {filteredTeam && groupFilter !== filteredTeam.group ? (
              <button
                className="matchday-button-primary px-4 py-2 text-sm"
                type="button"
                onClick={() => setGroupFilter(filteredTeam.group)}
              >
                Show {filteredTeam.name}&apos;s Group {filteredTeam.group} fixtures
              </button>
            ) : null}
            {teamFilter !== "all" && groupFilter !== "all" ? (
              <button
                className="rounded-full border border-[#12130f]/18 bg-white px-4 py-2 text-sm font-black text-slate-950"
                type="button"
                onClick={() => setTeamFilter("all")}
              >
                Show all teams in Group {groupFilter}
              </button>
            ) : null}
            <button
              className="rounded-full border border-[#12130f]/18 px-4 py-2 text-sm font-black text-slate-950"
              type="button"
              onClick={() => {
                setGroupFilter("all");
                setTeamFilter(favoriteTeamCode ?? "all");
              }}
            >
              Reset filters
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function getPreviewMatches(
  matches: readonly TournamentMatch[],
  liveCoverageByMatchId?: Record<string, FixtureLiveCoverage>,
) {
  return matches
    .toSorted((first, second) => {
      const firstHasCoverage = liveCoverageByMatchId?.[first.id]?.status === "covered";
      const secondHasCoverage = liveCoverageByMatchId?.[second.id]?.status === "covered";

      if (firstHasCoverage !== secondHasCoverage) {
        return firstHasCoverage ? -1 : 1;
      }

      return Date.parse(first.kickoffUtc) - Date.parse(second.kickoffUtc);
    })
    .slice(0, 12);
}

function getGroupOptions() {
  return [...new Set(listTeams().map((team) => team.group))].toSorted();
}

function listTeamsByName() {
  return [...listTeams()].toSorted((first, second) =>
    first.name.localeCompare(second.name),
  );
}
