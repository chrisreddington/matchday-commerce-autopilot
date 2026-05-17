import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FixtureExplorer } from "./fixture-explorer";

describe("FixtureExplorer", () => {
  it("does not render live affordances when coverage metadata is omitted", () => {
    render(<FixtureExplorer favoriteTeamCode="ENG" />);

    expect(screen.queryByText("No live coverage")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /watch live/i })).not.toBeInTheDocument();
  });

  it("passes live coverage status to fixture cards", () => {
    render(
      <FixtureExplorer
        favoriteTeamCode="ENG"
        liveCoverageByMatchId={{
          "400021507": {
            href: "/matchday/live/400021507",
            status: "covered",
          },
        }}
      />,
    );

    const coveredFixture = screen
      .getByRole("heading", { name: "England v Croatia" })
      .closest("article");
    const uncoveredFixture = screen
      .getByRole("heading", { name: "England v Ghana" })
      .closest("article");

    expect(coveredFixture).not.toBeNull();
    expect(uncoveredFixture).not.toBeNull();
    expect(
      within(coveredFixture as HTMLElement).getByRole("link", { name: /watch live/i }),
    ).toHaveAttribute("href", "/matchday/live/400021507");
    expect(
      within(uncoveredFixture as HTMLElement).getByText("No live coverage"),
    ).toBeInTheDocument();
    expect(
      within(uncoveredFixture as HTMLElement).queryByRole("link", { name: /watch live/i }),
    ).not.toBeInTheDocument();
  });
});
