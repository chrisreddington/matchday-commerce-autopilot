import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createCampaignRecord: vi.fn(),
  getAppDatabase: vi.fn(),
  getTenantNameById: vi.fn(),
  listCampaignsForTenant: vi.fn(),
  updateCampaignRecord: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/lib/db", () => ({
  createCampaignRecord: mocks.createCampaignRecord,
  getAppDatabase: mocks.getAppDatabase,
  getTenantNameById: mocks.getTenantNameById,
  listCampaignsForTenant: mocks.listCampaignsForTenant,
  updateCampaignRecord: mocks.updateCampaignRecord,
}));

describe("campaigns API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mocks.getAppDatabase.mockReturnValue({ id: "db" });
    mocks.getTenantNameById.mockReturnValue("England Retail");
    mocks.listCampaignsForTenant.mockReturnValue([]);
  });

  it("updates an existing campaign for merchandisers", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
    });
    mocks.updateCampaignRecord.mockReturnValue({
      id: "campaign-1",
      name: "Scarf push",
    });
    mocks.listCampaignsForTenant.mockReturnValue([
      { id: "campaign-1", name: "Scarf push" },
      { id: "campaign-2", name: "Older campaign" },
    ]);
    const { PUT } = await import("./route");

    const response = await PUT(jsonRequest("http://localhost/api/campaigns", {
      id: "campaign-1",
      discountPercent: 15,
      featuredProduct: "Matchday scarf",
      finalWhistleAt: "2026-06-17T21:50",
      match: "England v Croatia",
      minimumBasketValueMinor: 6500,
      name: "Scarf push",
      requiredResult: "draw",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
    }));

    expect(response.status).toBe(200);
    expect(mocks.updateCampaignRecord).toHaveBeenCalledWith(
      { id: "db" },
      {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
      "campaign-1",
      expect.objectContaining({
        featuredProduct: "Matchday scarf",
        name: "Scarf push",
        requiredResult: "draw",
      }),
    );
    await expect(response.json()).resolves.toEqual({
      campaigns: [
        { id: "campaign-1", name: "Scarf push" },
        { id: "campaign-2", name: "Older campaign" },
      ],
    });
  });

  it("rejects viewer campaign updates", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "viewer-1",
        role: "viewer",
        tenantId: "england-retail",
      },
    });
    const { PUT } = await import("./route");

    const response = await PUT(jsonRequest("http://localhost/api/campaigns", {
      id: "campaign-1",
      discountPercent: 15,
      featuredProduct: "Matchday scarf",
      finalWhistleAt: "2026-06-17T21:50",
      match: "England v Croatia",
      minimumBasketValueMinor: 6500,
      name: "Scarf push",
      requiredResult: "draw",
    }));

    expect(response.status).toBe(403);
    expect(mocks.updateCampaignRecord).not.toHaveBeenCalled();
  });
});

function jsonRequest(url: string, body: unknown) {
  return new NextRequest(url, {
    body: JSON.stringify(body),
    method: "PUT",
  });
}
