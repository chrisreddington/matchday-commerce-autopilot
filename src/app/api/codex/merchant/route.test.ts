import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getAppDatabase: vi.fn(),
  listProductsForTenant: vi.fn(),
  runMerchantWorkflow: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/lib/codex-merchant-workflows", () => ({
  runMerchantWorkflow: mocks.runMerchantWorkflow,
}));

vi.mock("@/lib/db", () => ({
  getAppDatabase: mocks.getAppDatabase,
  listProductsForTenant: mocks.listProductsForTenant,
}));

describe("Codex merchant workflow API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mocks.getAppDatabase.mockReturnValue({ id: "db" });
    mocks.listProductsForTenant.mockReturnValue([]);
  });

  it("rejects anonymous merchant workflow runs", async () => {
    mocks.auth.mockResolvedValue(null);
    const { POST } = await import("./run/route");

    const response = await POST(merchantRequest());

    expect(response.status).toBe(401);
    expect(mocks.runMerchantWorkflow).not.toHaveBeenCalled();
  });

  it("rejects viewer merchant workflow runs", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "viewer-1", role: "viewer", tenantId: "england-retail" },
    });
    const { POST } = await import("./run/route");

    const response = await POST(merchantRequest());

    expect(response.status).toBe(403);
    expect(mocks.runMerchantWorkflow).not.toHaveBeenCalled();
  });

  it("allows merchandisers to request product metadata drafts", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "merchant-1", role: "merchandiser", tenantId: "england-retail" },
    });
    mocks.listProductsForTenant.mockReturnValue([
      {
        id: "home-shirt",
        name: "Home shirt",
        priceMinor: 8500,
        teamCode: "ENG",
      },
    ]);
    mocks.runMerchantWorkflow.mockResolvedValue({
      productUpdates: [],
      fanMoments: [],
      matchEventSuggestions: [],
      source: "fallback",
    });
    const { POST } = await import("./run/route");

    const response = await POST(merchantRequest());

    expect(response.status).toBe(200);
    expect(mocks.runMerchantWorkflow).toHaveBeenCalledWith({
      eventMinute: undefined,
      merchantBrief: "Draft opener metadata.",
      mode: "product-metadata",
      product: expect.objectContaining({
        id: "home-shirt",
        name: "Home shirt",
        priceMinor: 8500,
        teamCode: "ENG",
      }),
      scoreSummary: undefined,
    });
    await expect(response.json()).resolves.toEqual({
      result: {
        fanMoments: [],
        matchEventSuggestions: [],
        productUpdates: [],
        source: "fallback",
      },
    });
  });

  it("can run against tenant-created products", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "merchant-1", role: "merchandiser", tenantId: "england-retail" },
    });
    mocks.listProductsForTenant.mockReturnValue([
      {
        id: "tenant-opener-tote",
        name: "England opener tote",
        priceMinor: 2900,
        teamCode: "ENG",
      },
    ]);
    mocks.runMerchantWorkflow.mockResolvedValue({
      productUpdates: [],
      fanMoments: [],
      matchEventSuggestions: [],
      source: "fallback",
    });
    const { POST } = await import("./run/route");

    const response = await POST(
      merchantRequest({ productId: "tenant-opener-tote" }),
    );

    expect(response.status).toBe(200);
    expect(mocks.listProductsForTenant).toHaveBeenCalledWith(
      { id: "db" },
      "england-retail",
    );
    expect(mocks.runMerchantWorkflow).toHaveBeenCalledWith(
      expect.objectContaining({
        product: expect.objectContaining({
          id: "tenant-opener-tote",
          name: "England opener tote",
        }),
      }),
    );
  });

  it("rejects unknown products before running Codex", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "merchant-1", role: "merchandiser", tenantId: "england-retail" },
    });
    const { POST } = await import("./run/route");

    const response = await POST(
      merchantRequest({
        productId: "missing-product",
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.runMerchantWorkflow).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      message: "Product was not found",
    });
  });
});

function merchantRequest(overrides: Record<string, unknown> = {}) {
  return new NextRequest("http://localhost/api/codex/merchant/run", {
    body: JSON.stringify({
      merchantBrief: "Draft opener metadata.",
      mode: "product-metadata",
      productId: "home-shirt",
      ...overrides,
    }),
    method: "POST",
  });
}
