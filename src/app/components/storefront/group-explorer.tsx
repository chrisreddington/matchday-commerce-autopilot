"use client";

import { useMemo, useState } from "react";
import { getMatchTitle } from "@/lib/fan-preferences";
import { listMatches, listTeams } from "@/lib/tournament";

export function GroupExplorer() {
  const groups = useMemo(() => getGroups(), []);
  const [selectedGroup, setSelectedGroup] = useState(groups[0]?.name ?? "");
  const activeGroup = groups.find((group) => group.name === selectedGroup);

  return (
    <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d71920]">
            Tournament companion
          </p>
          <h2 className="mt-2 text-xl font-black text-slate-950">Groups</h2>
        </div>
        <p className="text-sm text-slate-600">Browse real local group data.</p>
      </div>

      <div
        aria-label="Choose group"
        className="mt-5 flex gap-2 overflow-x-auto pb-1"
        role="group"
      >
        {groups.map((group) => (
          <button
            aria-pressed={group.name === selectedGroup}
            className={`min-w-10 rounded-md px-3 py-2 text-sm font-black focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2 ${
              group.name === selectedGroup
                ? "bg-[#124734] text-white"
                : "border border-slate-300 bg-white text-slate-950"
            }`}
            key={group.name}
            type="button"
            onClick={() => setSelectedGroup(group.name)}
          >
            {group.name}
          </button>
        ))}
      </div>

      {activeGroup ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-slate-500">
              Group {activeGroup.name} teams
            </h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {activeGroup.teams.map((team) => (
                <article
                  className="rounded-md border border-slate-200 bg-slate-50 p-3"
                  key={team.code}
                >
                  <p className="text-sm font-black text-slate-950">
                    {team.name}
                  </p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                    {team.code} · {team.confederation}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-slate-500">
              Group fixtures
            </h3>
            <ol className="mt-3 space-y-2">
              {activeGroup.matches.map((match) => (
                <li
                  className="rounded-md border border-slate-200 bg-white p-3 text-sm"
                  key={match.id}
                >
                  <span className="font-bold text-slate-950">
                    Match {match.matchNumber}
                  </span>
                  <span className="block text-slate-700">
                    {getMatchTitle(match)}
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
