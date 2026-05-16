import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createMatchdayInsightRecord: vi.fn(),
  getAppDatabase: vi.fn(),
  listInsightsForTenant: vi.fn(),
  runCodexStudio: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/lib/db", () => ({
  createMatchdayInsightRecord: mocks.createMatchdayInsightRecord,
  getAppDatabase: mocks.getAppDatabase,
  listInsightsForTenant: mocks.listInsightsForTenant,
}));

vi.mock("@/lib/codex-studio-runner", () => ({
  runCodexStudio: mocks.runCodexStudio,
}));

describe("Codex admin API auth", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mocks.getAppDatabase.mockReturnValue({ id: "db" });
    mocks.listInsightsForTenant.mockReturnValue([]);
  });

  it("rejects anonymous insight reads", async () => {
    mocks.auth.mockResolvedValue(null);
    const { GET } = await import("./insights/route");

    const response = await GET();

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      message: "Unauthorized",
    });
  });

  it("rejects fan insight publishing", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "fan-1",
        role: "fan",
        tenantId: null,
      },
    });
    const { POST } = await import("./insights/route");

    const response = await POST(jsonRequest("http://localhost/api/codex/insights", {
      body: "Body",
      category: "rivalry",
      summary: "Summary",
      title: "Title",
    }));

    expect(response.status).toBe(403);
    expect(mocks.createMatchdayInsightRecord).not.toHaveBeenCalled();
  });

  it("allows merchandisers to publish multiple insights", async () => {
    const publishedInsights = [
      {
        id: "insight-1",
        status: "published",
        tenantId: "england-retail",
        title: "Rivalry receipt",
      },
    ];
    mocks.auth.mockResolvedValue({
      user: {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
    });
    mocks.listInsightsForTenant.mockReturnValue(publishedInsights);
    const { POST } = await import("./insights/route");

    const response = await POST(jsonRequest("http://localhost/api/codex/insights", {
      insights: [
        {
          body: "England and Croatia have recent tournament history.",
          category: "rivalry",
          citations: ["Local fixture data"],
          summary: "Tournament history angle.",
          targetTeamCode: "ENG",
          title: "Rivalry receipt",
        },
        {
          body: "Feature scarves around the opening fixture.",
          category: "fan-pulse",
          summary: "Scarves fit the fan moment.",
          targetMatchId: "400021507",
          title: "Fan pulse",
        },
      ],
    }));

    expect(response.status).toBe(200);
    expect(mocks.createMatchdayInsightRecord).toHaveBeenCalledTimes(2);
    expect(mocks.createMatchdayInsightRecord).toHaveBeenCalledWith(
      { id: "db" },
      {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
      expect.objectContaining({
        category: "rivalry",
        status: "published",
        title: "Rivalry receipt",
      }),
    );
    await expect(response.json()).resolves.toEqual({
      insights: publishedInsights,
    });
  });

  it("rejects viewer Studio runs", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "viewer-1",
        role: "viewer",
        tenantId: "england-retail",
      },
    });
    const { POST } = await import("./studio/run/route");

    const response = await POST(studioRunRequest());

    expect(response.status).toBe(403);
    expect(mocks.runCodexStudio).not.toHaveBeenCalled();
  });

  it("allows merchandisers to run Codex Studio", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
    });
    mocks.runCodexStudio.mockResolvedValue({
      campaignSuggestion: {
        basketThresholdMinor: 7500,
        discountPercent: 15,
        requiredResult: "win",
        targetMatchId: "match-1",
        targetTeamCode: "ENG",
        title: "Opening push",
      },
      events: [],
      insights: [],
      source: "fallback",
    });
    const { POST } = await import("./studio/run/route");

    const response = await POST(studioRunRequest());

    expect(response.status).toBe(200);
    expect(mocks.runCodexStudio).toHaveBeenCalledWith({
      basketValueMinor: 7500,
      featuredProduct: "England Home Shirt",
      finalWhistleAt: "2026-06-11T21:00:00.000Z",
      matchId: "400021507",
      merchantBrief: "Build the England opener plan.",
      mode: "tactician",
      requiredResult: "win",
      teamCode: "ENG",
    });
  });

  it("rejects Studio runs when the match does not include the selected team", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
    });
    const { POST } = await import("./studio/run/route");

    const response = await POST(jsonRequest("http://localhost/api/codex/studio/run", {
      basketValueMinor: 7500,
      featuredProduct: "England Home Shirt",
      finalWhistleAt: "2026-06-11T21:00:00.000Z",
      merchantBrief: "Build the England opener plan.",
      mode: "tactician",
      requiredResult: "win",
      targetMatchId: "400021443",
      targetTeamCode: "ENG",
    }));

    expect(response.status).toBe(400);
    expect(mocks.runCodexStudio).not.toHaveBeenCalled();
  });
});

function jsonRequest(url: string, body: unknown) {
  return new NextRequest(url, {
    body: JSON.stringify(body),
    method: "POST",
  });
}

function studioRunRequest() {
  return jsonRequest("http://localhost/api/codex/studio/run", {
    basketValueMinor: 7500,
    featuredProduct: "England Home Shirt",
    finalWhistleAt: "2026-06-11T21:00:00.000Z",
    merchantBrief: "Build the England opener plan.",
    mode: "tactician",
    requiredResult: "win",
    targetMatchId: "400021507",
    targetTeamCode: "ENG",
  });
}
