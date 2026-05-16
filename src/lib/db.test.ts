import { describe, expect, it } from "vitest";
import {
  createCampaignRecord,
  createSession,
  createUser,
  getUserBySessionToken,
  listCampaignsForTenant,
  migrateDatabase,
  openDatabase,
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
      requiredResult: "home-win",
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
      "home-win",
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
});
