import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/lib/authz";
import { getLiveCoverageForMatch } from "@/lib/matchday-live/coverage";
import type { LiveMatchPackage } from "@/lib/matchday-live/schema";
import liveMatchPackageJson from "@/lib/match-events/400021507.json";
import type { TenantProduct } from "@/lib/products";
import { MatchdayLiveHud } from "./matchday-live-hud";
import { useReplayClock } from "./use-replay-clock";

vi.mock("./use-replay-clock", () => ({
  useReplayClock: vi.fn(),
}));

const mockedUseReplayClock = vi.mocked(useReplayClock);

describe("MatchdayLiveHud", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseReplayClock.mockReturnValue({ eventIndex: 11, matchSeconds: 139 });
  });

  it("renders one shared broadcast HUD for fans without merchant workflow panels", () => {
    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    expect(mockedUseReplayClock).toHaveBeenCalledWith({
      events: liveMatchPackage.events,
      replayStartedAt: coverage.replayStartedAt,
    });
    expect(screen.getByRole("banner", { name: /England v Croatia live score/i })).toHaveTextContent(
      "England",
    );
    expect(screen.getByRole("banner", { name: /England v Croatia live score/i })).toHaveTextContent(
      "Croatia",
    );
    expect(screen.getByRole("img", { name: /live pressure map/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /match timeline/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Fan prediction/i })).toBeInTheDocument();
    expect(screen.getByLabelText("Prediction rationale")).toHaveTextContent(
      /England edge the local model/i,
    );
    expect(screen.getByText(/England xG/i)).toBeInTheDocument();

    expect(screen.queryByRole("region", { name: /Merchant proposal queue/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Transparency ticker/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Prepare draft/i })).not.toBeInTheDocument();
  });

  it("adds merchant proposals and transparency ticker to the same HUD", () => {
    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    const queue = screen.getByRole("region", { name: /Merchant proposal queue/i });
    expect(queue).toHaveTextContent("England live kit bundle");
    expect(queue).toHaveTextContent("Home shirt");
    expect(queue).toHaveTextContent("£75.00 basket");
    expect(
      within(queue).getByRole("button", { name: /Prepare draft for England live kit bundle/i }),
    ).toHaveAttribute("data-draft-endpoint", "/api/matchday-live/400021507/proposals/400021507-12-proposal-1/draft");
    expect(within(queue).getByRole("button", { name: /Dismiss England live kit bundle/i })).toBeEnabled();

    const ticker = screen.getByRole("status", { name: /Transparency ticker/i });
    expect(ticker).toHaveTextContent("fallback fan insight");
    expect(ticker).toHaveTextContent("fallback merchant proposals");
    expect(ticker).toHaveTextContent("2:19");
  });

  it("lets merchants prepare a draft through the proposal draft endpoint", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({
        proposal: { campaignId: "campaign-1", id: "400021507-12-proposal-1", status: "drafted" },
      }),
      ok: true,
      status: 201,
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: /Prepare draft for England live kit bundle/i }),
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/matchday-live/400021507/proposals/400021507-12-proposal-1/draft",
      { method: "POST" },
    );
    expect(await screen.findByRole("status", { name: /Proposal status/i })).toHaveTextContent(
      "Draft campaign campaign-1 is ready for review.",
    );

    vi.unstubAllGlobals();
  });
});

const coverage = getLiveCoverageForMatch("400021507")!;
const liveMatchPackage = liveMatchPackageJson as LiveMatchPackage;

const fanUser = {
  email: "fan@example.com",
  id: "fan-1",
  name: "Fan",
  role: "fan",
  tenantId: null,
} satisfies SessionUser;

const merchantUser = {
  email: "merchant@example.com",
  id: "merchant-1",
  name: "Merchant",
  role: "merchandiser",
  tenantId: "england-retail",
} satisfies SessionUser;

const products = [
  {
    accentColor: "#C8102E",
    category: "kit",
    collection: "Host City Layers",
    createdAt: null,
    createdByUserId: null,
    currency: "GBP",
    id: "home-shirt",
    imageAlt: "England home shirt",
    imageKind: "abstract-shirt",
    imageSrc: "/products/home-shirt.png",
    name: "Home shirt",
    priceMinor: 7500,
    story: "Matchday-ready home shirt.",
    teamCode: "ENG",
    tenantId: "england-retail",
    updatedAt: null,
  },
] satisfies TenantProduct[];
