import { Product, getProductById } from "./products";

export type UserRole = "fan" | "merchandiser" | "viewer";

export type CampaignStatus = "draft" | "ready-for-review";

export type MatchResult = "win" | "loss" | "draw";
export type LegacyMatchResult = "home-win" | "away-win";

export type Campaign = {
  id: string;
  name: string;
  match: string;
  featuredProduct: string;
  discountPercent: number;
  minimumBasketValueMinor: number;
  currency: "GBP";
  requiredResult: MatchResult;
  finalWhistleAt: string;
  targetTeamCode?: string | null;
  targetMatchId?: string | null;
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
  minimumBasketValueMinor: number;
  requiredResult: MatchResult;
  finalWhistleAt: string;
  targetTeamCode?: string | null;
  targetMatchId?: string | null;
  tenantId: string;
  createdByUserId: string;
};

export type PromotionCheck = {
  basketValueMinor: number;
  selectedProduct: string;
  matchResult: MatchResult;
  finalWhistleAt: string;
};

export type PromotionEligibility = {
  eligible: boolean;
  message: string;
};

export function canCreateCampaign(user: { role: UserRole }) {
  return user.role === "merchandiser";
}

export function normalizeMatchResult(value: unknown): MatchResult | null {
  if (value === "win" || value === "loss" || value === "draw") {
    return value;
  }

  if (value === "home-win") {
    return "win";
  }

  if (value === "away-win") {
    return "loss";
  }

  return null;
}

export function getTenantCampaignStorageKey(tenantId: string) {
  return `matchday-commerce-autopilot:campaigns:${tenantId}`;
}

export function createCampaign(input: CreateCampaignInput): Campaign {
  return {
    ...input,
    targetTeamCode: input.targetTeamCode ?? null,
    targetMatchId: input.targetMatchId ?? null,
    id: crypto.randomUUID(),
    currency: "GBP",
    status: "draft",
    createdAt: new Date().toISOString(),
  };
}

export function createCampaignFromProduct(
  input: Omit<CreateCampaignInput, "featuredProduct"> & {
    featuredProductId: Product["id"];
  },
): Campaign {
  const product = getProductById(input.featuredProductId);

  if (!product) {
    throw new Error("Unknown product");
  }

  return createCampaign({
    ...input,
    featuredProduct: product.name,
  });
}

export function getActiveCampaign(campaigns: readonly Campaign[]) {
  return campaigns[0] ?? null;
}

export function formatMinorUnits(amountMinor: number) {
  return new Intl.NumberFormat("en-GB", {
    currency: "GBP",
    style: "currency",
  }).format(amountMinor / 100);
}

export function evaluatePromotionEligibility(
  campaign: Campaign,
  check: PromotionCheck,
): PromotionEligibility {
  if (!check.finalWhistleAt.trim()) {
    return {
      eligible: false,
      message: "Enter the final whistle time to simulate this offer.",
    };
  }

  if (check.matchResult !== campaign.requiredResult) {
    return {
      eligible: false,
      message: "Match result does not unlock this campaign.",
    };
  }

  const hasMatchingProduct =
    check.selectedProduct.trim().toLowerCase() ===
      campaign.featuredProduct.trim().toLowerCase();
  const hasEnoughBasketValue =
    check.basketValueMinor >= campaign.minimumBasketValueMinor;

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
    message: `Spend ${formatMinorUnits(campaign.minimumBasketValueMinor - check.basketValueMinor)} more to qualify.`,
  };
}
