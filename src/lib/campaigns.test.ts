import { describe, expect, it } from "vitest";
import {
  canCreateCampaign,
  createCampaign,
  createCampaignFromProduct,
  evaluatePromotionEligibility,
  formatMinorUnits,
  getActiveCampaign,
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
      minimumBasketValueMinor: 7500,
      requiredResult: "home-win",
      finalWhistleAt: "2026-06-14T20:50",
      targetTeamCode: "ENG",
      targetMatchId: "400021507",
      tenantId: "england-retail",
      createdByUserId: "marta",
    });

    expect(campaign).toMatchObject({
      name: "England v Brazil",
      match: "England v Brazil",
      featuredProduct: "Home shirt",
      discountPercent: 20,
      minimumBasketValueMinor: 7500,
      currency: "GBP",
      requiredResult: "home-win",
      finalWhistleAt: "2026-06-14T20:50",
      targetTeamCode: "ENG",
      targetMatchId: "400021507",
      tenantId: "england-retail",
      createdByUserId: "marta",
      status: "draft",
    });
  });

  it("defaults campaign targeting to null when no local fixture target is chosen", () => {
    const campaign = createCampaign({
      name: "Open matchday promo",
      match: "Any matchday",
      featuredProduct: "Home shirt",
      discountPercent: 20,
      minimumBasketValueMinor: 7500,
      requiredResult: "home-win",
      finalWhistleAt: "2026-06-14T20:50",
      tenantId: "england-retail",
      createdByUserId: "marta",
    });

    expect(campaign.targetTeamCode).toBeNull();
    expect(campaign.targetMatchId).toBeNull();
  });

  it("evaluates promotion eligibility from basket value and selected product", () => {
    const campaign = createCampaign({
      name: "England v Brazil",
      match: "England v Brazil",
      featuredProduct: "Home shirt",
      discountPercent: 20,
      minimumBasketValueMinor: 7500,
      requiredResult: "home-win",
      finalWhistleAt: "2026-06-14T20:50",
      tenantId: "england-retail",
      createdByUserId: "marta",
    });

    expect(
      evaluatePromotionEligibility(campaign, {
        basketValueMinor: 8000,
        selectedProduct: "Home shirt",
        matchResult: "home-win",
        finalWhistleAt: "2026-06-14T20:50",
      }),
    ).toEqual({
      eligible: true,
      message: "Eligible for 20% off Home shirt.",
    });

    expect(
      evaluatePromotionEligibility(campaign, {
        basketValueMinor: 7000,
        selectedProduct: "Home shirt",
        matchResult: "home-win",
        finalWhistleAt: "2026-06-14T20:50",
      }).eligible,
    ).toBe(false);
  });

  it("requires explicit match result and final whistle inputs", () => {
    const campaign = createCampaign({
      name: "England v Brazil",
      match: "England v Brazil",
      featuredProduct: "Home shirt",
      discountPercent: 20,
      minimumBasketValueMinor: 7500,
      requiredResult: "home-win",
      finalWhistleAt: "2026-06-14T20:50",
      tenantId: "england-retail",
      createdByUserId: "marta",
    });

    expect(
      evaluatePromotionEligibility(campaign, {
        basketValueMinor: 8000,
        selectedProduct: "Home shirt",
        matchResult: "draw",
        finalWhistleAt: "2026-06-14T20:50",
      }),
    ).toEqual({
      eligible: false,
      message: "Match result does not unlock this campaign.",
    });

    expect(
      evaluatePromotionEligibility(campaign, {
        basketValueMinor: 8000,
        selectedProduct: "Home shirt",
        matchResult: "home-win",
        finalWhistleAt: "",
      }),
    ).toEqual({
      eligible: false,
      message: "Enter the final whistle time to simulate this offer.",
    });
  });

  it("formats money from minor units", () => {
    expect(formatMinorUnits(7500)).toBe("£75.00");
    expect(formatMinorUnits(999)).toBe("£9.99");
  });

  it("creates campaigns from catalog products", () => {
    const campaign = createCampaignFromProduct({
      name: "England v Brazil",
      match: "England v Brazil",
      featuredProductId: "home-shirt",
      discountPercent: 20,
      minimumBasketValueMinor: 7500,
      requiredResult: "home-win",
      finalWhistleAt: "2026-06-14T20:50",
      tenantId: "england-retail",
      createdByUserId: "marta",
    });

    expect(campaign.featuredProduct).toBe("Home shirt");
  });

  it("fails deterministically for unknown catalog product ids", () => {
    expect(() =>
      createCampaignFromProduct({
        name: "England v Brazil",
        match: "England v Brazil",
        featuredProductId: "unknown-product",
        discountPercent: 20,
        minimumBasketValueMinor: 7500,
        requiredResult: "home-win",
        finalWhistleAt: "2026-06-14T20:50",
        tenantId: "england-retail",
        createdByUserId: "marta",
      }),
    ).toThrow("Unknown product");
  });

  it("keeps existing product-name promotion matching", () => {
    const campaign = createCampaignFromProduct({
      name: "England v Brazil",
      match: "England v Brazil",
      featuredProductId: "home-shirt",
      discountPercent: 20,
      minimumBasketValueMinor: 7500,
      requiredResult: "home-win",
      finalWhistleAt: "2026-06-14T20:50",
      tenantId: "england-retail",
      createdByUserId: "marta",
    });

    expect(
      evaluatePromotionEligibility(campaign, {
        basketValueMinor: 8000,
        selectedProduct: "Home shirt",
        matchResult: "home-win",
        finalWhistleAt: "2026-06-14T20:50",
      }).eligible,
    ).toBe(true);
  });

  it("selects the active campaign from the list", () => {
    const campaign = createCampaign({
      name: "England v Brazil",
      match: "England v Brazil",
      featuredProduct: "Home shirt",
      discountPercent: 20,
      minimumBasketValueMinor: 7500,
      requiredResult: "home-win",
      finalWhistleAt: "2026-06-14T20:50",
      tenantId: "england-retail",
      createdByUserId: "marta",
    });

    expect(getActiveCampaign([])).toBeNull();
    expect(getActiveCampaign([campaign])).toBe(campaign);
  });
});
