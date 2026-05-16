import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { MatchdayLiveHud } from "@/app/components/live/matchday-live-hud";
import { getAppDatabase, getUserBySessionToken } from "@/lib/db";
import { sessionCookieName } from "@/lib/http-auth";
import { getMatchEventStream } from "@/lib/match-events";

export default async function AdminLivePage({ params }: { params: Promise<{ matchId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  if (user.role !== "merchandiser") redirect("/");

  const { matchId } = await params;
  const stream = getMatchEventStream(matchId);
  if (!stream) notFound();

  return <MatchdayLiveHud role="merchant" stream={stream} />;
}

async function getCurrentUser() {
  const cookieStore = await cookies();
  return getUserBySessionToken(getAppDatabase(), cookieStore.get(sessionCookieName)?.value ?? null);
}
