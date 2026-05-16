import type { SessionUser } from "@/lib/authz";
import type { LiveCoverageSummary } from "@/lib/matchday-live/coverage";
import type { LiveMatchPackage } from "@/lib/matchday-live/schema";
import type { TenantProduct } from "@/lib/products";

type MatchdayLiveHudBaseProps = {
  coverage: LiveCoverageSummary;
  liveMatch: LiveMatchPackage;
  user: SessionUser;
};

type FanMatchdayLiveHudProps = MatchdayLiveHudBaseProps & {
  products?: never;
  role: "fan";
};

type MerchantMatchdayLiveHudProps = MatchdayLiveHudBaseProps & {
  products: readonly TenantProduct[];
  role: "merchant";
};

export type MatchdayLiveHudProps =
  | FanMatchdayLiveHudProps
  | MerchantMatchdayLiveHudProps;

export function MatchdayLiveHud({
  coverage,
  liveMatch,
  role,
}: MatchdayLiveHudProps) {
  const teamLabel = [
    liveMatch.fixture.homeTeamName,
    liveMatch.fixture.awayTeamName,
  ]
    .filter(Boolean)
    .join(" v ");

  return (
    <main className="mx-auto min-h-[calc(100vh-5rem)] max-w-7xl px-4 py-8 sm:px-6">
      <section className="matchday-panel p-6">
        <p className="matchday-eyebrow">Matchday Live</p>
        <h1 className="mt-3 text-3xl font-black text-[#fff8ea]">
          {teamLabel || coverage.label}
        </h1>
        <p className="mt-3 text-sm font-bold uppercase tracking-[0.18em] text-[#f3c848]">
          {role === "merchant" ? "Merchant console" : "Fan intelligence"}
        </p>
      </section>
    </main>
  );
}
