import type { LiveMatchState } from "./reducer";
import type { LiveMatchPackage } from "./schema";

export type MerchantLiveProposal = {
  audienceSegment: string;
  autoPublish: false;
  discountPercent: number;
  durationMinutes: number;
  featuredProduct: string;
  id: string;
  minimumBasketValueMinor: number;
  rationale: string;
  status: "proposed" | "dismissed" | "drafted";
  targetMatchId: string;
  targetTeamCode: string | null;
  title: string;
  trigger: string;
};

export function produceMerchantProposals({
  liveMatch,
  state,
}: {
  liveMatch: LiveMatchPackage;
  state: LiveMatchState;
}): MerchantLiveProposal[] {
  const currentEvent = state.currentEvent;
  const target = getTargetTeam(liveMatch, state);
  const trigger = currentEvent?.shot?.outcome.name === "Goal" ? "Goal" : "Momentum swing";
  const discountPercent = trigger === "Goal" ? 15 : 10;

  return [
    {
      audienceSegment: `${target.name} favourite-team segment`,
      autoPublish: false,
      discountPercent,
      durationMinutes: trigger === "Goal" ? 15 : 10,
      featuredProduct: `${target.name} Shirt`,
      id: `${liveMatch.fixture.id}-${currentEvent?.index ?? 0}-${target.code ?? "team"}-proposal-1`,
      minimumBasketValueMinor: 7500,
      rationale: `${trigger} detected; prepare a short draft offer for ${target.name} supporters.`,
      status: "proposed",
      targetMatchId: liveMatch.fixture.id,
      targetTeamCode: target.code,
      title: `${target.name} live kit bundle`,
      trigger,
    },
  ];
}

function getTargetTeam(
  liveMatch: LiveMatchPackage,
  state: LiveMatchState,
): { code: string | null; name: string } {
  if (state.currentEvent?.team.name === liveMatch.fixture.awayTeamName) {
    return {
      code: liveMatch.fixture.awayTeamCode,
      name: liveMatch.fixture.awayTeamName ?? "Secondary team",
    };
  }

  return {
    code: liveMatch.fixture.homeTeamCode,
    name: liveMatch.fixture.homeTeamName ?? "Primary team",
  };
}
