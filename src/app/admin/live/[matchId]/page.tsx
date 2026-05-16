import { notFound } from "next/navigation";
import { MatchdayLiveHud } from "@/app/components/live/matchday-live-hud";
import TopNavigation from "@/app/components/shell/top-navigation";
import { requireAdmin } from "@/lib/authz";
import { getAppDatabase, listProductsForTenant } from "@/lib/db";
import { getLiveCoverageForMatch } from "@/lib/matchday-live/coverage";
import { loadLiveMatchPackage } from "@/lib/matchday-live/loader";

export default async function MerchantLivePage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const user = await requireAdmin();
  const { matchId } = await params;
  const coverage = getLiveCoverageForMatch(matchId);
  const liveMatch = await loadLiveMatchPackage(matchId);

  if (!coverage || !liveMatch || !user.tenantId) {
    notFound();
  }

  const products = listProductsForTenant(getAppDatabase(), user.tenantId);

  return (
    <>
      <TopNavigation user={user} variant="admin" />
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatch}
        products={products}
        role="merchant"
        user={user}
      />
    </>
  );
}
