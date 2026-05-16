import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FanLivePage from "./page";

const mocks = vi.hoisted(() => ({
  hud: vi.fn((props: Record<string, unknown>) => {
    void props;
    return <div>live hud fan</div>;
  }),
  loadLiveMatchPackage: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  requireUser: vi.fn(),
  topNavigation: vi.fn((props: Record<string, unknown>) => {
    void props;
    return <nav>top navigation</nav>;
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: mocks.notFound,
}));

vi.mock("@/lib/authz", () => ({
  requireUser: mocks.requireUser,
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

describe("fan live page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue(fanUser);
    mocks.loadLiveMatchPackage.mockResolvedValue(liveMatchPackage);
  });

  it("renders the shared fan HUD for covered matches", async () => {
    render(await FanLivePage({ params: Promise.resolve({ matchId: "400021507" }) }));

    expect(screen.getByText("top navigation")).toBeInTheDocument();
    expect(screen.getByText("live hud fan")).toBeInTheDocument();
    expect(mocks.requireUser).toHaveBeenCalledOnce();
    expect(mocks.loadLiveMatchPackage).toHaveBeenCalledWith("400021507");
    expect(mocks.topNavigation).toHaveBeenCalledWith(
      expect.objectContaining({
        user: fanUser,
        variant: "storefront",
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
        role: "fan",
        user: fanUser,
      }),
      undefined,
    );
    expect(mocks.hud.mock.calls[0][0]).not.toHaveProperty("products");
  });

  it("returns not found for uncovered matches", async () => {
    await expect(
      FanLivePage({ params: Promise.resolve({ matchId: "400021510" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(mocks.notFound).toHaveBeenCalledOnce();
    expect(mocks.loadLiveMatchPackage).toHaveBeenCalledWith("400021510");
    expect(mocks.hud).not.toHaveBeenCalled();
  });

  it("returns not found when a covered match package is missing", async () => {
    mocks.loadLiveMatchPackage.mockResolvedValue(null);

    await expect(
      FanLivePage({ params: Promise.resolve({ matchId: "400021507" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(mocks.notFound).toHaveBeenCalledOnce();
    expect(mocks.hud).not.toHaveBeenCalled();
  });
});

const fanUser = {
  email: "fan@example.com",
  id: "fan-1",
  name: "Fan",
  role: "fan",
  tenantId: null,
};

const liveMatchPackage = {
  events: [],
  fixture: {
    id: "400021507",
  },
};
