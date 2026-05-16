import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createProductRecord: vi.fn(),
  deleteProductRecord: vi.fn(),
  getAppDatabase: vi.fn(),
  listProductsForTenant: vi.fn(),
  updateProductRecord: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/lib/db", () => ({
  createProductRecord: mocks.createProductRecord,
  deleteProductRecord: mocks.deleteProductRecord,
  getAppDatabase: mocks.getAppDatabase,
  listProductsForTenant: mocks.listProductsForTenant,
  updateProductRecord: mocks.updateProductRecord,
}));

describe("products API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mocks.getAppDatabase.mockReturnValue({ id: "db" });
    mocks.listProductsForTenant.mockReturnValue([]);
  });

  it("lists tenant products for authenticated merchandisers", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
    });
    mocks.listProductsForTenant.mockReturnValue([
      { id: "home-shirt", name: "Home shirt", tenantId: null },
      { id: "tenant-product", name: "Goalkeeper shirt", tenantId: "england-retail" },
    ]);
    const { GET } = await import("./route");

    const response = await GET();

    expect(response.status).toBe(200);
    expect(mocks.listProductsForTenant).toHaveBeenCalledWith(
      { id: "db" },
      "england-retail",
    );
    await expect(response.json()).resolves.toEqual({
      products: [
        { id: "home-shirt", name: "Home shirt", tenantId: null },
        { id: "tenant-product", name: "Goalkeeper shirt", tenantId: "england-retail" },
      ],
    });
  });

  it("allows tenant viewers to list products without mutating them", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "viewer-1",
        role: "viewer",
        tenantId: "england-retail",
      },
    });
    mocks.listProductsForTenant.mockReturnValue([
      { id: "home-shirt", name: "Home shirt", tenantId: null },
    ]);
    const { GET } = await import("./route");

    const response = await GET();

    expect(response.status).toBe(200);
    expect(mocks.listProductsForTenant).toHaveBeenCalledWith(
      { id: "db" },
      "england-retail",
    );
    await expect(response.json()).resolves.toEqual({
      products: [{ id: "home-shirt", name: "Home shirt", tenantId: null }],
    });
  });

  it("rejects fan product mutations", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "fan-1",
        role: "fan",
        tenantId: "england-retail",
      },
    });
    const { POST } = await import("./route");

    const response = await POST(jsonRequest("http://localhost/api/products", {
      name: "Fan shirt",
      priceMinor: 5000,
    }));

    expect(response.status).toBe(403);
    expect(mocks.createProductRecord).not.toHaveBeenCalled();
  });

  it("creates, updates, and deletes products for merchandisers", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
    });
    mocks.listProductsForTenant.mockReturnValue([
      { id: "tenant-product", name: "Goalkeeper shirt", tenantId: "england-retail" },
    ]);
    const { DELETE, POST, PUT } = await import("./route");

    const createResponse = await POST(jsonRequest("http://localhost/api/products", {
      accentColor: "#C8102E",
      category: "kit",
      collection: "Host City Layers",
      currency: "GBP",
      imageAlt: "Red goalkeeper shirt for England supporters",
      imageKind: "abstract-shirt",
      imageSrc: "/products/generated/england-terrace-scarf.png",
      name: "Goalkeeper shirt",
      priceMinor: 9100,
      story: "A merchant-owned supporter layer.",
      teamCode: "ENG",
    }));
    const updateResponse = await PUT(jsonRequest("http://localhost/api/products", {
      id: "tenant-product",
      name: "Updated shirt",
      priceMinor: 9300,
    }));
    const deleteResponse = await DELETE(jsonRequest("http://localhost/api/products", {
      id: "tenant-product",
    }));

    expect(createResponse.status).toBe(200);
    expect(updateResponse.status).toBe(200);
    expect(deleteResponse.status).toBe(200);
    expect(mocks.createProductRecord).toHaveBeenCalledWith(
      { id: "db" },
      {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
      expect.objectContaining({
        name: "Goalkeeper shirt",
        priceMinor: 9100,
      }),
    );
    expect(mocks.updateProductRecord).toHaveBeenCalledWith(
      { id: "db" },
      {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
      "tenant-product",
      expect.objectContaining({
        name: "Updated shirt",
        priceMinor: 9300,
      }),
    );
    expect(mocks.deleteProductRecord).toHaveBeenCalledWith(
      { id: "db" },
      {
        id: "merchant-1",
        role: "merchandiser",
        tenantId: "england-retail",
      },
      "tenant-product",
    );
  });
});

function jsonRequest(url: string, body: unknown) {
  return new NextRequest(url, {
    body: JSON.stringify(body),
    method: "POST",
  });
}
