"use client";

import Link from "next/link";
import { useState } from "react";
import type { UserRole } from "@/lib/users";
import type { TeamCode, TournamentTeam } from "@/lib/tournament";
import { StorefrontThemeProvider } from "./theme-provider";

type MatchSummary = {
  id: string;
  kickoffUtc: string;
  matchNumber: number;
  stage: string;
  title: string;
  venueLabel: string;
};

type FanUpdate = {
  id: string;
  summary: string;
  title: string;
};

type MatchdayUser = {
  email: string;
  id: string;
  name: string;
  role: UserRole;
  tenantId: string | null;
};

type FanPreferences = {
  favoriteTeamCode: string | null;
  followedMatchIds: string[];
};

export function MyMatchdayHub({
  favoriteFixtures,
  followedMatches,
  insights,
  preferences,
  teams,
  user,
}: {
  favoriteFixtures: readonly MatchSummary[];
  followedMatches: readonly MatchSummary[];
  insights: readonly FanUpdate[];
  preferences: FanPreferences;
  teams: readonly TournamentTeam[];
  user: MatchdayUser;
}) {
  const [favoriteTeamCode, setFavoriteTeamCode] = useState(
    preferences.favoriteTeamCode ?? "",
  );
  const [message, setMessage] = useState("");
  const [name, setName] = useState(user.name);
  const [profilePending, setProfilePending] = useState(false);
  const [passwordPending, setPasswordPending] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  async function saveProfile() {
    setProfilePending(true);
    setMessage("");

    const response = await fetch("/api/fan/account", {
      body: JSON.stringify({
        favoriteTeamCode: favoriteTeamCode || null,
        followedMatchIds: preferences.followedMatchIds,
        name,
      }),
      headers: { "Content-Type": "application/json" },
      method: "PATCH",
    });

    const body = (await response.json()) as { message?: string };
    setProfilePending(false);
    setMessage(response.ok ? "Matchday profile saved." : body.message ?? "Unable to save profile.");
  }

  async function savePassword() {
    setPasswordPending(true);
    setMessage("");

    const response = await fetch("/api/fan/account", {
      body: JSON.stringify({
        currentPassword,
        newPassword,
      }),
      headers: { "Content-Type": "application/json" },
      method: "PATCH",
    });

    const body = (await response.json()) as { message?: string };
    setPasswordPending(false);

    if (response.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password updated.");
      return;
    }

    setMessage(body.message ?? "Unable to update password.");
  }

  const favoriteTeam = favoriteTeamCode
    ? teams.find((team) => team.code === favoriteTeamCode)
    : null;

  return (
    <StorefrontThemeProvider
      className="matchday-themed-canvas"
      teamCode={(favoriteTeamCode || null) as TeamCode | null}
    >
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <section
        className={
          favoriteTeam
            ? "matchday-team-flare overflow-hidden p-0"
            : "matchday-panel overflow-hidden p-0"
        }
        data-team-code={favoriteTeam?.code ?? undefined}
      >
        <div className="relative z-10 grid gap-0 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="p-6 sm:p-8">
            <p className="matchday-eyebrow">My Matchday</p>
            <h1 className="mt-3 text-4xl font-black sm:text-6xl">
              Welcome back, {name || "fan"}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/72 sm:text-base">
              Manage your profile, team, followed matches, and the updates
              merchants publish for the fixtures you care about.
            </p>
            {favoriteTeam ? (
              <div className="matchday-team-ribbon mt-5 max-w-xs" />
            ) : null}
          </div>
          <div className="border-t border-white/12 bg-white/8 p-6 lg:border-l lg:border-t-0">
            <p
              className="text-xs font-black uppercase tracking-[0.16em]"
              style={{ color: "var(--matchday-highlight, #f3c848)" }}
            >
              Account
            </p>
            <p className="mt-3 text-xl font-black">{user.email}</p>
            <p className="mt-2 text-sm capitalize text-white/68">{user.role}</p>
            {user.role === "merchandiser" ? (
              <Link
                className="matchday-button-primary mt-8 inline-flex w-fit items-center px-5 py-3 text-sm"
                href="/admin"
              >
                Open merchant admin
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <section className="matchday-panel-light p-5 sm:p-6">
          <p className="matchday-section-kicker">Profile</p>
          <h2 className="mt-2 text-3xl font-black">Your fan settings</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-bold">
              Display name
              <input
                className="matchday-input"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-bold">
              Favorite team
              <select
                className="matchday-input"
                value={favoriteTeamCode}
                onChange={(event) => setFavoriteTeamCode(event.target.value)}
              >
                <option value="">Choose a team</option>
                {teams.map((team) => (
                  <option key={team.code} value={team.code}>
                    {team.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {favoriteTeam ? (
            <p className="mt-4 rounded-2xl bg-[var(--matchday-badge-bg)] p-4 text-sm font-semibold text-[var(--matchday-badge-text)]">
              {favoriteTeam.name} · Group {favoriteTeam.group}
            </p>
          ) : null}
          <button
            className="matchday-button-primary mt-5 px-4 py-3 text-sm"
            disabled={profilePending}
            type="button"
            onClick={() => void saveProfile()}
          >
            {profilePending ? "Saving..." : "Save matchday profile"}
          </button>
        </section>

        <section className="matchday-panel-light p-5 sm:p-6">
          <p className="matchday-section-kicker">Security</p>
          <h2 className="mt-2 text-3xl font-black">Password</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-bold">
              Current password
              <input
                className="matchday-input"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-bold">
              New password
              <input
                className="matchday-input"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </label>
          </div>
          <button
            className="matchday-button-secondary mt-5 px-4 py-3 text-sm"
            disabled={passwordPending}
            type="button"
            onClick={() => void savePassword()}
          >
            {passwordPending ? "Updating..." : "Update password"}
          </button>
        </section>
      </div>

      {message ? (
        <p
          className="mt-6 rounded-2xl border border-[#f3c848]/35 bg-[#f3c848]/14 p-4 text-sm font-black text-[#fff8ea]"
          role="status"
        >
          {message}
        </p>
      ) : null}

      <section className="matchday-panel-light mt-6 p-5 sm:p-6">
        <p className="matchday-section-kicker">Your fixtures</p>
        <h2 className="mt-2 text-3xl font-black">Followed matches</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {(followedMatches.length > 0 ? followedMatches : favoriteFixtures).map((match) => (
            <article className="matchday-tile-light p-4" key={match.id}>
              <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">
                Match {match.matchNumber} · {match.stage}
              </p>
              <h3 className="mt-2 text-lg font-black">{match.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{match.venueLabel}</p>
              <p className="mt-1 text-sm text-slate-600">
                {formatKickoff(match.kickoffUtc)}
              </p>
            </article>
          ))}
        </div>
        {!followedMatches.length && !favoriteFixtures.length ? (
          <p className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
            Choose a favorite team to start building your matchday list.
          </p>
        ) : null}
      </section>

      <section className="matchday-panel-light mt-6 p-5 sm:p-6">
        <p className="matchday-section-kicker">Fan updates</p>
        <h2 className="mt-2 text-3xl font-black">From merchants to fans</h2>
        {insights.length > 0 ? (
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {insights.map((insight) => (
              <article className="matchday-tile-light p-4" key={insight.id}>
                <h3 className="font-black">{insight.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {insight.summary}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
            No merchant updates are published for your matchday yet.
          </p>
        )}
      </section>
    </main>
    </StorefrontThemeProvider>
  );
}

function formatKickoff(kickoffUtc: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/London",
  }).format(new Date(kickoffUtc));
}
