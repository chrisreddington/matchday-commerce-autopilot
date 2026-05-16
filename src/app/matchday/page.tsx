import Link from "next/link";
import PublicPageShell from "../components/shell/public-page-shell";
import { MyMatchdayHub } from "../components/storefront/my-matchday-hub";
import { auth } from "@/auth";
import {
  getAppDatabase,
  listPublishedInsights,
} from "@/lib/db";
import {
  getFavoriteTeamFixtures,
  getFollowedMatchContexts,
} from "@/lib/fan-preferences";
import {
  findUserById,
  getFanPreferences,
} from "@/lib/users";
import { getTeamByCode, listTeams } from "@/lib/tournament";
import type { TeamCode } from "@/lib/tournament";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function MyMatchdayPage() {
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <PublicPageShell user={null}>
        <main className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl place-items-center px-4 py-10 sm:px-6">
          <section className="matchday-panel max-w-2xl p-7 text-center">
            <p className="matchday-eyebrow">My Matchday</p>
            <h1 className="mt-3 text-4xl font-black sm:text-6xl">
              Your tournament profile starts here
            </h1>
            <p className="mt-4 text-sm leading-6 text-white/72 sm:text-base">
              Log in to save your favorite team, followed matches, account
              settings, and matchday recommendations.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link className="matchday-button-primary px-5 py-3 text-sm" href="/login">
                Log in
              </Link>
              <Link className="matchday-link-button matchday-button-secondary px-5 py-3 text-sm" href="/register">
                Register
              </Link>
            </div>
          </section>
        </main>
      </PublicPageShell>
    );
  }

  const db = getAppDatabase();
  const storedUser = findUserById(db, session.user.id);
  const preferences = getFanPreferences(db, session.user.id);
  const favoriteTeamCode = preferences.favoriteTeamCode;
  const favoriteFixtures =
    favoriteTeamCode && getTeamByCode(favoriteTeamCode)
      ? getFavoriteTeamFixtures(favoriteTeamCode as TeamCode)
      : [];
  const followedMatches = getFollowedMatchContexts(
    preferences.followedMatchIds,
    favoriteTeamCode as TeamCode | null,
  );
  const insights = listPublishedInsights(db, {
    teamCode: favoriteTeamCode,
  });
  const user = {
    email: storedUser?.email ?? session.user.email,
    id: session.user.id,
    name: storedUser?.name ?? session.user.name,
    role: storedUser?.role ?? session.user.role,
    tenantId: storedUser?.tenantId ?? session.user.tenantId,
  };

  return (
    <PublicPageShell user={user}>
      <MyMatchdayHub
        favoriteFixtures={favoriteFixtures.map(toMatchSummary)}
        followedMatches={followedMatches.map(toMatchSummary)}
        insights={insights.map((insight) => ({
          id: insight.id,
          summary: insight.summary,
          title: insight.title,
        }))}
        preferences={preferences}
        teams={[...listTeams()].toSorted((first, second) =>
          first.name.localeCompare(second.name),
        )}
        user={user}
      />
    </PublicPageShell>
  );
}

function toMatchSummary(match: {
  id: string;
  kickoffUtc: string;
  matchNumber: number;
  stage: string;
  title: string;
  venueLabel: string;
}) {
  return {
    id: match.id,
    kickoffUtc: match.kickoffUtc,
    matchNumber: match.matchNumber,
    stage: match.stage,
    title: match.title,
    venueLabel: match.venueLabel,
  };
}
