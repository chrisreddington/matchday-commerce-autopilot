import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import Storefront from "./storefront";

const campaign = {
  id: "campaign-1",
  name: "England opener",
  match: "England v Brazil",
  featuredProduct: "Home shirt",
  discountPercent: 20,
  minimumBasketValueMinor: 7500,
  currency: "GBP",
  requiredResult: "home-win",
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

describe("Storefront", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders the public storefront with the primary fan navigation", () => {
    render(<Storefront campaigns={[]} />);

    expect(screen.getByRole("heading", { name: "World Cup Matchday Store" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My Matchday" })).toHaveAttribute("href", "#my-matchday");
    expect(screen.getByRole("link", { name: "Groups" })).toHaveAttribute("href", "#groups");
    expect(screen.getByRole("link", { name: "Fixtures" })).toHaveAttribute("href", "#fixtures");
    expect(screen.getByRole("link", { name: "Shop" })).toHaveAttribute("href", "#shop");
  });

  it("renders the public storefront without admin controls for anonymous fans", () => {
    render(<Storefront campaigns={[]} />);

    expect(screen.queryByRole("link", { name: "Admin" })).not.toBeInTheDocument();
    expect(screen.queryByText("Create demo account")).not.toBeInTheDocument();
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
  });

  it("shows an empty offer state without campaigns", () => {
    render(<Storefront campaigns={[]} />);

    expect(screen.getByText("No live matchday offer yet.")).toBeInTheDocument();
  });

  it("renders the active campaign offer and eligible simulator result", () => {
    render(<Storefront campaigns={[campaign]} />);

    expect(screen.getByText("England opener")).toBeInTheDocument();
    expect(screen.getByText("20% off Home shirt")).toBeInTheDocument();
    expect(screen.getByText("Eligible for 20% off Home shirt.")).toBeInTheDocument();
  });

  it("updates promotion messaging from shopper inputs", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[campaign]} />);

    await user.clear(screen.getByLabelText("Basket value"));
    await user.type(screen.getByLabelText("Basket value"), "50");

    expect(screen.getByText("Spend £25.00 more to qualify.")).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Match result"), "draw");

    expect(
      screen.getByText("Match result does not unlock this campaign."),
    ).toBeInTheDocument();
  });

  it("lets shoppers favorite a real team", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[]} />);

    await user.selectOptions(screen.getByLabelText("Favorite team"), "ENG");

    expect(screen.getByText("England fan mode")).toBeInTheDocument();
    expect(screen.getByText("Group L · UEFA")).toBeInTheDocument();
  });

  it("persists the favorite team in localStorage", async () => {
    window.localStorage.setItem(
      "matchday-commerce-autopilot:favorite-team",
      "ENG",
    );

    render(<Storefront campaigns={[]} />);

    expect(await screen.findByDisplayValue("England")).toBeInTheDocument();
    expect(screen.getByText("England fan mode")).toBeInTheDocument();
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

  it("does not fake product recommendations for teams without mapped products", async () => {
    const user = userEvent.setup();
    render(<Storefront campaigns={[]} />);

    await user.selectOptions(screen.getByLabelText("Favorite team"), "PAN");

    expect(screen.getByText("Panama fan mode")).toBeInTheDocument();
    expect(screen.queryByText("Recommended for Panama")).not.toBeInTheDocument();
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
    expect(screen.getByText("15% off Matchday scarf")).toBeInTheDocument();
    expect(screen.getByText("Featured for England v Ghana")).toBeInTheDocument();
  });
});
