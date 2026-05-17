import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MerchantLivePage from "./page";

const mocks = vi.hoisted(() => ({
  getAppDatabase: vi.fn(),
  hud: vi.fn((props: Record<string, unknown>) => {
    void props;
    return <div>live hud merchant</div>;
  }),
  listProductsForTenant: vi.fn(),
  loadLiveMatchPackage: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  requireAdmin: vi.fn(),
  topNavigation: vi.fn((props: Record<string, unknown>) => {
    void props;
    return <nav>top navigation</nav>;
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
}));

vi.mock("@/lib/authz", () => ({
  requireAdmin: mocks.requireAdmin,
}));

vi.mock("@/lib/db", () => ({
  getAppDatabase: mocks.getAppDatabase,
  listProductsForTenant: mocks.listProductsForTenant,
}));

vi.mock("@/lib/matchday-live/loader", () => ({
  loadLiveMatchPackage: mocks.loadLiveMatchPackage,
}));

vi.mock("@/app/components/shell/top-navigation", () => ({
  default: mocks.topNavigation,
}));

vi.mock("@/app/components/live/matchday-live-hud", () => ({
  MatchdayLiveHud: mocks.hud,
}));

describe("merchant live page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAppDatabase.mockReturnValue(database);
    mocks.listProductsForTenant.mockReturnValue(products);
    mocks.loadLiveMatchPackage.mockResolvedValue(liveMatchPackage);
    mocks.requireAdmin.mockResolvedValue(merchantUser);
  });

  it("renders the shared merchant HUD with tenant products for covered matches", async () => {
    render(
      await MerchantLivePage({
        params: Promise.resolve({ matchId: "400021507" }),
      }),
    );

    expect(screen.getByText("top navigation")).toBeInTheDocument();
    expect(screen.getByText("live hud merchant")).toBeInTheDocument();
    expect(mocks.requireAdmin).toHaveBeenCalledOnce();
    expect(mocks.loadLiveMatchPackage).toHaveBeenCalledWith("400021507");
    expect(mocks.getAppDatabase).toHaveBeenCalledOnce();
    expect(mocks.listProductsForTenant).toHaveBeenCalledWith(
      database,
      "england-retail",
    );
    expect(mocks.topNavigation).toHaveBeenCalledWith(
      expect.objectContaining({
        user: merchantUser,
        variant: "admin",
      }),
      undefined,
    );
    expect(mocks.hud).toHaveBeenCalledWith(
      expect.objectContaining({
        coverage: expect.objectContaining({
          label: "England v Croatia",
          matchId: "400021507",
        }),
        liveMatch: liveMatchPackage,
        products,
        role: "merchant",
        user: merchantUser,
      }),
      undefined,
    );
  });

  it("returns not found for uncovered matches", async () => {
    await expect(
      MerchantLivePage({ params: Promise.resolve({ matchId: "400021510" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(mocks.notFound).toHaveBeenCalledOnce();
    expect(mocks.loadLiveMatchPackage).toHaveBeenCalledWith("400021510");
    expect(mocks.listProductsForTenant).not.toHaveBeenCalled();
    expect(mocks.hud).not.toHaveBeenCalled();
  });

  it("returns not found when the merchant has no tenant", async () => {
    mocks.requireAdmin.mockResolvedValue({
      ...merchantUser,
      tenantId: null,
    });

    await expect(
      MerchantLivePage({ params: Promise.resolve({ matchId: "400021507" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(mocks.notFound).toHaveBeenCalledOnce();
    expect(mocks.listProductsForTenant).not.toHaveBeenCalled();
    expect(mocks.hud).not.toHaveBeenCalled();
  });

  it("returns not found when a covered match package is missing", async () => {
    mocks.loadLiveMatchPackage.mockResolvedValue(null);

    await expect(
      MerchantLivePage({ params: Promise.resolve({ matchId: "400021507" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(mocks.notFound).toHaveBeenCalledOnce();
    expect(mocks.listProductsForTenant).not.toHaveBeenCalled();
    expect(mocks.hud).not.toHaveBeenCalled();
  });
});

const database = { id: "db" };

const merchantUser = {
  email: "merchant@example.com",
  id: "merchant-1",
  name: "Merchant",
  role: "merchandiser",
  tenantId: "england-retail",
};

const liveMatchPackage = {
  events: [],
  fixture: {
    id: "400021507",
  },
};

const products = [
  {
    id: "home-shirt",
    name: "Home shirt",
    tenantId: null,
  },
];
