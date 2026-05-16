import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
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

describe("Storefront", () => {
  it("renders the public storefront without admin controls", () => {
    render(<Storefront campaigns={[]} />);

    expect(screen.getByRole("heading", { name: "World Cup Matchday Store" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Admin" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.queryByText("Create demo account")).not.toBeInTheDocument();
    expect(screen.queryByText("Campaign builder")).not.toBeInTheDocument();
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
});
