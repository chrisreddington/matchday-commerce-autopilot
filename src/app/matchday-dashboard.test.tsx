import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MatchdayDashboard from "./matchday-dashboard";

const merchandiser = {
  id: "marta",
  name: "Marta",
  email: "marta@example.com",
  role: "merchandiser",
  tenantId: "england-retail",
  tenantName: "England Retail",
} as const;

const viewer = {
  id: "oliver",
  name: "Oliver",
  email: "oliver@example.com",
  role: "viewer",
  tenantId: "england-retail",
  tenantName: "England Retail",
} as const;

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
};

describe("MatchdayDashboard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows signup and login when signed out", async () => {
    render(<MatchdayDashboard />);

    expect(await screen.findByText("Create demo account")).toBeInTheDocument();
    expect(screen.getByText("Log in")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View storefront" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("renders signed-in admin state from the initial session", async () => {
    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [] }} />,
    );

    expect(await screen.findByText("Marta · England Retail")).toBeInTheDocument();
    expect(screen.getByText("Campaign builder")).toBeInTheDocument();
  });

  it("lets merchandisers sign up, create a tenant-scoped campaign, and preview the promo", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (url === "/api/auth/signup" && method === "POST") {
        return responseJson({ user: merchandiser, campaigns: [] });
      }

      if (url === "/api/campaigns" && method === "POST") {
        return responseJson({ campaigns: [campaign] });
      }

      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    render(<MatchdayDashboard />);

    await user.clear(await screen.findByLabelText("Signup name"));
    await user.type(screen.getByLabelText("Signup name"), "Marta");
    await user.clear(screen.getByLabelText("Signup email"));
    await user.type(screen.getByLabelText("Signup email"), "marta@example.com");
    await user.clear(screen.getByLabelText("Signup password"));
    await user.type(screen.getByLabelText("Signup password"), "matchday-demo");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Marta · England Retail")).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Campaign name"));
    await user.type(screen.getByLabelText("Campaign name"), "England opener");
    await user.clear(screen.getByLabelText("Match"));
    await user.type(screen.getByLabelText("Match"), "England v Brazil");
    await user.selectOptions(screen.getByLabelText("Featured product"), "Home shirt");
    await user.click(screen.getByRole("button", { name: "Create campaign" }));

    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toMatchObject({
      featuredProduct: "Home shirt",
      minimumBasketValueMinor: 7500,
    });
    expect(screen.getAllByText("England opener")).toHaveLength(2);
    expect(
      screen.getByText("Storefront preview: England v Brazil"),
    ).toBeInTheDocument();
    expect(screen.getByText("Eligible for 20% off Home shirt.")).toBeInTheDocument();
  });

  it("keeps viewers in read-only mode", async () => {
    render(
      <MatchdayDashboard initialSession={{ user: viewer, campaigns: [] }} />,
    );

    expect(await screen.findByText("Read-only access")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Create campaign" }),
    ).not.toBeInTheDocument();
  });
});

function responseJson(body: unknown) {
  return {
    ok: true,
    json: async () => body,
  } as Response;
}
