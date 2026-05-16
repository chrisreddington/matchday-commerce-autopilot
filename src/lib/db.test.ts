import { describe, expect, it } from "vitest";
import {
  createCampaignRecord,
  createMatchdayInsightRecord,
  createProductRecord,
  deleteProductRecord,
  createSession,
  createUser,
  getUserBySessionToken,
  listCampaignsForTenant,
  listInsightsForTenant,
  listProductsForTenant,
  listPublishedInsights,
  listStorefrontProducts,
  migrateDatabase,
  openDatabase,
  updateCampaignRecord,
  updateProductRecord,
} from "./db";

describe("SQLite repository", () => {
  it("creates users, sessions, and resolves the signed-in user", () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const user = createUser(db, {
      name: "Marta",
      email: "marta@example.com",
      password: "matchday-demo",
      tenantName: "England Retail",
      role: "merchandiser",
    });
    const session = createSession(db, user.id);

    expect(user.passwordHash).not.toBe("matchday-demo");
    expect(getUserBySessionToken(db, session.token)).toMatchObject({
      id: user.id,
      email: "marta@example.com",
      role: "merchandiser",
      tenantId: user.tenantId,
    });
  });

  it("persists campaigns by tenant and enforces creation authorization", () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const merchandiser = createUser(db, {
      name: "Marta",
      email: "marta@example.com",
      password: "matchday-demo",
      tenantName: "England Retail",
      role: "merchandiser",
    });
    const viewer = createUser(db, {
      name: "Oliver",
      email: "oliver@example.com",
      password: "matchday-demo",
      tenantName: "England Retail",
      role: "viewer",
    });
    const otherTenantUser = createUser(db, {
      name: "Nina",
      email: "nina@example.com",
      password: "matchday-demo",
      tenantName: "Argentina Retail",
      role: "merchandiser",
    });

    createCampaignRecord(db, merchandiser, {
      name: "England opener",
      match: "England v Brazil",
      featuredProduct: "Home shirt",
      discountPercent: 20,
      minimumBasketValueMinor: 7500,
      requiredResult: "win",
      finalWhistleAt: "2026-06-14T20:50",
      targetTeamCode: "ENG",
      targetMatchId: "400021507",
    });

    expect(() =>
      createCampaignRecord(db, viewer, {
        name: "Viewer attempt",
        match: "England v Brazil",
        featuredProduct: "Scarf",
        discountPercent: 10,
        minimumBasketValueMinor: 2500,
        requiredResult: "draw",
        finalWhistleAt: "2026-06-14T20:50",
      }),
    ).toThrow("Forbidden");

    expect(listCampaignsForTenant(db, merchandiser.tenantId)).toMatchObject([
      {
        targetTeamCode: "ENG",
        targetMatchId: "400021507",
      },
    ]);
    expect(listCampaignsForTenant(db, otherTenantUser.tenantId)).toHaveLength(0);
  });

  it("updates existing campaigns within the merchant tenant", () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const merchandiser = createUser(db, {
      name: "Marta",
      email: "marta@example.com",
      password: "matchday-demo",
      tenantName: "England Retail",
      role: "merchandiser",
    });
    const otherTenantUser = createUser(db, {
      name: "Nina",
      email: "nina@example.com",
      password: "matchday-demo",
      tenantName: "Argentina Retail",
      role: "merchandiser",
    });
    const campaign = createCampaignRecord(db, merchandiser, {
      name: "England opener",
      match: "England v Croatia",
      featuredProduct: "Home shirt",
      discountPercent: 20,
      minimumBasketValueMinor: 7500,
      requiredResult: "win",
      finalWhistleAt: "2026-06-17T21:50",
      targetTeamCode: "ENG",
      targetMatchId: "400021507",
    });

    const updated = updateCampaignRecord(db, merchandiser, campaign.id, {
      name: "Croatia scarf push",
      match: "England v Croatia",
      featuredProduct: "Matchday scarf",
      discountPercent: 15,
      minimumBasketValueMinor: 6500,
      requiredResult: "draw",
      finalWhistleAt: "2026-06-17T21:55",
      targetTeamCode: "ENG",
      targetMatchId: "400021507",
    });

    expect(updated).toMatchObject({
      id: campaign.id,
      createdAt: campaign.createdAt,
      discountPercent: 15,
      featuredProduct: "Matchday scarf",
      minimumBasketValueMinor: 6500,
      name: "Croatia scarf push",
      requiredResult: "draw",
    });
    expect(listCampaignsForTenant(db, merchandiser.tenantId)).toHaveLength(1);
    expect(listCampaignsForTenant(db, merchandiser.tenantId)[0]).toMatchObject({
      id: campaign.id,
      name: "Croatia scarf push",
    });
    expect(() =>
      updateCampaignRecord(db, otherTenantUser, campaign.id, {
        name: "Hijack",
        match: "Argentina v Algeria",
        featuredProduct: "Scarf",
        discountPercent: 10,
        minimumBasketValueMinor: 5000,
        requiredResult: "win",
        finalWhistleAt: "2026-06-17T21:50",
      }),
    ).toThrow("Campaign not found");
  });

  it("migrates existing campaign tables with null target fields", () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);
    db.exec(`
      ALTER TABLE campaigns DROP COLUMN target_team_code;
      ALTER TABLE campaigns DROP COLUMN target_match_id;
    `);

    const merchandiser = createUser(db, {
      name: "Marta",
      email: "marta@example.com",
      password: "matchday-demo",
      tenantName: "England Retail",
      role: "merchandiser",
    });

    db.prepare(`
      INSERT INTO campaigns (
        id, name, match, featured_product, discount_percent,
        minimum_basket_value_minor, currency, required_result, final_whistle_at,
        tenant_id, created_by_user_id, status, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "legacy-campaign",
      "Legacy opener",
      "England v Croatia",
      "Home shirt",
      15,
      5000,
      "GBP",
      "win",
      "2026-06-17T21:50",
      merchandiser.tenantId,
      merchandiser.id,
      "draft",
      "2026-05-16T10:00:00.000Z",
    );

    migrateDatabase(db);

    expect(listCampaignsForTenant(db, merchandiser.tenantId)).toMatchObject([
      {
        id: "legacy-campaign",
        targetTeamCode: null,
        targetMatchId: null,
      },
    ]);
  });

  it("persists tenant insights and exposes only published storefront insights", () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const merchandiser = createUser(db, {
      name: "Marta",
      email: "marta@example.com",
      password: "matchday-demo",
      tenantName: "England Retail",
      role: "merchandiser",
    });
    const otherTenantUser = createUser(db, {
      name: "Nina",
      email: "nina@example.com",
      password: "matchday-demo",
      tenantName: "Argentina Retail",
      role: "merchandiser",
    });

    createMatchdayInsightRecord(db, merchandiser, {
      body: "England and Croatia bring a sharp opener with group-stage stakes.",
      category: "rivalry",
      citations: ["Merchant-approved Codex research"],
      status: "published",
      summary: "Opening fixture energy for England fans.",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
      title: "England-Croatia rivalry receipts",
    });
    createMatchdayInsightRecord(db, merchandiser, {
      body: "Draft fan-pulse copy should stay backstage.",
      category: "fan-pulse",
      citations: [],
      status: "draft",
      summary: "Draft fan pulse.",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
      title: "Draft pulse",
    });

    expect(listInsightsForTenant(db, merchandiser.tenantId)).toHaveLength(2);
    expect(listInsightsForTenant(db, otherTenantUser.tenantId)).toHaveLength(0);
    expect(
      listPublishedInsights(db, { matchId: "400021507", teamCode: "ENG" }),
    ).toMatchObject([
      {
        status: "published",
        targetMatchId: "400021507",
        targetTeamCode: "ENG",
        title: "England-Croatia rivalry receipts",
      },
    ]);
    expect(listPublishedInsights(db, { teamCode: "ENG" })).toMatchObject([
      {
        status: "published",
        targetMatchId: "400021507",
        targetTeamCode: "ENG",
        title: "England-Croatia rivalry receipts",
      },
    ]);
    expect(
      listPublishedInsights(db, { matchId: "400021508", teamCode: "ARG" }),
    ).toEqual([]);
  });

  it("persists tenant products alongside the static catalog", () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const merchandiser = createUser(db, {
      name: "Marta",
      email: "marta@example.com",
      password: "matchday-demo",
      tenantName: "England Retail",
      role: "merchandiser",
    });

    const product = createProductRecord(db, merchandiser, {
      accentColor: "#C8102E",
      category: "kit",
      collection: "Host City Layers",
      currency: "GBP",
      imageAlt: "Red goalkeeper shirt for England supporters",
      imageKind: "abstract-shirt",
      imageSrc: "/products/generated/england-terrace-scarf.png",
      name: "Goalkeeper shirt",
      priceMinor: 9100,
      story: "A merchant-owned supporter layer stored in minor units.",
      teamCode: "ENG",
    });

    expect(Number.isInteger(product.priceMinor)).toBe(true);
    expect(listProductsForTenant(db, merchandiser.tenantId)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "home-shirt", tenantId: null }),
        expect.objectContaining({
          id: product.id,
          name: "Goalkeeper shirt",
          priceMinor: 9100,
          tenantId: merchandiser.tenantId,
        }),
      ]),
    );
  });

  it("exposes merchant-created products to the public storefront catalog", () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const merchandiser = createUser(db, {
      name: "Marta",
      email: "marta@example.com",
      password: "matchday-demo",
      tenantName: "England Retail",
      role: "merchandiser",
    });

    const product = createProductRecord(db, merchandiser, {
      accentColor: "#C8102E",
      category: "accessory",
      collection: "Matchday Carry",
      currency: "GBP",
      imageAlt: "Red matchday tote for England supporters",
      imageKind: "cap",
      imageSrc: "/globe.svg",
      name: "England opener tote",
      priceMinor: 2900,
      story: "A persisted merchant product that should appear to fans.",
      teamCode: "ENG",
    });

    expect(listStorefrontProducts(db)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "home-shirt", tenantId: null }),
        expect.objectContaining({
          id: product.id,
          name: "England opener tote",
          tenantId: merchandiser.tenantId,
        }),
      ]),
    );
  });

  it("updates and deletes products only for the owning tenant", () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const englandMerchant = createUser(db, {
      name: "Marta",
      email: "marta@example.com",
      password: "matchday-demo",
      tenantName: "England Retail",
      role: "merchandiser",
    });
    const argentinaMerchant = createUser(db, {
      name: "Nina",
      email: "nina@example.com",
      password: "matchday-demo",
      tenantName: "Argentina Retail",
      role: "merchandiser",
    });

    const product = createProductRecord(db, englandMerchant, {
      accentColor: "#C8102E",
      category: "accessory",
      collection: "Matchday Carry",
      currency: "GBP",
      imageAlt: "Red tote for England supporters",
      imageKind: "cap",
      imageSrc: "/globe.svg",
      name: "Opener tote",
      priceMinor: 2900,
      story: "A tote scoped to one merchant tenant.",
      teamCode: "ENG",
    });

    expect(() =>
      updateProductRecord(db, argentinaMerchant, product.id, {
        name: "Wrong tenant tote",
      }),
    ).toThrow("Product not found");

    expect(
      updateProductRecord(db, englandMerchant, product.id, {
        name: "Opening match tote",
        priceMinor: 3100,
      }),
    ).toMatchObject({
      id: product.id,
      name: "Opening match tote",
      priceMinor: 3100,
      tenantId: englandMerchant.tenantId,
    });

    expect(() =>
      deleteProductRecord(db, argentinaMerchant, product.id),
    ).toThrow("Product not found");

    deleteProductRecord(db, englandMerchant, product.id);

    expect(
      listProductsForTenant(db, englandMerchant.tenantId).some(
        (tenantProduct) => tenantProduct.id === product.id,
      ),
    ).toBe(false);
  });

  it("enforces merchandiser authorization for product mutations", () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const viewer = createUser(db, {
      name: "Oliver",
      email: "oliver@example.com",
      password: "matchday-demo",
      tenantName: "England Retail",
      role: "viewer",
    });

    expect(() =>
      createProductRecord(db, viewer, {
        accentColor: "#C8102E",
        category: "kit",
        collection: "Host City Layers",
        currency: "GBP",
        imageAlt: "Viewer-created shirt",
        imageKind: "abstract-shirt",
        imageSrc: "/next.svg",
        name: "Viewer shirt",
        priceMinor: 5000,
        story: "Viewers cannot create this.",
        teamCode: "ENG",
      }),
    ).toThrow("Forbidden");
  });
});
