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
  match: "England v Croatia",
  featuredProduct: "Home shirt",
  discountPercent: 20,
  minimumBasketValueMinor: 7500,
  currency: "GBP",
  requiredResult: "home-win",
  finalWhistleAt: "2026-06-17T21:50",
  tenantId: "england-retail",
  createdByUserId: "marta",
  status: "draft",
  createdAt: "2026-05-16T10:00:00.000Z",
} as const;

describe("MatchdayDashboard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows Auth.js admin guidance when signed out", async () => {
    render(<MatchdayDashboard />);

    expect(await screen.findByText("Admin access required")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.getByRole("link", { name: "Create fan account" })).toHaveAttribute(
      "href",
      "/register",
    );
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
    expect(
      screen.getAllByText("Final: England 2-1 Croatia (90+4)").length,
    ).toBeGreaterThan(0);
  });

  it("lets merchandisers create a tenant-scoped campaign targeted to a real team and match", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (url === "/api/campaigns" && method === "POST") {
        return responseJson({ campaigns: [campaign] });
      }

      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [] }} />,
    );

    await user.clear(screen.getByLabelText("Campaign name"));
    await user.type(screen.getByLabelText("Campaign name"), "England opener");
    await user.selectOptions(screen.getByLabelText("Target team"), "ENG");
    await user.selectOptions(screen.getByLabelText("Target match"), "400021507");
    await user.selectOptions(screen.getByLabelText("Featured product"), "Home shirt");
    await user.clear(screen.getByLabelText("Final whistle time"));
    await user.type(screen.getByLabelText("Final whistle time"), "2026-06-17T21:50");
    await user.click(screen.getByRole("button", { name: "Create campaign" }));

    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
      featuredProduct: "Home shirt",
      minimumBasketValueMinor: 7500,
      finalWhistleAt: "2026-06-17T21:50",
      targetTeamCode: "ENG",
      targetMatchId: "400021507",
    });
    expect(screen.getAllByText("England opener")).toHaveLength(2);
    expect(
      screen.getByText("Storefront preview: England v Croatia"),
    ).toBeInTheDocument();
    expect(screen.getByText("Eligible for 20% off Home shirt.")).toBeInTheDocument();
  });

  it("renders existing campaigns without fixture target fields", async () => {
    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [campaign] }} />,
    );

    expect(await screen.findAllByText("England opener")).toHaveLength(2);
    expect(screen.getByText("Storefront preview: England v Croatia")).toBeInTheDocument();
  });

  it("shows a polished inline error when campaign creation fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      responseJson({ message: "Forbidden" }, false),
    );

    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [] }} />,
    );

    await user.click(await screen.findByRole("button", { name: "Create campaign" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Forbidden");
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

function responseJson(body: unknown, ok = true) {
  return {
    ok,
    json: async () => body,
  } as Response;
}
