import { describe, expect, it } from "vitest";
import {
  canCreateCampaign,
  createCampaign,
  evaluatePromotionEligibility,
  getTenantCampaignStorageKey,
} from "./campaigns";

describe("campaign rules", () => {
  it("only allows merchandisers to create campaigns", () => {
    expect(canCreateCampaign({ role: "merchandiser" })).toBe(true);
    expect(canCreateCampaign({ role: "viewer" })).toBe(false);
  });

  it("scopes persistence by tenant", () => {
    expect(getTenantCampaignStorageKey("england-retail")).toContain(
      "england-retail",
    );
    expect(getTenantCampaignStorageKey("england-retail")).not.toEqual(
      getTenantCampaignStorageKey("brazil-retail"),
    );
  });

  it("creates a readable campaign payload for a World Cup matchday", () => {
    const campaign = createCampaign({
      name: "England v Brazil",
      match: "England v Brazil",
      featuredProduct: "Home shirt",
      discountPercent: 20,
      minimumBasketValue: 75,
      tenantId: "england-retail",
      createdByUserId: "marta",
    });

    expect(campaign).toMatchObject({
      name: "England v Brazil",
      match: "England v Brazil",
      featuredProduct: "Home shirt",
      discountPercent: 20,
      minimumBasketValue: 75,
      tenantId: "england-retail",
      createdByUserId: "marta",
      status: "draft",
    });
  });

  it("evaluates promotion eligibility from basket value and selected product", () => {
    const campaign = createCampaign({
      name: "England v Brazil",
      match: "England v Brazil",
      featuredProduct: "Home shirt",
      discountPercent: 20,
      minimumBasketValue: 75,
      tenantId: "england-retail",
      createdByUserId: "marta",
    });

    expect(
      evaluatePromotionEligibility(campaign, {
        basketValue: 80,
        selectedProduct: "Home shirt",
      }),
    ).toEqual({
      eligible: true,
      message: "Eligible for 20% off Home shirt.",
    });

    expect(
      evaluatePromotionEligibility(campaign, {
        basketValue: 70,
        selectedProduct: "Home shirt",
      }).eligible,
    ).toBe(false);
  });
});
