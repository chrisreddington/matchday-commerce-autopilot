// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createCampaignRecord, createSession, createUser, listCampaignsForTenant, migrateDatabase, openDatabase } from "@/lib/db";

describe("live proposal campaign draft authorization", () => {
  it("only merchandisers can turn a proposal into a draft campaign", () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);
    const merchandiser = createUser(db, { name: "Marta", email: "marta@example.com", password: "matchday-demo", tenantName: "England Retail", role: "merchandiser" });
    const viewer = createUser(db, { name: "Oli", email: "oli@example.com", password: "matchday-demo", tenantName: "England Retail", role: "viewer" });
    createSession(db, merchandiser.id);

    const draft = { name: "Goal spike", match: "England v Croatia", featuredProduct: "Home kit", discountPercent: 15, minimumBasketValueMinor: 5000, requiredResult: "home-win" as const, finalWhistleAt: "2026-06-14T19:00:00.000Z" };
    expect(createCampaignRecord(db, merchandiser, draft).status).toBe("draft");
    expect(() => createCampaignRecord(db, viewer, draft)).toThrow("Forbidden");
    expect(listCampaignsForTenant(db, merchandiser.tenantId)).toHaveLength(1);
  });
});
