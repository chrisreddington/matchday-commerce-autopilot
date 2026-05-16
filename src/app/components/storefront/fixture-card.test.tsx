import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { getMatchById } from "@/lib/tournament";
import { FixtureCard } from "./fixture-card";

const englandCroatiaMatch = getRequiredMatch("400021507");
const ghanaPanamaMatch = getRequiredMatch("400021510");

describe("FixtureCard", () => {
  it("links covered fixtures to the fan live route", () => {
    render(
      <FixtureCard
        liveHref="/matchday/live/400021507"
        liveStatus="covered"
        match={englandCroatiaMatch}
      />,
    );

    expect(screen.getByRole("link", { name: /watch live/i })).toHaveAttribute(
      "href",
      "/matchday/live/400021507",
    );
  });

  it("shows no live coverage for uncovered fixtures", () => {
    render(<FixtureCard liveStatus="uncovered" match={ghanaPanamaMatch} />);

    expect(screen.getByText("No live coverage")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /watch live/i })).not.toBeInTheDocument();
  });

  it("keeps select and follow controls working alongside live affordances", async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();
    const handleToggleFollow = vi.fn();

    render(
      <FixtureCard
        liveHref="/matchday/live/400021507"
        liveStatus="covered"
        match={englandCroatiaMatch}
        onSelect={handleSelect}
        onToggleFollow={handleToggleFollow}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Select match" }));
    await user.click(screen.getByRole("button", { name: /follow england v croatia/i }));

    expect(handleSelect).toHaveBeenCalledWith("400021507");
    expect(handleToggleFollow).toHaveBeenCalledWith("400021507");
    expect(screen.getByRole("link", { name: /watch live/i })).toHaveAttribute(
      "href",
      "/matchday/live/400021507",
    );
  });
});

function getRequiredMatch(matchId: string) {
  const match = getMatchById(matchId);

  if (!match) {
    throw new Error(`Expected fixture ${matchId} to exist`);
  }

  return match;
}
