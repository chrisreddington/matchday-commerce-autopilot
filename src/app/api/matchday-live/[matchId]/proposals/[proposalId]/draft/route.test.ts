import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createCampaignRecord: vi.fn(),
  getAppDatabase: vi.fn(),
  listCampaignsForTenant: vi.fn(),
  listProductsForTenant: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/lib/db", () => ({
  createCampaignRecord: mocks.createCampaignRecord,
  getAppDatabase: mocks.getAppDatabase,
  listCampaignsForTenant: mocks.listCampaignsForTenant,
  listProductsForTenant: mocks.listProductsForTenant,
}));

describe("live proposal draft endpoint", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mocks.getAppDatabase.mockReturnValue({ id: "db" });
    mocks.listCampaignsForTenant.mockReturnValue([]);
    mocks.listProductsForTenant.mockReturnValue([
      { id: "home-shirt", name: "Home shirt", tenantId: null },
    ]);
    mocks.createCampaignRecord.mockReturnValue({
      id: "campaign-1",
      featuredProduct: "Home shirt",
      name: "England live kit bundle (live tick 430)",
      status: "draft",
    });
  });

  it("declares the node runtime for SQLite-backed approval", async () => {
    const { runtime } = await import("./route");

    expect(runtime).toBe("nodejs");
  });

  it("returns 401 when unauthenticated", async () => {
    mocks.auth.mockResolvedValue(null);
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021507", canonicalProposalId);

    expect(response.status).toBe(401);
    expect(mocks.createCampaignRecord).not.toHaveBeenCalled();
  });

  it("returns 403 for users without merchandiser access or a tenant", async () => {
    const { POST } = await import("./route");
    mocks.auth.mockResolvedValue({
      user: { id: "fan-1", role: "fan", tenantId: "england-retail" },
    });

    const fanResponse = await postDraft(POST, "400021507", canonicalProposalId);

    mocks.auth.mockResolvedValue({
      user: { id: "merchant-1", role: "merchandiser", tenantId: null },
    });
    const tenantResponse = await postDraft(POST, "400021507", canonicalProposalId);

    expect(fanResponse.status).toBe(403);
    expect(tenantResponse.status).toBe(403);
    expect(mocks.createCampaignRecord).not.toHaveBeenCalled();
  });

  it("returns 404 for uncovered matches", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021510", canonicalProposalId);

    expect(response.status).toBe(404);
    expect(mocks.createCampaignRecord).not.toHaveBeenCalled();
  });

  it("returns 404 for forged proposal IDs", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021507", "forged-proposal");

    expect(response.status).toBe(404);
    expect(mocks.createCampaignRecord).not.toHaveBeenCalled();
  });

  it("rejects canonical proposals for products outside the tenant catalog", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    mocks.listProductsForTenant.mockReturnValue([
      { id: "matchday-scarf", name: "Matchday scarf", tenantId: null },
    ]);
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021507", canonicalProposalId);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      message: "Proposal product was not found",
    });
    expect(mocks.createCampaignRecord).not.toHaveBeenCalled();
  });

  it("creates a draft campaign for a merchandiser from a canonical proposal", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021507", canonicalProposalId);
    const payload = await response.json();

    expect(response.status).toBe(201);
    expect(payload).toEqual({
      campaign: {
        id: "campaign-1",
        featuredProduct: "Home shirt",
        name: "England live kit bundle (live tick 430)",
        status: "draft",
      },
      proposal: {
        campaignId: "campaign-1",
        id: canonicalProposalId,
        status: "drafted",
      },
    });
    expect(mocks.createCampaignRecord).toHaveBeenCalledWith(
      { id: "db" },
      {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
      expect.objectContaining({
        featuredProduct: "Home shirt",
        minimumBasketValueMinor: 7500,
        name: "England live kit bundle (live tick 430)",
        targetMatchId: "400021507",
        tenantId: "england-retail",
      }),
    );
    expect(mocks.createCampaignRecord.mock.calls[0][2]).not.toHaveProperty("autoPublish");
    expect(mocks.createCampaignRecord.mock.calls[0][2]).not.toHaveProperty("status");
  });

  it("approves a mid-match canonical proposal from its encoded event tick", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021507", midMatchProposalId);
    const payload = await response.json();

    expect(response.status).toBe(201);
    expect(payload.proposal).toEqual({
      campaignId: "campaign-1",
      id: midMatchProposalId,
      status: "drafted",
    });
    expect(mocks.createCampaignRecord).toHaveBeenCalledWith(
      { id: "db" },
      expect.objectContaining({ tenantId: "england-retail" }),
      expect.objectContaining({
        featuredProduct: "Home shirt",
        minimumBasketValueMinor: 7500,
        targetMatchId: "400021507",
      }),
    );
  });

  it("approves a Codex-shaped proposal ID using the safe fallback proposal for that tick", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021507", midMatchCodexProposalId);
    const payload = await response.json();

    expect(response.status).toBe(201);
    expect(payload.proposal).toEqual({
      campaignId: "campaign-1",
      id: midMatchCodexProposalId,
      status: "drafted",
    });
    expect(mocks.createCampaignRecord).toHaveBeenCalledWith(
      { id: "db" },
      expect.objectContaining({ tenantId: "england-retail" }),
      expect.objectContaining({
        featuredProduct: "Home shirt",
        minimumBasketValueMinor: 7500,
        targetMatchId: "400021507",
      }),
    );
    expect(mocks.createCampaignRecord.mock.calls[0][2]).not.toHaveProperty("autoPublish");
    expect(mocks.createCampaignRecord.mock.calls[0][2]).not.toHaveProperty("status");
  });

  it("approves generated Codex proposal IDs beyond the first displayed candidate", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021507", secondCodexProposalId);
    const payload = await response.json();

    expect(response.status).toBe(201);
    expect(payload.proposal).toEqual({
      campaignId: "campaign-1",
      id: secondCodexProposalId,
      status: "drafted",
    });
  });

  it("does not treat a different proposal tick as an existing draft", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    mocks.listCampaignsForTenant.mockReturnValue([
      {
        id: "campaign-50",
        featuredProduct: "Home shirt",
        name: "England live kit bundle (live tick 50)",
        status: "draft",
        targetMatchId: "400021507",
      },
    ]);
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021507", canonicalProposalId);

    expect(response.status).toBe(201);
    expect(mocks.createCampaignRecord).toHaveBeenCalledWith(
      { id: "db" },
      expect.objectContaining({ tenantId: "england-retail" }),
      expect.objectContaining({
        name: "England live kit bundle (live tick 430)",
      }),
    );
  });

  it("returns an existing draft for the exact same proposal tick instead of creating duplicates", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    mocks.listCampaignsForTenant.mockReturnValue([
      {
        id: "campaign-1",
        featuredProduct: "Home shirt",
        name: "England live kit bundle (live tick 430)",
        status: "draft",
        targetMatchId: "400021507",
      },
    ]);
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021507", canonicalProposalId);

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      campaign: {
        id: "campaign-1",
        featuredProduct: "Home shirt",
        name: "England live kit bundle (live tick 430)",
        status: "draft",
        targetMatchId: "400021507",
      },
      proposal: {
        campaignId: "campaign-1",
        id: canonicalProposalId,
        status: "drafted",
      },
    });
    expect(mocks.createCampaignRecord).not.toHaveBeenCalled();
  });

  it("returns 404 for proposal IDs with leading-zero event indexes", async () => {
    mocks.auth.mockResolvedValue(merchantSession());
    const { POST } = await import("./route");

    const response = await postDraft(POST, "400021507", leadingZeroCodexProposalId);

    expect(response.status).toBe(404);
    expect(mocks.createCampaignRecord).not.toHaveBeenCalled();
  });
});

const canonicalProposalId = "400021507-430-proposal-1";
const midMatchProposalId = "400021507-50-proposal-1";
const midMatchCodexProposalId = "400021507-50-codex-proposal-1";
const secondCodexProposalId = "400021507-50-codex-proposal-2";
const leadingZeroCodexProposalId = "400021507-050-codex-proposal-1";

function merchantSession() {
  return {
    user: {
      id: "merchant-1",
      role: "merchandiser",
      tenantId: "england-retail",
    },
  };
}

function postDraft(
  post: (
    request: NextRequest,
    context: { params: Promise<{ matchId: string; proposalId: string }> },
  ) => Promise<Response>,
  matchId: string,
  proposalId: string,
) {
  return post(new NextRequest("http://localhost/api/matchday-live", { method: "POST" }), {
    params: Promise.resolve({ matchId, proposalId }),
  });
}
