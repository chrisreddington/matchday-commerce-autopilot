import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { FixtureExplorer } from "./components/storefront/fixture-explorer";
import { GroupExplorer } from "./components/storefront/group-explorer";
import Storefront from "./storefront";

const campaign = {
  id: "campaign-1",
  name: "England opener",
  match: "England v Brazil",
  featuredProduct: "Home shirt",
  discountPercent: 20,
  minimumBasketValueMinor: 7500,
  currency: "GBP",
  requiredResult: "win",
  finalWhistleAt: "2026-06-14T20:50",
  tenantId: "england-retail",
  createdByUserId: "marta",
  status: "draft",
  createdAt: "2026-05-16T10:00:00.000Z",
} as const;

const englandCroatiaCampaign = {
  ...campaign,
  id: "campaign-eng-cro",
  name: "England opener",
  match: "England v Croatia",
  discountPercent: 20,
} as const;

const englandGhanaCampaign = {
  ...campaign,
  id: "campaign-eng-gha",
  name: "England second match",
  match: "England v Ghana",
  featuredProduct: "Matchday scarf",
  discountPercent: 15,
} as const;

const publishedInsights = [
  {
    id: "insight-1",
    tenantId: "england-retail",
    category: "rivalry",
    title: "Rivalry receipts",
    summary: "England and Croatia bring opening-night tension.",
    body: "England fans can lean into a sharp opener with group-stage stakes.",
    citations: ["Merchant-approved Codex research"],
    targetTeamCode: "ENG",
    targetMatchId: "400021507",
    status: "published",
    createdByUserId: "marta",
    createdAt: "2026-05-16T10:00:00.000Z",
    publishedAt: "2026-05-16T10:00:00.000Z",
  },
  {
    id: "insight-2",
    tenantId: "england-retail",
    category: "fan-pulse",
    title: "Fan pulse",
    summary: "Supporters are looking for useful final-whistle essentials.",
    body: "Keep the message practical: layers, scarves, and basket-ready bundles.",
    citations: ["Local fixture data"],
    targetTeamCode: "ENG",
    targetMatchId: "400021507",
    status: "published",
    createdByUserId: "marta",
    createdAt: "2026-05-16T10:00:00.000Z",
    publishedAt: "2026-05-16T10:00:00.000Z",
  },
] as const;

