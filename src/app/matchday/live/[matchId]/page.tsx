import { notFound } from "next/navigation";
import { MatchdayLiveHud } from "@/app/components/live/matchday-live-hud";
import TopNavigation from "@/app/components/shell/top-navigation";
import { requireUser } from "@/lib/authz";
import { getLiveCoverageForMatch } from "@/lib/matchday-live/coverage";
import { loadLiveMatchPackage } from "@/lib/matchday-live/loader";

export default async function FanLivePage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const user = await requireUser();
  const { matchId } = await params;
  const coverage = getLiveCoverageForMatch(matchId);
  const liveMatch = await loadLiveMatchPackage(matchId);

  if (!coverage || !liveMatch) {
    notFound();
  }

  return (
    <>
      <TopNavigation user={user} variant="storefront" />
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatch}
        role="fan"
        user={user}
      />
    </>
  );
}
