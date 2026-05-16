"use client";

import { useMemo, useState } from "react";
import { getMatchTitle } from "@/lib/fan-preferences";
import { getTeamByCode, listMatches, listTeams } from "@/lib/tournament";

export function GroupExplorer({
  favoriteTeamCode = null,
}: {
  favoriteTeamCode?: string | null;
}) {
  const groups = useMemo(() => getGroups(), []);
  const teamOptions = useMemo(() => listTeamsByName(), []);
  const favoriteTeam = favoriteTeamCode ? getTeamByCode(favoriteTeamCode) : null;
  const [selectedGroup, setSelectedGroup] = useState(
    favoriteTeam?.group ?? groups[0]?.name ?? "",
  );
  const [selectedTeamCode, setSelectedTeamCode] = useState(
    favoriteTeam?.code ?? "",
  );
  const activeGroup = groups.find((group) => group.name === selectedGroup);

  function selectGroup(groupName: string) {
    setSelectedGroup(groupName);
    setSelectedTeamCode((currentTeamCode) => {
      const selectedTeam = getTeamByCode(currentTeamCode);
      return selectedTeam?.group === groupName ? currentTeamCode : "";
    });
  }

  function jumpToTeam(teamCode: string) {
    setSelectedTeamCode(teamCode);

    const selectedTeam = getTeamByCode(teamCode);
    if (selectedTeam) {
      setSelectedGroup(selectedTeam.group);
    }
  }

  return (
    <section className="matchday-panel-light p-5 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="matchday-section-kicker">
            Tournament companion
          </p>
          <h2 className="mt-2 text-3xl font-black text-slate-950">Groups</h2>
        </div>
        <p className="matchday-copy-dark text-sm">
          {favoriteTeam
            ? `Showing ${formatPossessiveTeamName(favoriteTeam.name)} group first.`
            : "Browse real local group data."}
        </p>
      </div>

      <div className="mt-5 grid gap-3 sm:max-w-sm">
        <label className="flex flex-col gap-1 text-sm font-bold text-slate-950">
          Jump to team
          <select
            className="matchday-input"
            value={selectedTeamCode}
            onChange={(event) => jumpToTeam(event.target.value)}
          >
            <option value="">Choose a team</option>
            {teamOptions.map((team) => (
              <option key={team.code} value={team.code}>
                {team.name}
              </option>
            ))}
          </select>
        </label>
        <p aria-live="polite" className="matchday-copy-dark text-sm">
          {favoriteTeam
            ? `${favoriteTeam.name} is your favorite team in Group ${favoriteTeam.group}.`
            : "Choose any team to jump straight to their group."}
        </p>
      </div>

      <div
        aria-label="Choose group"
        className="mt-5 flex gap-2 overflow-x-auto pb-1"
        role="group"
      >
        {groups.map((group) => (
          <button
            aria-pressed={group.name === selectedGroup}
            className={`min-w-10 rounded-full px-3 py-2 text-sm font-black focus:outline-none focus:ring-2 focus:ring-[#e9be48] focus:ring-offset-2 ${
              group.name === selectedGroup
                ? "bg-[var(--matchday-accent,#062b22)] text-white"
                : "border border-[#12130f]/15 bg-white text-slate-950"
            }`}
            key={group.name}
            type="button"
            onClick={() => selectGroup(group.name)}
          >
            {group.name}
            {favoriteTeam?.group === group.name ? (
              <span className="ml-1 text-[0.65rem] opacity-80">Your team</span>
            ) : null}
          </button>
        ))}
      </div>

      {activeGroup ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
          <div>
            <h3 className="matchday-section-kicker">
              Group {activeGroup.name} teams
            </h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {activeGroup.teams.map((team) => (
                <article
                  className={`matchday-tile-light p-3 ${
                    favoriteTeam?.code === team.code
                      ? "border-[var(--matchday-accent,#062b22)]"
                      : ""
                  }`}
                  key={team.code}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-black text-slate-950">
                      {team.name}
                    </p>
                    {favoriteTeam?.code === team.code ? (
                      <span className="rounded-full bg-[var(--matchday-badge-bg,#e8f1ec)] px-2 py-1 text-[0.65rem] font-black uppercase text-[var(--matchday-badge-text,#124734)]">
                        Favorite team
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                    {team.code} · {team.confederation}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div>
            <h3 className="matchday-section-kicker">
              Group fixtures
            </h3>
            <ol className="mt-3 space-y-2">
              {activeGroup.matches.map((match) => (
                <li
                  className="matchday-tile-light p-3 text-sm"
                  key={match.id}
                >
                  <span className="font-bold text-slate-950">
                    Match {match.matchNumber}
                  </span>
                  <span className="block text-slate-700">
                    {getMatchTitle(match)}
                  </span>
                  <span className="mt-1 block text-xs font-semibold text-slate-500">
                    {formatKickoff(match.kickoffUtc)} · {match.venue.city}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function getGroups() {
  const matches = listMatches();

  return [...new Set(listTeams().map((team) => team.group))]
    .toSorted()
    .map((groupName) => ({
      name: groupName,
      teams: listTeams()
        .filter((team) => team.group === groupName)
        .toSorted((first, second) => first.name.localeCompare(second.name)),
      matches: matches
        .filter((match) => match.group === groupName)
        .toSorted(
          (first, second) =>
            Date.parse(first.kickoffUtc) - Date.parse(second.kickoffUtc),
        ),
    }));
}

function listTeamsByName() {
  return [...listTeams()].toSorted((first, second) =>
    first.name.localeCompare(second.name),
  );
}

function formatPossessiveTeamName(teamName: string) {
  return teamName.endsWith("s") ? `${teamName}'` : `${teamName}'s`;
}

function formatKickoff(kickoffUtc: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/London",
  }).format(new Date(kickoffUtc));
}
