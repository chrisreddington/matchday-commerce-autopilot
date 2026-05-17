import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getAppDatabase: vi.fn(),
  listProductsForTenant: vi.fn(),
  orchestrateFanLiveAgent: vi.fn(),
  orchestrateLiveAgents: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/lib/db", () => ({
  getAppDatabase: mocks.getAppDatabase,
  listProductsForTenant: mocks.listProductsForTenant,
}));

vi.mock("@/lib/matchday-live/agent-orchestrator", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/matchday-live/agent-orchestrator")>();

  return {
    ...actual,
    orchestrateFanLiveAgent: mocks.orchestrateFanLiveAgent,
    orchestrateLiveAgents: mocks.orchestrateLiveAgents,
  };
});

describe("live agent tick endpoint", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mocks.getAppDatabase.mockReturnValue({ id: "db" });
    mocks.listProductsForTenant.mockReturnValue([
      { id: "home-shirt", name: "Home shirt", tenantId: "england-retail" },
    ]);
    mocks.orchestrateFanLiveAgent.mockResolvedValue({
      fan: {
        insight: {
          predictedScore: "England 2-1 Croatia",
          probabilities: { awayWin: 22, draw: 18, homeWin: 60 },
          rationaleTokens: ["Codex", "spots", "England", "pressing."],
          tournamentImpact: ["Codex says England can control Group L."],
        },
        source: "codex",
      },
      transparency: [
        {
          eventIndex: 12,
          id: "fan-agent-12",
          message: "codex fan insight from England v Croatia",
          source: "fan-agent",
          status: "success",
          tick: 12,
          timestampLabel: "2:32",
        },
      ],
    });
    mocks.orchestrateLiveAgents.mockResolvedValue({
      fan: {
        insight: {
          predictedScore: "England 2-1 Croatia",
          probabilities: { awayWin: 22, draw: 18, homeWin: 60 },
          rationaleTokens: ["Codex", "spots", "England", "pressing."],
          tournamentImpact: ["Codex says England can control Group L."],
        },
        source: "codex",
      },
      merchant: {
        proposals: [
          {
            audienceSegment: "England favourite-team segment",
            autoPublish: false,
            discountPercent: 12,
            durationMinutes: 10,
            featuredProduct: "Home shirt",
            id: "400021507-12-codex-proposal-1",
            minimumBasketValueMinor: 7500,
            rationale: "Codex sees England pressure building.",
            status: "proposed",
            targetMatchId: "400021507",
            targetTeamCode: "ENG",
            title: "Codex pressure bundle",
            trigger: "Codex turn",
          },
        ],
        source: "codex",
      },
      transparency: [
        {
          eventIndex: 12,
          id: "fan-agent-12",
          message: "codex fan insight from England v Croatia",
          source: "fan-agent",
          status: "success",
          tick: 12,
          timestampLabel: "2:32",
        },
        {
          eventIndex: 12,
          id: "merchant-agent-12",
          message: "codex merchant proposals from England v Croatia",
          source: "merchant-agent",
          status: "success",
          tick: 12,
          timestampLabel: "2:32",
        },
      ],
    });
  });

  it("declares the node runtime for Codex App Server turns", async () => {
    const { runtime } = await import("./route");

    expect(runtime).toBe("nodejs");
  });

  it("returns 401 when the live agent tick is unauthenticated", async () => {
    mocks.auth.mockResolvedValue(null);
    const { POST } = await import("./route");

    const response = await postTick(POST, "400021507", { eventIndex: 12 });

    expect(response.status).toBe(401);
    expect(mocks.orchestrateFanLiveAgent).not.toHaveBeenCalled();
    expect(mocks.orchestrateLiveAgents).not.toHaveBeenCalled();
  });

  it("runs a fan Codex turn for authenticated fan live views", async () => {
    mocks.auth.mockResolvedValue(fanSession());
    const { POST } = await import("./route");

    const response = await postTick(POST, "400021507", { eventIndex: 12 });
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toEqual({
      eventIndex: 12,
      fan: {
        insight: {
          predictedScore: "England 2-1 Croatia",
          probabilities: { awayWin: 22, draw: 18, homeWin: 60 },
          rationaleTokens: ["Codex", "spots", "England", "pressing."],
          tournamentImpact: ["Codex says England can control Group L."],
        },
        source: "codex",
      },
      transparency: [
        {
          eventIndex: 12,
          id: "fan-agent-12",
          message: "codex fan insight from England v Croatia",
          source: "fan-agent",
          status: "success",
          tick: 12,
          timestampLabel: "2:32",
        },
      ],
    });
    expect(mocks.orchestrateFanLiveAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        liveMatch: expect.objectContaining({ fixture: expect.objectContaining({ id: "400021507" }) }),
        state: expect.objectContaining({ currentEvent: expect.objectContaining({ index: 13 }) }),
      }),
    );
    expect(mocks.orchestrateLiveAgents).not.toHaveBeenCalled();
  });

  it("forbids non-merchandisers from requesting merchant live agent output", async () => {
    mocks.auth.mockResolvedValue(fanSession());
    const { POST } = await import("./route");

    const response = await postTick(POST, "400021507", {
      eventIndex: 12,
      includeMerchant: true,
    });

    expect(response.status).toBe(403);
    expect(mocks.orchestrateLiveAgents).not.toHaveBeenCalled();
  });

  it("runs fan and merchant Codex turns together for merchandisers", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    const { POST } = await import("./route");

    const response = await postTick(POST, "400021507", {
      eventIndex: 12,
      includeMerchant: true,
    });
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.merchant).toEqual({
      proposals: [
        expect.objectContaining({
          autoPublish: false,
          id: "400021507-12-codex-proposal-1",
          title: "Codex pressure bundle",
        }),
      ],
      source: "codex",
    });
    expect(mocks.listProductsForTenant).toHaveBeenCalledWith(
      { id: "db" },
      "england-retail",
    );
    expect(mocks.orchestrateLiveAgents).toHaveBeenCalledWith(
      expect.objectContaining({
        products: ["Home shirt"],
        state: expect.objectContaining({ currentEvent: expect.objectContaining({ index: 13 }) }),
      }),
    );
  });

  it("returns 404 for fixtures without simulated live coverage", async () => {
    mocks.auth.mockResolvedValue(fanSession());
    const { POST } = await import("./route");

    const response = await postTick(POST, "400021510", { eventIndex: 12 });

    expect(response.status).toBe(404);
    expect(mocks.orchestrateFanLiveAgent).not.toHaveBeenCalled();
  });
});

function postTick(
  handler: (
    request: NextRequest,
    context: { params: Promise<{ matchId: string }> },
  ) => Promise<Response>,
  matchId: string,
  body: Record<string, unknown>,
) {
  return handler(
    new NextRequest(`http://localhost/api/matchday-live/${matchId}/agents/tick`, {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json" },
      method: "POST",
    }),
    { params: Promise.resolve({ matchId }) },
  );
}

function fanSession() {
  return {
    user: {
      email: "fan@example.com",
      id: "fan-1",
      name: "Fan",
      role: "fan",
      tenantId: null,
    },
  };
}

function merchantSession() {
  return {
    user: {
      email: "marta@example.com",
      id: "merchant-1",
      name: "Marta",
      role: "merchandiser",
      tenantId: "england-retail",
    },
  };
}
