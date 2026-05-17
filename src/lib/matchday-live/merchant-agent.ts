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
  previewText: string;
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
  const trigger = currentEvent?.shot?.outcome.name === "Goal" ? "Goal" : "Momentum swing";
  const target = getTargetTeam(liveMatch, state, trigger);
  const discountPercent = trigger === "Goal" ? 15 : 10;
  const previewText =
    trigger === "Goal"
      ? `${target.name} supporters get ${discountPercent}% off match shirts after the goal changed the match.`
      : `${target.name} supporters get ${discountPercent}% off match shirts while ${state.momentum.label.toLowerCase()} shapes the live pressure.`;

  return [
    {
      audienceSegment: `${target.name} favourite-team segment`,
      autoPublish: false,
      discountPercent,
      durationMinutes: trigger === "Goal" ? 15 : 10,
      featuredProduct: "Home shirt",
      id: `${liveMatch.fixture.id}-${currentEvent?.index ?? 0}-proposal-1`,
      minimumBasketValueMinor: 7500,
      previewText,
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
  trigger: string,
): { code: string | null; name: string } {
  if (trigger !== "Goal") {
    const momentumTarget = getMomentumTargetTeam(liveMatch, state);

    if (momentumTarget) {
      return momentumTarget;
    }
  }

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

function getMomentumTargetTeam(
  liveMatch: LiveMatchPackage,
  state: LiveMatchState,
): { code: string | null; name: string } | null {
  if (state.momentum.teamName === liveMatch.fixture.homeTeamName) {
    return {
      code: liveMatch.fixture.homeTeamCode,
      name: liveMatch.fixture.homeTeamName ?? "Primary team",
    };
  }

  if (state.momentum.teamName === liveMatch.fixture.awayTeamName) {
    return {
      code: liveMatch.fixture.awayTeamCode,
      name: liveMatch.fixture.awayTeamName ?? "Secondary team",
    };
  }

  return null;
}
