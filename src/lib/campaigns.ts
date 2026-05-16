export type UserRole = "merchandiser" | "viewer";

export type CampaignStatus = "draft" | "ready-for-review";

export type Campaign = {
  id: string;
  name: string;
  match: string;
  featuredProduct: string;
  discountPercent: number;
  minimumBasketValue: number;
  tenantId: string;
  createdByUserId: string;
  status: CampaignStatus;
  createdAt: string;
};

export type CreateCampaignInput = {
  name: string;
  match: string;
  featuredProduct: string;
  discountPercent: number;
  minimumBasketValue: number;
  tenantId: string;
  createdByUserId: string;
};

export type PromotionCheck = {
  basketValue: number;
  selectedProduct: string;
};

export type PromotionEligibility = {
  eligible: boolean;
  message: string;
};

export function canCreateCampaign(user: { role: UserRole }) {
  return user.role === "merchandiser";
}

export function getTenantCampaignStorageKey(tenantId: string) {
  return `matchday-commerce-autopilot:campaigns:${tenantId}`;
}

export function createCampaign(input: CreateCampaignInput): Campaign {
  return {
    ...input,
    id: crypto.randomUUID(),
    status: "draft",
    createdAt: new Date().toISOString(),
  };
}

export function evaluatePromotionEligibility(
  campaign: Campaign,
  check: PromotionCheck,
): PromotionEligibility {
  const hasMatchingProduct =
    check.selectedProduct.trim().toLowerCase() ===
    campaign.featuredProduct.trim().toLowerCase();
  const hasEnoughBasketValue =
    check.basketValue >= campaign.minimumBasketValue;

  if (hasMatchingProduct && hasEnoughBasketValue) {
    return {
      eligible: true,
      message: `Eligible for ${campaign.discountPercent}% off ${campaign.featuredProduct}.`,
    };
  }

  if (!hasMatchingProduct) {
    return {
      eligible: false,
      message: `Add ${campaign.featuredProduct} to unlock this matchday offer.`,
    };
  }

  return {
    eligible: false,
    message: `Spend £${campaign.minimumBasketValue - check.basketValue} more to qualify.`,
  };
}
