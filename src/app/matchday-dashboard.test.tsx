import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import MatchdayDashboard from "./matchday-dashboard";

describe("MatchdayDashboard", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("lets merchandisers create a tenant-scoped campaign and preview the promo", async () => {
    const user = userEvent.setup();

    render(<MatchdayDashboard />);

    await user.clear(screen.getByLabelText("Campaign name"));
    await user.type(screen.getByLabelText("Campaign name"), "England opener");
    await user.clear(screen.getByLabelText("Match"));
    await user.type(screen.getByLabelText("Match"), "England v Brazil");
    await user.clear(screen.getByLabelText("Featured product"));
    await user.type(screen.getByLabelText("Featured product"), "Home shirt");
    await user.click(screen.getByRole("button", { name: "Create campaign" }));

    expect(screen.getAllByText("England opener")).toHaveLength(2);
    expect(
      screen.getByText("Storefront preview: England v Brazil"),
    ).toBeInTheDocument();
    expect(screen.getByText("Eligible for 20% off Home shirt.")).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Signed-in user"), "nina");

    expect(screen.queryByText("England opener")).not.toBeInTheDocument();
  });

  it("keeps viewers in read-only mode", async () => {
    const user = userEvent.setup();

    render(<MatchdayDashboard />);

    await user.selectOptions(screen.getByLabelText("Signed-in user"), "oliver");

    expect(screen.getByText("Read-only access")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Create campaign" }),
    ).not.toBeInTheDocument();
  });
});