describe("Storefront", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders the public storefront with the primary fan navigation", () => {
    render(<Storefront campaigns={[]} />);

    expect(screen.getByRole("heading", { name: "Matchday Store 26" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My Matchday" })).toHaveAttribute("href", "/matchday");
    expect(screen.getByRole("link", { name: "Live" })).toHaveAttribute(
      "href",
      "/matchday/live/400021507",
    );
    expect(screen.getByRole("link", { name: "Groups" })).toHaveAttribute("href", "/#groups");
    expect(screen.getByRole("link", { name: "Fixtures" })).toHaveAttribute("href", "/#fixtures");
    expect(screen.getByRole("link", { name: "Shop" })).toHaveAttribute("href", "/#shop");
  });

  it("renders the public storefront without admin controls for anonymous fans", () => {
    render(<Storefront campaigns={[]} />);

    expect(screen.queryByRole("link", { name: "Admin" })).not.toBeInTheDocument();
    expect(screen.queryByText("Create account")).not.toBeInTheDocument();
    expect(screen.queryByText("Campaign builder")).not.toBeInTheDocument();
  });

  it("shows admin navigation for merchandiser-like users", () => {
    render(
      <Storefront
        campaigns={[]}
        user={{
          name: "Marta",
          role: "merchandiser",
        }}
      />,
    );

    expect(screen.getByRole("link", { name: "Admin" })).toHaveAttribute(
      "href",
      "/admin",
    );
  });

  it("shows product cards with minor-unit prices", () => {
    render(<Storefront campaigns={[]} />);

    expect(screen.getByText("Home shirt")).toBeInTheDocument();
    expect(screen.getByText("£85.00")).toBeInTheDocument();
    expect(screen.getByText("Matchday scarf")).toBeInTheDocument();
    expect(screen.getByText("£24.00")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View Home shirt details" })).toHaveAttribute(
      "href",
      "/products/home-shirt",
    );
  });

  it("shows an empty offer state without campaigns", () => {
    render(<Storefront campaigns={[]} />);

    expect(screen.getByText("No live matchday offer yet.")).toBeInTheDocument();
  });

  it("renders the active campaign offer without old promo checker copy", () => {
    render(<Storefront campaigns={[campaign]} />);

    expect(screen.getByText("England opener")).toBeInTheDocument();
    expect(screen.getAllByText("20% off Home shirt").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Open bag with 0 items" })).toBeInTheDocument();
    expect(screen.queryByText("Promotion check")).not.toBeInTheDocument();
    expect(screen.queryByText("Basket value")).not.toBeInTheDocument();
  });

  it("updates promotion messaging from shopper inputs", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[campaign]} />);

    expect(screen.queryByText("Your bag lives up top")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add Home shirt to bag" }));

    expect(await screen.findByRole("dialog", { name: "Your bag" })).toBeInTheDocument();
    expect(screen.getByText("Home shirt x 1")).toBeInTheDocument();
    expect(screen.getByText("Eligible for 20% off Home shirt.")).toBeInTheDocument();
  });

  it("opens the bag as an overlay from the header", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[]} />);

    await user.click(screen.getByRole("button", { name: "Open bag with 0 items" }));

    expect(screen.getByRole("dialog", { name: "Your bag" })).toBeInTheDocument();
    expect(
      screen.getByText("Add a supporter pick to start building your matchday bag."),
    ).toBeInTheDocument();
  });

  it("lets shoppers complete checkout details and reserve an order", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[campaign]} />);

    await user.click(screen.getByRole("button", { name: "Add Home shirt to bag" }));
    await user.type(await screen.findByLabelText("Name for pickup"), "Chris Fan");
    await user.type(screen.getByLabelText("Email receipt"), "fan@example.com");
    await user.click(screen.getByRole("button", { name: "Place order" }));

    expect(screen.getByText("Order reserved for Chris Fan")).toBeInTheDocument();
    expect(screen.getByText(/receipt details to your email/i)).toBeInTheDocument();
  });

  it("lets shoppers favorite a real team", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[]} />);

    await user.selectOptions(screen.getByLabelText("Favorite team"), "ENG");

    expect(screen.getByText("You're following England")).toBeInTheDocument();
    expect(screen.getByText("Group L · UEFA")).toBeInTheDocument();
  });

  it("persists the favorite team in localStorage", async () => {
    window.localStorage.setItem(
      "matchday-commerce-autopilot:favorite-team",
      "ENG",
    );

    render(<Storefront campaigns={[]} />);

    expect(await screen.findAllByDisplayValue("England")).toHaveLength(3);
    expect(screen.getByText("You're following England")).toBeInTheDocument();
  });

  it("shows real upcoming matches and relevant products for the favorite team", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[englandCroatiaCampaign]} />);

    await user.selectOptions(screen.getByLabelText("Favorite team"), "ENG");

    expect(screen.getByRole("heading", { name: "Your Matchday" })).toBeInTheDocument();
    expect(screen.getAllByText("England v Croatia").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Dallas Stadium · Dallas").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Match check-in")).toHaveDisplayValue(
      "Match 22 · England v Croatia",
    );
    expect(screen.getAllByText("Recommended for England").length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText("Featured for England v Croatia")).toBeInTheDocument();
  });

  it("links covered storefront fixtures to live intelligence and marks uncovered fixtures", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[]} />);

    await user.selectOptions(screen.getByLabelText("Favorite team"), "ENG");

    const fixturesPanel = screen.getByRole("heading", { name: "Fixtures" }).closest("section");

    expect(fixturesPanel).not.toBeNull();

    const coveredFixture = within(fixturesPanel as HTMLElement)
      .getByRole("heading", { name: "England v Croatia" })
      .closest("article");
    const uncoveredFixture = within(fixturesPanel as HTMLElement)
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
  });

  it("surfaces covered live fixtures in the default fixture preview", () => {
    render(<Storefront campaigns={[]} />);

    const fixturesPanel = screen.getByRole("heading", { name: "Fixtures" }).closest("section");

    expect(fixturesPanel).not.toBeNull();
    expect(
      within(fixturesPanel as HTMLElement).getByRole("heading", { name: "England v Croatia" }),
    ).toBeInTheDocument();
    const coveredFixture = within(fixturesPanel as HTMLElement)
      .getByRole("heading", { name: "England v Croatia" })
      .closest("article");

    expect(coveredFixture).not.toBeNull();
    expect(
      within(coveredFixture as HTMLElement).getByRole("link", { name: /watch live/i }),
    ).toHaveAttribute("href", "/matchday/live/400021507");
  });

  it("does not invent product recommendations for teams without mapped products", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[]} />);

    await user.selectOptions(screen.getByLabelText("Favorite team"), "PAN");

    expect(screen.getByText("You're following Panama")).toBeInTheDocument();
    expect(screen.queryByText("Recommended for Panama")).not.toBeInTheDocument();
  });

  it("does not show an unrelated campaign for a different favorite team", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[englandCroatiaCampaign]} />);

    await user.selectOptions(screen.getByLabelText("Favorite team"), "NED");

    expect(screen.getByText("You're following Netherlands")).toBeInTheDocument();
    expect(screen.getAllByText("No live matchday offer yet.").length).toBeGreaterThan(0);
    expect(screen.queryByText("England opener")).not.toBeInTheDocument();
    expect(screen.queryByText("Featured for Netherlands v Japan")).not.toBeInTheDocument();
  });

  it("changes the promo and match context when a shopper checks into another match", async () => {
    const user = userEvent.setup();
    render(
      <Storefront campaigns={[englandCroatiaCampaign, englandGhanaCampaign]} />,
    );

    await user.selectOptions(screen.getByLabelText("Favorite team"), "ENG");
    await user.selectOptions(screen.getByLabelText("Match check-in"), "400021506");

    expect(screen.getAllByText("England v Ghana").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Boston Stadium · Boston").length).toBeGreaterThan(0);
    expect(screen.getAllByText("15% off Matchday scarf").length).toBeGreaterThan(0);
    expect(screen.getByText("Featured for England v Ghana")).toBeInTheDocument();
  });

  it("shows merchant-approved Matchday Intel and controlled fan prompts", async () => {
    const user = userEvent.setup();
    render(
      <Storefront
        campaigns={[englandCroatiaCampaign]}
        insights={publishedInsights}
      />,
    );

    await user.selectOptions(screen.getByLabelText("Favorite team"), "ENG");
    await user.selectOptions(screen.getByLabelText("Match check-in"), "400021507");

    expect(screen.getByRole("heading", { name: "Matchday Intel" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Codex match lens" })).toBeInTheDocument();
    expect(screen.getByText(/Past encounters/i)).toBeInTheDocument();
    expect(screen.getByText(/Player connections/i)).toBeInTheDocument();
    expect(screen.getByText("Rivalry receipts")).toBeInTheDocument();
    expect(screen.getByText("Fan pulse")).toBeInTheDocument();
    expect(
      screen.queryByPlaceholderText(/ask codex/i),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Why this fixture matters" }));

    expect(screen.getByText("Why England v Croatia matters")).toBeInTheDocument();
    expect(screen.getAllByText(/opening-night tension/i).length).toBeGreaterThan(
      0,
    );
  });
});

describe("storefront Groups and Fixtures fan journey", () => {
  it("lets fans clear the fixture team filter without losing the wider slate", async () => {
    const user = userEvent.setup();
    render(<FixtureExplorer favoriteTeamCode="ENG" />);

    expect(screen.getByLabelText("Team")).toHaveDisplayValue("England");
    expect(
      screen.getByText("England fixtures are pinned from your favorite team."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset team filter" }));

    expect(screen.getByLabelText("Team")).toHaveDisplayValue("All teams");
    expect(screen.getByText(/Showing 12 of 104 local fixtures/)).toBeInTheDocument();
  });

  it("keeps fixture empty states actionable when group and team filters conflict", async () => {
    const user = userEvent.setup();
    render(<FixtureExplorer favoriteTeamCode="ENG" />);

    await user.selectOptions(screen.getByLabelText("Group"), "A");

    expect(screen.getByText("No fixtures match that combination.")).toBeInTheDocument();
    expect(
      screen.getByText("England are in Group L, so Group A will not show their matches."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show England's Group L fixtures" }));

    expect(screen.getByText("England fixtures are pinned from your favorite team.")).toBeInTheDocument();
    expect(screen.queryByText("No fixtures match that combination.")).not.toBeInTheDocument();
  });

  it("offers an alphabetized team jump in Groups and marks the favorite team", async () => {
    const user = userEvent.setup();
    render(<GroupExplorer favoriteTeamCode="ENG" />);

    const teamJump = screen.getByLabelText("Jump to team");
    expect(teamJump).toHaveDisplayValue("England");

    const optionNames = Array.from(teamJump.querySelectorAll("option"))
      .map((option) => option.textContent)
      .filter((optionName) => optionName !== "Choose a team");
    expect(optionNames.slice(0, 5)).toEqual([
      "Algeria",
      "Argentina",
      "Australia",
      "Austria",
      "Belgium",
    ]);
    expect(screen.getByText("England is your favorite team in Group L.")).toBeInTheDocument();

    await user.selectOptions(teamJump, "USA");

    expect(teamJump).toHaveDisplayValue("USA");
    expect(screen.getByText("Group D teams")).toBeInTheDocument();
  });
});
