import { describe, expect, it } from "vitest";
import { produceMerchantProposals } from "./merchant-agent";
import { loadLiveMatchPackage } from "./loader";
import { reduceLiveMatchToIndex } from "./reducer";

describe("merchant live agent fallback", () => {
  it("produces draft-only promotion proposals using minor units", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const goalIndex = liveMatch.events.findIndex((event) => event.shot?.outcome.name === "Goal");
    const state = reduceLiveMatchToIndex(liveMatch, Math.max(goalIndex, 60));

    const proposals = produceMerchantProposals({ liveMatch, state });
    const repeatedProposals = produceMerchantProposals({ liveMatch, state });
    const proposalText = proposals
      .flatMap((proposal) => [
        proposal.audienceSegment,
        proposal.previewText,
        proposal.rationale,
        proposal.title,
        proposal.trigger,
      ])
      .join(" ");

    expect(proposals).toEqual(repeatedProposals);
    expect(proposals.length).toBeGreaterThan(0);
    expect(proposals[0]).toMatchObject({
      autoPublish: false,
      featuredProduct: "Home shirt",
      id: `${liveMatch.fixture.id}-${state.currentEvent?.index ?? 0}-proposal-1`,
      status: "proposed",
      targetMatchId: "400021507",
      targetTeamCode: liveMatch.fixture.homeTeamCode,
    });
    expect(proposals[0].minimumBasketValueMinor).toBeGreaterThanOrEqual(0);
    expect(proposals[0].minimumBasketValueMinor).toBe(7500);
    expect(proposals[0]).not.toHaveProperty("minimumBasketValue");
    expect(proposals[0]).not.toHaveProperty("minimumBasketValuePounds");
    expect(proposals[0].durationMinutes).toBeGreaterThan(0);
    expect(proposals[0].discountPercent).toBeGreaterThan(0);
    expect(proposals[0].previewText).toContain(liveMatch.fixture.homeTeamName);
    expect(proposals[0].previewText).toMatch(/goal|momentum|pressure|supporters/i);
    expect(proposals[0].rationale).toContain(liveMatch.fixture.homeTeamName);
    expect(proposalText).not.toMatch(/\bhome\b|\baway\b/i);
  });

  it("targets the momentum-owning team for non-goal proposal moments", async () => {
    const liveMatch = await loadLiveMatchPackage("400021507");
    if (!liveMatch) throw new Error("missing live match");
    const awayEventIndex = liveMatch.events.findIndex(
      (event) =>
        event.team.name === liveMatch.fixture.awayTeamName &&
        event.shot?.outcome.name !== "Goal",
    );
    const baseState = reduceLiveMatchToIndex(liveMatch, awayEventIndex);
    const state = {
      ...baseState,
      momentum: {
        label: `${liveMatch.fixture.homeTeamName} pressure`,
        teamName: liveMatch.fixture.homeTeamName,
        value: 32,
      },
    };

    const proposals = produceMerchantProposals({ liveMatch, state });

    expect(state.currentEvent?.team.name).toBe(liveMatch.fixture.awayTeamName);
    expect(proposals[0]).toMatchObject({
      id: `${liveMatch.fixture.id}-${state.currentEvent?.index ?? 0}-proposal-1`,
      targetTeamCode: liveMatch.fixture.homeTeamCode,
    });
    expect(proposals[0].rationale).toContain(liveMatch.fixture.homeTeamName);
  });
});
