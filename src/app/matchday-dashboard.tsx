"use client";

import Link from "next/link";
import { Badge } from "@openai/apps-sdk-ui/components/Badge";
import { Button } from "@openai/apps-sdk-ui/components/Button";
import { useCallback, useMemo, useState } from "react";
import { StorefrontThemeProvider } from "./components/storefront/theme-provider";
import {
  MerchantAiWorkspace,
  type MerchantAiEnrichmentAction,
  type MerchantEventSuggestion,
  type MerchantFanMomentApproval,
  type MerchantInventoryAction,
  type MerchantTurnStatus,
} from "./components/admin/merchant-ai-workspace";
import {
  Campaign,
  MatchResult,
  UserRole,
  canCreateCampaign,
  evaluatePromotionEligibility,
  formatMinorUnits,
} from "@/lib/campaigns";
import { listProducts, type TenantProduct } from "@/lib/products";
import {
  PromotionSuggestion,
  suggestPromotions,
} from "@/lib/promotion-suggestions";
import {
  TournamentMatch,
  listMatchesForTeam,
  listTeams,
  type TeamCode,
} from "@/lib/tournament";
import type {
  CodexStudioMode,
  MatchdayInsight,
  MatchdayInsightInput,
} from "@/lib/matchday-insights";
import { codexStudioModes } from "@/lib/matchday-insights";
import type {
  CodexStudioCampaignSuggestion,
  CodexStudioResult,
} from "@/lib/codex-studio";
import type { CodexAppServerEvent } from "@/lib/codex-app-server";
import { getLiveCoverageForMatch, getLiveRouteForMatch } from "@/lib/matchday-live/coverage";
import type {
  CodexMerchantWorkflowRunResult,
  FanMomentCard,
} from "@/lib/codex-merchant-workflows";

type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId: string;
  tenantName: string;
};

export type SessionPayload = {
  user: PublicUser | null;
  campaigns: Campaign[];
  insights?: MatchdayInsight[];
  products?: TenantProduct[];
};

const defaultCampaignForm = {
  name: "England opener",
  match: "England v Croatia",
  featuredProduct: "Home shirt",
  discountPercent: 20,
  minimumBasketValuePounds: 75,
  requiredResult: "win" as MatchResult,
  finalWhistleAt: "2026-06-17T21:50",
  targetTeamCode: "ENG",
  targetMatchId: "400021507",
};

const studioModes = codexStudioModes;
const adminTabs = [
  {
    id: "campaigns",
    label: "Campaigns",
    summary: "Build and review merchant-owned offers.",
  },
  {
    id: "products",
    label: "Products",
    summary: "Create, tune, and publish shop inventory.",
  },
  {
    id: "preview",
    label: "Matchday Preview",
    summary: "See storefront impact and simulate eligibility.",
  },
  {
    id: "studio",
    label: "Studio",
    summary: "Run fixture-aware Codex turns.",
  },
] as const;

type AdminTab = (typeof adminTabs)[number]["id"];

export default function MatchdayDashboard({
  initialSession = { user: null, campaigns: [] },
}: {
  initialSession?: SessionPayload;
}) {
  const signedInUser = initialSession.user;
  const [campaigns, setCampaigns] = useState<Campaign[]>(
    initialSession.campaigns,
  );
  const [insights, setInsights] = useState<MatchdayInsight[]>(
    initialSession.insights ?? [],
  );
  const [products, setProducts] = useState<TenantProduct[]>(
    () => initialSession.products ?? getFallbackTenantProducts(),
  );
  const [campaignForm, setCampaignForm] = useState(defaultCampaignForm);
  const [basketValuePounds, setBasketValuePounds] = useState(90);
  const [simulatedResult, setSimulatedResult] = useState<MatchResult>("win");
  const [simulatedFinalWhistleAt, setSimulatedFinalWhistleAt] = useState(
    "2026-06-14T20:50",
  );
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null);
  const [campaignStatusMessage, setCampaignStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const requestJson = useCallback(async <T,>(
    url: string,
    init?: RequestInit,
  ): Promise<T> => {
    const response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });

    const payload = (await response.json()) as T & { message?: string };

    if (!response.ok) {
      setErrorMessage(payload.message ?? "Something went wrong.");
      throw new Error(payload.message ?? "Request failed");
    }

    return payload;
  }, []);

  const activeCampaign = campaigns[0];
  const canMutate = signedInUser ? canCreateCampaign(signedInUser) : false;
  const promotionEligibility = activeCampaign
    ? evaluatePromotionEligibility(activeCampaign, {
        basketValueMinor: poundsToMinor(basketValuePounds),
        selectedProduct: activeCampaign.featuredProduct,
        matchResult: simulatedResult,
        finalWhistleAt: simulatedFinalWhistleAt,
      })
    : null;

  async function handleSaveCampaign() {
    setErrorMessage("");
    setCampaignStatusMessage("");
    try {
      const payload = await requestJson<{ campaigns: Campaign[] }>("/api/campaigns", {
        body: JSON.stringify({
          ...campaignForm,
          id: editingCampaignId,
          minimumBasketValueMinor: poundsToMinor(
            campaignForm.minimumBasketValuePounds,
          ),
        }),
        method: editingCampaignId ? "PUT" : "POST",
      });

      setCampaigns(payload.campaigns);
      setSimulatedResult(campaignForm.requiredResult);
      setSimulatedFinalWhistleAt(campaignForm.finalWhistleAt);
      setCampaignStatusMessage(
        editingCampaignId ? "Campaign updated." : "Campaign saved.",
      );
    } catch {
      // The alert is rendered from requestJson so the campaign draft is preserved.
    }
  }

  return (
    <main className="matchday-shell">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-6">
        {errorMessage ? (
          <p
            className="mb-4 rounded-md border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}

        {signedInUser ? (
          <DashboardBody
            activeCampaign={activeCampaign}
            basketValuePounds={basketValuePounds}
            campaignForm={campaignForm}
            campaignStatusMessage={campaignStatusMessage}
            campaigns={campaigns}
            canMutate={canMutate}
            editingCampaignId={editingCampaignId}
            insights={insights}
            products={products}
            promotionEligibility={promotionEligibility}
            signedInUser={signedInUser}
            simulatedFinalWhistleAt={simulatedFinalWhistleAt}
            simulatedResult={simulatedResult}
            onBasketValueChange={setBasketValuePounds}
            onCampaignFormChange={setCampaignForm}
            onEditingCampaignChange={setEditingCampaignId}
            onSaveCampaign={handleSaveCampaign}
            onInsightsChange={setInsights}
            onProductsChange={setProducts}
            onSimulatedFinalWhistleChange={setSimulatedFinalWhistleAt}
            onSimulatedResultChange={setSimulatedResult}
          />
        ) : (
          <AuthPanels />
        )}
      </div>
    </main>
  );
}

function AuthPanels() {
  return (
    <section className="matchday-panel p-6">
      <h2 className="text-xl font-black">Admin access required</h2>
      <p className="matchday-copy mt-3 max-w-2xl text-sm">
        Campaign controls are protected by Auth.js. Fans can browse the
        storefront, while merchandisers sign in to manage targeted matchday
        offers.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          className="matchday-button-primary px-4 py-3 text-sm"
          href="/login"
        >
          Log in
        </Link>
        <Link
          className="matchday-button-secondary px-4 py-3 text-sm"
          href="/register"
        >
          Create fan account
        </Link>
      </div>
    </section>
  );
}

function DashboardBody({
  activeCampaign,
  basketValuePounds,
  campaignForm,
  campaignStatusMessage,
  campaigns,
  canMutate,
  editingCampaignId,
  insights,
  products,
  promotionEligibility,
  signedInUser,
  simulatedFinalWhistleAt,
  simulatedResult,
  onBasketValueChange,
  onCampaignFormChange,
  onEditingCampaignChange,
  onInsightsChange,
  onProductsChange,
  onSaveCampaign,
  onSimulatedFinalWhistleChange,
  onSimulatedResultChange,
}: {
  activeCampaign: Campaign | undefined;
  basketValuePounds: number;
  campaignForm: typeof defaultCampaignForm;
  campaignStatusMessage: string;
  campaigns: Campaign[];
  canMutate: boolean;
  editingCampaignId: string | null;
  insights: MatchdayInsight[];
  products: TenantProduct[];
  promotionEligibility: ReturnType<typeof evaluatePromotionEligibility> | null;
  signedInUser: PublicUser;
  simulatedFinalWhistleAt: string;
  simulatedResult: MatchResult;
  onBasketValueChange: (value: number) => void;
  onCampaignFormChange: (form: typeof defaultCampaignForm) => void;
  onEditingCampaignChange: (campaignId: string | null) => void;
  onInsightsChange: (insights: MatchdayInsight[]) => void;
  onProductsChange: (products: TenantProduct[]) => void;
  onSaveCampaign: () => void;
  onSimulatedFinalWhistleChange: (value: string) => void;
  onSimulatedResultChange: (value: MatchResult) => void;
}) {
  const [activeTab, setActiveTab] = useState<AdminTab>("campaigns");
  const [approvedStudioInsightKeys, setApprovedStudioInsightKeys] = useState<string[]>([]);
  const [studioResult, setStudioResult] = useState<StudioRunResult | null>(null);
  const teams = listTeamsByName();
  const targetMatches = campaignForm.targetTeamCode
    ? listMatchesForTeam(campaignForm.targetTeamCode)
    : [];
  const assistantSuggestions = suggestPromotions({
    teamCode: campaignForm.targetTeamCode,
    matchId: campaignForm.targetMatchId,
  });

  function updateTargetTeam(targetTeamCode: string) {
    const matches = targetTeamCode ? listMatchesForTeam(targetTeamCode) : [];
    const targetMatchId = matches[0]?.id ?? "";

    onCampaignFormChange({
      ...campaignForm,
      match: matches[0] ? formatMatchLabel(matches[0]) : campaignForm.match,
      targetTeamCode,
      targetMatchId,
    });
  }

  function updateTargetMatch(targetMatchId: string) {
    const match = targetMatches.find((fixture) => fixture.id === targetMatchId);

    onCampaignFormChange({
      ...campaignForm,
      match: match ? formatMatchLabel(match) : campaignForm.match,
      targetMatchId,
    });
  }

  function applySuggestion(suggestion: PromotionSuggestion) {
    onCampaignFormChange({
      ...campaignForm,
      discountPercent: suggestion.discountPercent,
      match: suggestion.match,
      minimumBasketValuePounds: suggestion.minimumBasketValueMinor / 100,
      name: suggestion.label,
      requiredResult: suggestion.requiredResult,
      targetMatchId: suggestion.targetMatchId,
      targetTeamCode: suggestion.targetTeamCode,
    });
    onEditingCampaignChange(null);
  }

  function applyStudioCampaignSuggestion(
    suggestion: CodexStudioCampaignSuggestion,
  ) {
    onCampaignFormChange({
      ...campaignForm,
      discountPercent: suggestion.discountPercent,
      featuredProduct: suggestion.featuredProduct,
      finalWhistleAt: suggestion.finalWhistleAt,
      match: suggestion.match,
      minimumBasketValuePounds: suggestion.minimumBasketValueMinor / 100,
      name: suggestion.name,
      requiredResult: suggestion.requiredResult,
      targetMatchId: suggestion.targetMatchId ?? "",
      targetTeamCode: suggestion.targetTeamCode ?? "",
    });
    onEditingCampaignChange(null);
    setActiveTab("campaigns");
  }

  function loadCampaignDraft(campaign: Campaign) {
    onCampaignFormChange({
      ...campaignForm,
      discountPercent: campaign.discountPercent,
      featuredProduct: campaign.featuredProduct,
      finalWhistleAt: campaign.finalWhistleAt,
      match: campaign.match,
      minimumBasketValuePounds: campaign.minimumBasketValueMinor / 100,
      name: campaign.name,
      requiredResult: campaign.requiredResult,
      targetMatchId: campaign.targetMatchId ?? "",
      targetTeamCode: campaign.targetTeamCode ?? "",
    });
    onEditingCampaignChange(campaign.id);
  }

  function updateStudioResult(result: StudioRunResult) {
    setApprovedStudioInsightKeys([]);
    setStudioResult(result);
  }

  const themeTeamCode = (campaignForm.targetTeamCode || null) as TeamCode | null;

  return (
    <StorefrontThemeProvider teamCode={themeTeamCode}>
      <section className="admin-tabs-shell mb-5">
        <div
          aria-label="Admin sections"
          className="admin-tabs"
          role="tablist"
        >
          {adminTabs.map((tab) => (
            <button
              aria-label={tab.label}
              aria-controls={`admin-tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              className="admin-tab"
              id={`admin-tab-button-${tab.id}`}
              key={tab.id}
              role="tab"
              type="button"
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="admin-tab__label">{tab.label}</span>
              <span className="admin-tab__summary">{tab.summary}</span>
            </button>
          ))}
        </div>
      </section>

      <section
        aria-labelledby={`admin-tab-button-${activeTab}`}
        id={`admin-tab-${activeTab}`}
        role="tabpanel"
      >
        {activeTab === "campaigns" ? (
          <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
            <aside className="space-y-6">
              <CampaignBuilder
                campaignForm={campaignForm}
                campaignStatusMessage={campaignStatusMessage}
                canMutate={canMutate}
                editingCampaignName={
                  campaigns.find((campaign) => campaign.id === editingCampaignId)
                    ?.name ?? null
                }
                isEditing={Boolean(editingCampaignId)}
                products={products}
                targetMatches={targetMatches}
                teams={teams}
                onCampaignFormChange={onCampaignFormChange}
                onSaveCampaign={onSaveCampaign}
                onTargetMatchChange={updateTargetMatch}
                onTargetTeamChange={updateTargetTeam}
              />
            </aside>
            <SavedCampaigns
              campaigns={campaigns}
              tenantName={signedInUser.tenantName}
              onLoadCampaignDraft={loadCampaignDraft}
            />
          </div>
        ) : null}

        {activeTab === "products" ? (
          <ProductCommandCenter
            campaignForm={campaignForm}
            canMutate={canMutate}
            products={products}
            signedInUser={signedInUser}
            onCampaignFormChange={onCampaignFormChange}
            onInsightsChange={onInsightsChange}
            onProductsChange={onProductsChange}
            onShowPreview={() => setActiveTab("preview")}
          />
        ) : null}

        {activeTab === "preview" ? (
          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <StorefrontPreview
              activeCampaign={activeCampaign}
              campaigns={campaigns}
              tenantName={signedInUser.tenantName}
            />
            <PromotionSimulator
              basketValuePounds={basketValuePounds}
              promotionEligibility={promotionEligibility}
              simulatedFinalWhistleAt={simulatedFinalWhistleAt}
              simulatedResult={simulatedResult}
              onBasketValueChange={onBasketValueChange}
              onSimulatedFinalWhistleChange={onSimulatedFinalWhistleChange}
              onSimulatedResultChange={onSimulatedResultChange}
            />
          </div>
        ) : null}

        {activeTab === "studio" ? (
          <div className="grid gap-6 xl:grid-cols-[0.82fr_1.18fr]">
            <OfferScoutPanel
              suggestions={assistantSuggestions}
              onApplySuggestion={applySuggestion}
            />
            <CodexMatchdayStudio
              campaignForm={campaignForm}
              canMutate={canMutate}
              approvedInsightKeys={approvedStudioInsightKeys}
              insights={insights}
              studioResult={studioResult}
              tenantName={signedInUser.tenantName}
              onApplyCampaignSuggestion={applyStudioCampaignSuggestion}
              onApprovedInsightKeysChange={setApprovedStudioInsightKeys}
              onInsightsChange={onInsightsChange}
              onPreviewImpact={() => setActiveTab("preview")}
              onStudioResultChange={updateStudioResult}
            />
          </div>
        ) : null}
      </section>
    </StorefrontThemeProvider>
  );
}

type ProductDraft = {
  accentColor: `#${string}`;
  category: TenantProduct["category"];
  collection: TenantProduct["collection"];
  imageAlt: string;
  imageKind: TenantProduct["imageKind"];
  imageSrc: string;
  name: string;
  pricePounds: number;
  story: string;
  teamCode: string;
};

function ProductCommandCenter({
  campaignForm,
  canMutate,
  products,
  signedInUser,
  onCampaignFormChange,
  onInsightsChange,
  onProductsChange,
  onShowPreview,
}: {
  campaignForm: typeof defaultCampaignForm;
  canMutate: boolean;
  products: TenantProduct[];
  signedInUser: PublicUser;
  onCampaignFormChange: (form: typeof defaultCampaignForm) => void;
  onInsightsChange: (insights: MatchdayInsight[]) => void;
  onProductsChange: (products: TenantProduct[]) => void;
  onShowPreview: () => void;
}) {
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? "");
  const selectedProduct =
    products.find((product) => product.id === selectedProductId) ?? products[0];
  const [productDraft, setProductDraft] = useState<ProductDraft>(() =>
    productToDraft(selectedProduct ?? getFallbackTenantProducts()[0]),
  );
  const [workflowResult, setWorkflowResult] =
    useState<CodexMerchantWorkflowRunResult | null>(null);
  const [approvedFanMomentIds, setApprovedFanMomentIds] = useState<string[]>([]);
  const [turnStatus, setTurnStatus] = useState<MerchantTurnStatus>({
    label: "Ready for merchant turn",
    state: "idle",
  });
  const [workspaceMessage, setWorkspaceMessage] = useState("");

  async function mutateProducts(method: "POST" | "PUT" | "DELETE", body: object) {
    const response = await fetch("/api/products", {
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
      method,
    });
    const payload = (await response.json()) as {
      message?: string;
      products?: TenantProduct[];
    };

    if (!response.ok || !payload.products) {
      throw new Error(payload.message ?? "Product update failed.");
    }

    onProductsChange(payload.products);

    return payload.products;
  }

  async function createProduct() {
    setWorkspaceMessage("");
    const createdProducts = await mutateProducts("POST", productDraftToPayload(productDraft));
    const createdProduct =
      createdProducts.find((product) => product.name === productDraft.name) ??
      createdProducts.at(-1);

    if (createdProduct) {
      setSelectedProductId(createdProduct.id);
      setProductDraft(productToDraft(createdProduct));
    }

    setWorkspaceMessage("Shop item saved to the storefront catalog.");
  }

  async function updateProduct() {
    if (!selectedProduct || !selectedProduct.tenantId) {
      setWorkspaceMessage("Pick a merchant-owned product before updating.");
      return;
    }

    await mutateProducts("PUT", {
      id: selectedProduct.id,
      ...productDraftToPayload(productDraft),
    });
    setWorkspaceMessage("Shop item updated.");
  }

  async function deleteProduct() {
    if (!selectedProduct || !selectedProduct.tenantId) {
      setWorkspaceMessage("Seed catalog products cannot be deleted.");
      return;
    }

    const nextProducts = await mutateProducts("DELETE", { id: selectedProduct.id });
    const nextProduct = nextProducts[0];
    setSelectedProductId(nextProduct?.id ?? "");
    if (nextProduct) {
      setProductDraft(productToDraft(nextProduct));
    }
    setWorkspaceMessage("Shop item deleted.");
  }

  async function runWorkflow(
    mode: "product-metadata" | "fan-moments" | "live-match-events",
    prompt = "Improve this item and find useful England v Croatia fan moments.",
  ) {
    if (!selectedProduct) {
      return;
    }

    setTurnStatus({ label: "Streaming merchant turn", state: "running" });
    setWorkspaceMessage("");

    try {
      const response = await fetch("/api/codex/merchant/run", {
        body: JSON.stringify({
          eventMinute: 78,
          merchantBrief: prompt,
          mode,
          productId: selectedProduct.id,
          scoreSummary: "78' England 1-1 Croatia",
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json()) as {
        message?: string;
        result?: CodexMerchantWorkflowRunResult;
      };

      if (!response.ok || !payload.result) {
        throw new Error(payload.message ?? "Merchant AI turn failed.");
      }

      setWorkflowResult(payload.result);
      setApprovedFanMomentIds([]);
      setTurnStatus({
        label:
          payload.result.source === "app-server"
            ? "Codex turn ready for approval"
            : "Review drafts ready",
        state: payload.result.source === "app-server" ? "published" : "idle",
        turnId:
          payload.result.source === "app-server" ? payload.result.threadId : undefined,
      });
    } catch (error) {
      setTurnStatus({ label: "Merchant AI turn failed", state: "error" });
      setWorkspaceMessage(
        error instanceof Error ? error.message : "Merchant AI turn failed.",
      );
    }
  }

  async function publishApprovedFanMoments(approvalIds: string[]) {
    const approvedMoments = fanMoments.filter((moment) =>
      approvalIds.includes(getFanMomentKey(moment)),
    );

    if (!approvedMoments.length) {
      return;
    }

    const response = await fetch("/api/codex/insights", {
      body: JSON.stringify({
        insights: approvedMoments.map((moment) => ({
          body: moment.body,
          category: "fan-pulse",
          citations: ["Merchant-approved AI fan moment"],
          summary: moment.ctaLabel,
          targetMatchId: moment.targetMatchId,
          targetTeamCode: moment.targetTeamCode,
          title: moment.title,
        })),
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });
    const payload = (await response.json()) as {
      insights?: MatchdayInsight[];
      message?: string;
    };

    if (!response.ok || !payload.insights) {
      setWorkspaceMessage(payload.message ?? "Fan moment publish failed.");
      return;
    }

    onInsightsChange(payload.insights);
    setWorkspaceMessage(
      `Published ${approvedMoments.length} fan ${
        approvedMoments.length === 1 ? "moment" : "moments"
      } to Matchday Intel.`,
    );
  }

  function applyProductUpdate() {
    const update = workflowResult?.productUpdates[0];

    if (!update) {
      return;
    }

    setProductDraft({
      ...productDraft,
      imageAlt: update.imageAlt,
      name: update.headline,
      pricePounds: update.priceMinor / 100,
      story: update.storefrontCopy,
    });
    setWorkspaceMessage("AI product copy applied to the editable form.");
  }

  function applyMatchEventSuggestion(suggestionId: string) {
    const suggestion = eventSuggestions.find((event) => event.id === suggestionId);
    const source = workflowResult?.matchEventSuggestions.find(
      (event) => event.minute === Number(suggestionId.replace("event-", "")),
    );

    if (!suggestion || !source) {
      return;
    }

    onCampaignFormChange({
      ...campaignForm,
      discountPercent: source.suggestedCampaign.discountPercent,
      featuredProduct: source.suggestedCampaign.featuredProduct,
      match: "England v Croatia",
      minimumBasketValuePounds:
        source.suggestedCampaign.minimumBasketValueMinor / 100,
      name: `${source.minute}' England-Croatia live draft`,
      requiredResult: source.suggestedCampaign.requiredResult,
      targetMatchId: source.targetMatchId,
      targetTeamCode: source.targetTeamCode,
    });
    setWorkspaceMessage("Live event promotion draft moved into Campaigns.");
  }

  const fanMoments = workflowResult?.fanMoments ?? [];
  const inventoryActions = [] satisfies MerchantInventoryAction[];
  const aiEnrichmentActions = [
    {
      id: "metadata",
      label: "Delegate metadata to Codex",
      status: turnStatus.state === "running" ? "running" : "ready",
      summary:
        "Ask Codex to rewrite product copy, fan moments, and live-match ideas.",
    },
  ] satisfies MerchantAiEnrichmentAction[];
  const eventSuggestions = (workflowResult?.matchEventSuggestions ?? []).map(
    (event) =>
      ({
        actionLabel: `Apply ${event.minute}' promotion draft`,
        confidence: "High",
        id: `event-${event.minute}`,
        impact: event.rationale,
        moment: event.scoreSummary,
        title: "Live England v Croatia event suggestion",
      }) satisfies MerchantEventSuggestion,
  );
  const fanMomentApprovals = fanMoments.map(
    (moment) =>
      ({
        approved: approvedFanMomentIds.includes(getFanMomentKey(moment)),
        channel: "Storefront Matchday Intel",
        copy: moment.body,
        id: getFanMomentKey(moment),
        title: moment.title,
      }) satisfies MerchantFanMomentApproval,
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <section className="matchday-panel-light p-5">
        <p className="matchday-section-kicker">Products</p>
        <h2 className="mt-2 text-xl font-black">Shop command centre</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Manage real storefront items for {signedInUser.tenantName}. AI drafts
          stay in review until you apply or publish them.
        </p>

        <label className="mt-5 flex flex-col gap-2 text-sm font-semibold">
          Selected item
          <select
            className="matchday-input"
            value={selectedProduct?.id ?? ""}
            onChange={(event) => {
              const nextProduct = products.find(
                (product) => product.id === event.target.value,
              );
              setSelectedProductId(event.target.value);
              if (nextProduct) {
                setProductDraft(productToDraft(nextProduct));
              }
            }}
          >
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-4 grid gap-3">
          <TextInput
            label="Product name"
            value={productDraft.name}
            onChange={(name) => setProductDraft({ ...productDraft, name })}
          />
          <NumberInput
            label="Price £"
            min={0}
            value={productDraft.pricePounds}
            onChange={(pricePounds) =>
              setProductDraft({ ...productDraft, pricePounds })
            }
          />
          <label className="flex flex-col gap-2 text-sm font-semibold">
            Product story
            <textarea
              className="matchday-input min-h-28"
              value={productDraft.story}
              onChange={(event) =>
                setProductDraft({ ...productDraft, story: event.target.value })
              }
            />
          </label>
          <TextInput
            label="Image alt text"
            value={productDraft.imageAlt}
            onChange={(imageAlt) =>
              setProductDraft({ ...productDraft, imageAlt })
            }
          />
          <div className="grid grid-cols-3 gap-2">
            <button
              className="matchday-button-primary px-3 py-2 text-sm"
              disabled={!canMutate}
              type="button"
              onClick={createProduct}
            >
              Create shop item
            </button>
            <button
              className="rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
              disabled={!canMutate || !selectedProduct?.tenantId}
              type="button"
              onClick={updateProduct}
            >
              Update shop item
            </button>
            <button
              className="rounded-full border border-red-200 px-3 py-2 text-sm font-bold text-red-700"
              disabled={!canMutate || !selectedProduct?.tenantId}
              type="button"
              onClick={deleteProduct}
            >
              Delete shop item
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-2">
          {products.slice(0, 6).map((product) => (
            <button
              className={`rounded-md border p-3 text-left text-sm ${
                selectedProduct?.id === product.id
                  ? "border-slate-800 bg-slate-100"
                  : "border-slate-200 bg-white"
              }`}
              key={product.id}
              type="button"
              onClick={() => {
                setSelectedProductId(product.id);
                setProductDraft(productToDraft(product));
              }}
            >
              <span className="font-black">{product.name}</span>
              <span className="ml-2 text-xs uppercase text-slate-500">
                {product.tenantId ? "Merchant item" : "Seed catalog"}
              </span>
              <span className="mt-1 block text-slate-600">{product.story}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="space-y-4">
        {workspaceMessage ? (
          <p className="rounded-md border border-slate-200 bg-white p-3 text-sm font-semibold text-slate-700">
            {workspaceMessage}
          </p>
        ) : null}
        {workflowResult?.productUpdates[0] ? (
          <section className="rounded-md border border-slate-200 bg-white p-4">
            <p className="matchday-section-kicker">AI product draft</p>
            <h3 className="mt-2 text-lg font-black">
              {workflowResult.productUpdates[0].headline}
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {workflowResult.productUpdates[0].storefrontCopy}
            </p>
            <button
              className="matchday-button-primary mt-3 px-4 py-2 text-sm"
              type="button"
              onClick={applyProductUpdate}
            >
              Apply product copy to form
            </button>
          </section>
        ) : null}
        <MerchantAiWorkspace
          aiEnrichmentActions={aiEnrichmentActions}
          eventSuggestions={eventSuggestions}
          fanMomentApprovals={fanMomentApprovals}
          inventoryActions={inventoryActions}
          merchantName={signedInUser.tenantName}
          technicalProof={{
            events: workflowResult?.events.map((event) => event.label) ?? [
              "Ready to open a Codex merchant turn.",
            ],
            transport: workflowResult?.proof.transport ?? "stdio",
          }}
          turnStatus={turnStatus}
          onApplyEventSuggestion={applyMatchEventSuggestion}
          onApplyInventoryAction={(actionId) => {
            if (actionId === "create-product") void createProduct();
            if (actionId === "update-product") void updateProduct();
            if (actionId === "delete-product") void deleteProduct();
          }}
          onApprovalChange={(approvalId, approved) =>
            setApprovedFanMomentIds((current) =>
              approved
                ? [...current, approvalId]
                : current.filter((id) => id !== approvalId),
            )
          }
          onPublishApprovals={(approvalIds) => void publishApprovedFanMoments(approvalIds)}
          onRunAiEnrichment={() => void runWorkflow("product-metadata")}
          onSubmitTurn={(prompt) => void runWorkflow("product-metadata", prompt)}
        />
        <button
          className="matchday-button-secondary px-4 py-2 text-sm"
          type="button"
          onClick={onShowPreview}
        >
          Review fan storefront
        </button>
      </div>
    </div>
  );
}

function StorefrontPreview({
  activeCampaign,
  campaigns,
  tenantName,
}: {
  activeCampaign: Campaign | undefined;
  campaigns: Campaign[];
  tenantName: string;
}) {
  return (
    <section className="matchday-panel-light p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold">Storefront preview</h2>
        <span className="rounded-full bg-[#124734]/10 px-3 py-1 text-xs font-bold text-[#124734]">
          {campaigns.length} saved
        </span>
      </div>

      {activeCampaign ? (
        <div className="mt-5 overflow-hidden rounded-lg border border-slate-950/10">
          <div className="bg-[#d71920] px-5 py-8 text-white">
            <p className="text-sm font-bold uppercase tracking-[0.16em]">
              Storefront preview: {activeCampaign.match}
            </p>
            <h3 className="mt-3 text-3xl font-black">
              {activeCampaign.discountPercent}% off {activeCampaign.featuredProduct}
            </h3>
            <p className="mt-3 text-white/80">
              Spend {formatMinorUnits(activeCampaign.minimumBasketValueMinor)} after
              final whistle to trigger this campaign.
            </p>
          </div>
          <div className="grid gap-4 bg-white p-5 sm:grid-cols-3">
            <Metric label="Campaign" value={activeCampaign.name} />
            <Metric label="Required result" value={resultLabel(activeCampaign.requiredResult)} />
            <Metric label="Tenant" value={tenantName} />
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600">
          Create a campaign to light up the storefront preview.
        </div>
      )}
    </section>
  );
}

function CampaignBuilder({
  campaignForm,
  campaignStatusMessage,
  canMutate,
  editingCampaignName,
  isEditing,
  products,
  targetMatches,
  teams,
  onCampaignFormChange,
  onSaveCampaign,
  onTargetMatchChange,
  onTargetTeamChange,
}: {
  campaignForm: typeof defaultCampaignForm;
  campaignStatusMessage: string;
  canMutate: boolean;
  editingCampaignName: string | null;
  isEditing: boolean;
  products: ReturnType<typeof listProducts>;
  targetMatches: readonly TournamentMatch[];
  teams: ReturnType<typeof listTeams>;
  onCampaignFormChange: (form: typeof defaultCampaignForm) => void;
  onSaveCampaign: () => void;
  onTargetMatchChange: (targetMatchId: string) => void;
  onTargetTeamChange: (targetTeamCode: string) => void;
}) {
  const selectedCoverage = campaignForm.targetMatchId
    ? getLiveCoverageForMatch(campaignForm.targetMatchId)
    : null;
  const selectedLiveHref = campaignForm.targetMatchId
    ? getLiveRouteForMatch(campaignForm.targetMatchId, "merchant")
    : null;

  return (
    <section className="matchday-panel-light p-5">
      <h2 className="text-lg font-bold">Campaign builder</h2>
      {canMutate ? (
        <div className="mt-4 space-y-4">
          {isEditing ? (
            <p className="rounded-md border border-[var(--matchday-accent,#124734)]/20 bg-[var(--matchday-badge-bg,#e8f1ec)] p-3 text-sm font-bold text-[var(--matchday-badge-text,#124734)]">
              Editing {editingCampaignName ?? campaignForm.name}
            </p>
          ) : null}
          {campaignStatusMessage ? (
            <p className="rounded-md border border-green-200 bg-green-50 p-3 text-sm font-bold text-green-800">
              {campaignStatusMessage}
            </p>
          ) : null}
          <TextInput
            label="Campaign name"
            value={campaignForm.name}
            onChange={(name) => onCampaignFormChange({ ...campaignForm, name })}
          />
          <label className="flex flex-col gap-2 text-sm font-semibold">
            Target team
            <select
              className="matchday-input"
              value={campaignForm.targetTeamCode}
              onChange={(event) => onTargetTeamChange(event.target.value)}
            >
              <option value="">All teams</option>
              {teams.map((team) => (
                <option key={team.code} value={team.code}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-semibold">
            Target match
            <select
              className="matchday-input"
              value={campaignForm.targetMatchId}
              onChange={(event) => onTargetMatchChange(event.target.value)}
            >
              <option value="">All matches</option>
              {targetMatches.map((match) => (
                <option key={match.id} value={match.id}>
                  {formatMatchOption(match)}
                </option>
              ))}
            </select>
          </label>
          {selectedLiveHref && selectedCoverage ? (
            <Link
              className="matchday-button-secondary w-fit px-4 py-2 text-sm"
              href={selectedLiveHref}
            >
              Open {selectedCoverage.label} live intelligence
            </Link>
          ) : campaignForm.targetMatchId ? (
            <p className="rounded-2xl border border-[#12130f]/14 px-3 py-2 text-sm font-bold text-slate-500">
              No live coverage
            </p>
          ) : null}
          <label className="flex flex-col gap-2 text-sm font-semibold">
            Featured product
            <select
              className="matchday-input"
              value={campaignForm.featuredProduct}
              onChange={(event) =>
                onCampaignFormChange({
                  ...campaignForm,
                  featuredProduct: event.target.value,
                })
              }
            >
              {products.map((product) => (
                <option key={product.id} value={product.name}>
                  {product.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <NumberInput
              label="Discount %"
              min={1}
              value={campaignForm.discountPercent}
              onChange={(discountPercent) =>
                onCampaignFormChange({ ...campaignForm, discountPercent })
              }
            />
            <NumberInput
              label="Basket £"
              min={1}
              value={campaignForm.minimumBasketValuePounds}
              onChange={(minimumBasketValuePounds) =>
                onCampaignFormChange({
                  ...campaignForm,
                  minimumBasketValuePounds,
                })
              }
            />
          </div>
          <label className="flex flex-col gap-2 text-sm font-semibold">
            Required result
            <select
              className="matchday-input"
              value={campaignForm.requiredResult}
              onChange={(event) =>
                onCampaignFormChange({
                  ...campaignForm,
                  requiredResult: event.target.value as MatchResult,
                })
              }
            >
              <option value="win">Win</option>
              <option value="loss">Loss</option>
              <option value="draw">Draw</option>
            </select>
          </label>
          <TextInput
            label="Final whistle time"
            type="datetime-local"
            value={campaignForm.finalWhistleAt}
            onChange={(finalWhistleAt) =>
              onCampaignFormChange({ ...campaignForm, finalWhistleAt })
            }
          />
          <button
            className="matchday-button-primary w-full px-4 py-3 text-sm"
            type="button"
            onClick={onSaveCampaign}
          >
            {isEditing ? "Update storefront rule" : "Save campaign to storefront rules"}
          </button>
          <p className="text-xs leading-5 text-slate-500">
            Campaign targets stay optional. Selected teams and matches are
            validated against local fixture data before the server saves.
          </p>
        </div>
      ) : (
        <p className="mt-4 matchday-tile-light p-4 text-sm leading-6 text-slate-600">
          Read-only access keeps viewers close to the plan without giving them
          mutation rights.
        </p>
      )}
    </section>
  );
}

function PromotionSimulator({
  basketValuePounds,
  promotionEligibility,
  simulatedFinalWhistleAt,
  simulatedResult,
  onBasketValueChange,
  onSimulatedFinalWhistleChange,
  onSimulatedResultChange,
}: {
  basketValuePounds: number;
  promotionEligibility: ReturnType<typeof evaluatePromotionEligibility> | null;
  simulatedFinalWhistleAt: string;
  simulatedResult: MatchResult;
  onBasketValueChange: (value: number) => void;
  onSimulatedFinalWhistleChange: (value: string) => void;
  onSimulatedResultChange: (value: MatchResult) => void;
}) {
  return (
    <section className="matchday-panel-light p-5">
      <h2 className="text-lg font-bold">Promotion simulator</h2>
      <NumberInput
        label="Basket value"
        min={0}
        value={basketValuePounds}
        onChange={onBasketValueChange}
      />
      <label className="mt-4 flex flex-col gap-2 text-sm font-semibold">
        Simulated result
        <select
          className="matchday-input"
          value={simulatedResult}
          onChange={(event) => onSimulatedResultChange(event.target.value as MatchResult)}
        >
          <option value="win">Win</option>
          <option value="loss">Loss</option>
          <option value="draw">Draw</option>
        </select>
      </label>
      <TextInput
        label="Simulated final whistle"
        type="datetime-local"
        value={simulatedFinalWhistleAt}
        onChange={onSimulatedFinalWhistleChange}
      />
      <div
        className={`mt-4 rounded-2xl p-4 text-sm font-semibold ${
          promotionEligibility?.eligible
            ? "bg-[#124734]/10 text-[#124734]"
            : "bg-[#d71920]/10 text-[#9f1116]"
        }`}
      >
        {promotionEligibility?.message ?? "No active campaign to simulate yet."}
      </div>
    </section>
  );
}

function OfferScoutPanel({
  onApplySuggestion,
  suggestions,
}: {
  onApplySuggestion: (suggestion: PromotionSuggestion) => void;
  suggestions: PromotionSuggestion[];
}) {
  return (
    <section className="matchday-panel-light p-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">Offer Scout</h2>
          <p className="mt-1 text-sm text-slate-600">
            Deterministic promo options from the selected local fixture.
          </p>
        </div>
        <span className="rounded-full bg-[var(--matchday-badge-bg,#e8f1ec)] px-3 py-1 text-xs font-bold uppercase text-[var(--matchday-badge-text,#124734)]">
          Local data
        </span>
      </div>

      {suggestions.length > 0 ? (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {suggestions.map((suggestion) => (
            <article
              className="matchday-tile-light p-4"
              key={suggestion.label}
            >
              <h3 className="font-bold">{suggestion.label}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {suggestion.discountPercent}% off after{" "}
                {resultLabel(suggestion.requiredResult)} with a basket from{" "}
                {formatMinorUnits(suggestion.minimumBasketValueMinor)}.
              </p>
              {suggestion.scoreSummary ? (
                <p className="mt-3 rounded-2xl bg-white p-3 text-xs font-bold uppercase tracking-[0.08em] text-[var(--matchday-accent,#124734)]">
                  {suggestion.scoreSummary}
                </p>
              ) : null}
              <button
                className="matchday-button-primary mt-4 px-4 py-2 text-sm"
                type="button"
                onClick={() => onApplySuggestion(suggestion)}
              >
                Apply suggestion
              </button>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-4 rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
          Choose a target team and match to generate local fixture-based promo
          options.
        </p>
      )}
    </section>
  );
}

type StudioRunResult = CodexStudioResult & {
  events: CodexAppServerEvent[];
  proof: {
    artifactSource?: "codex-json" | "deterministic-fallback";
    contextSummary: string;
    fallbackReason?: string;
    merchantNote?: string;
    protocolSteps: string[];
    responseExcerpt: string;
    threadId: string;
    transport: "stdio";
  };
  source: "app-server" | "fallback";
  threadId: string;
};

function CodexMatchdayStudio({
  approvedInsightKeys,
  campaignForm,
  canMutate,
  insights,
  studioResult,
  tenantName,
  onApprovedInsightKeysChange,
  onApplyCampaignSuggestion,
  onInsightsChange,
  onPreviewImpact,
  onStudioResultChange,
}: {
  approvedInsightKeys: string[];
  campaignForm: typeof defaultCampaignForm;
  canMutate: boolean;
  insights: MatchdayInsight[];
  studioResult: StudioRunResult | null;
  tenantName: string;
  onApprovedInsightKeysChange: (keys: string[]) => void;
  onApplyCampaignSuggestion: (suggestion: CodexStudioCampaignSuggestion) => void;
  onInsightsChange: (insights: MatchdayInsight[]) => void;
  onPreviewImpact: () => void;
  onStudioResultChange: (result: StudioRunResult) => void;
}) {
  const [activeMode, setActiveMode] = useState<CodexStudioMode>("tactician");
  const [isRunning, setIsRunning] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [merchantBrief, setMerchantBrief] = useState(
    getDefaultMerchantBrief("tactician", campaignForm),
  );
  const [publishedInsightKeys, setPublishedInsightKeys] = useState<string[]>([]);
  const [studioMessage, setStudioMessage] = useState("");
  const approvedInsights = useMemo(
    () =>
      (studioResult?.insights ?? []).filter((insight) =>
        approvedInsightKeys.includes(getInsightReviewKey(insight)),
      ),
    [approvedInsightKeys, studioResult],
  );

  async function runStudio(mode: CodexStudioMode = activeMode) {
    setActiveMode(mode);
    onApprovedInsightKeysChange([]);
    setPublishedInsightKeys([]);
    setIsRunning(true);
    setStudioMessage("");

    try {
      const response = await fetch("/api/codex/studio/run", {
        body: JSON.stringify({
          basketValueMinor: poundsToMinor(campaignForm.minimumBasketValuePounds),
          featuredProduct: campaignForm.featuredProduct,
          finalWhistleAt: campaignForm.finalWhistleAt,
          merchantBrief,
          mode,
          requiredResult: campaignForm.requiredResult,
          targetMatchId: campaignForm.targetMatchId || null,
          targetTeamCode: campaignForm.targetTeamCode || null,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json()) as {
        message?: string;
        result?: StudioRunResult;
      };

      if (!response.ok || !payload.result) {
        throw new Error(payload.message ?? "Codex Studio run failed.");
      }

      onStudioResultChange(payload.result);
      setStudioMessage(
        payload.result.source === "app-server"
          ? "Codex-powered turn complete."
          : "Merchant drafts ready for review.",
      );
    } catch (error) {
      setStudioMessage(
        error instanceof Error ? error.message : "Codex Studio run failed.",
      );
    } finally {
      setIsRunning(false);
    }
  }

  function selectMode(mode: CodexStudioMode) {
    setActiveMode(mode);
    setMerchantBrief(getDefaultMerchantBrief(mode, campaignForm));
  }

  async function publishInsights() {
    if (!approvedInsights.length) {
      return;
    }

    setIsPublishing(true);
    setStudioMessage("");

    try {
      const insightsToPublish = approvedInsights.map((insight) => ({
        ...insight,
        status: "published" as const,
        targetMatchId: insight.targetMatchId ?? campaignForm.targetMatchId,
        targetTeamCode:
          insight.targetTeamCode ??
          ((campaignForm.targetTeamCode || null) as TeamCode | null),
      }));
      const response = await fetch("/api/codex/insights", {
        body: JSON.stringify({ insights: insightsToPublish }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json()) as {
        insights?: MatchdayInsight[];
        message?: string;
      };

      if (!response.ok || !payload.insights) {
        throw new Error(payload.message ?? "Insight publish failed.");
      }

      onInsightsChange(payload.insights);
      setPublishedInsightKeys(approvedInsights.map(getInsightReviewKey));
      setStudioMessage(
        `Published ${approvedInsights.length} storefront ${
          approvedInsights.length === 1 ? "card" : "cards"
        } for ${selectedMatchLabel}.`,
      );
    } catch (error) {
      setStudioMessage(
        error instanceof Error ? error.message : "Insight publish failed.",
      );
    } finally {
      setIsPublishing(false);
    }
  }

  function toggleInsightApproval(insight: MatchdayInsightInput) {
    const key = getInsightReviewKey(insight);
    onApprovedInsightKeysChange(
      approvedInsightKeys.includes(key)
        ? approvedInsightKeys.filter((currentKey) => currentKey !== key)
        : [...approvedInsightKeys, key],
    );
  }

  const lastEvents = studioResult?.events.slice(-5) ?? [];
  const selectedTeamLabel = campaignForm.targetTeamCode || "all teams";
  const selectedMatchLabel = campaignForm.match || "selected fixture";
  const suggestedCampaign = studioResult?.campaignSuggestion;
  const totalGeneratedCards = studioResult?.insights.length ?? 0;
  const hasPublishedCurrentSelection =
    approvedInsights.length > 0 &&
    approvedInsights.every((insight) =>
      publishedInsightKeys.includes(getInsightReviewKey(insight)),
    );

  return (
    <section className="matchday-panel-light overflow-hidden p-0">
      <div className="border-b border-slate-950/10 bg-[var(--matchday-surface,#f6f8f5)] p-5 text-slate-950">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--matchday-badge-text,#124734)]">
              Powered by Codex
            </p>
            <h2 className="mt-2 text-xl font-black">
              {tenantName}: {selectedMatchLabel} plan
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">
              Work with Codex like a matchday trading partner: pressure-test the
              current offer, approve storefront-ready cards, and push the result
              into the live preview when you are happy.
            </p>
          </div>
          <Badge color={studioResult?.source === "app-server" ? "success" : "info"} pill>
            {studioResult ? "Draft ready" : "Ready"}
          </Badge>
        </div>
      </div>

      <div className="grid gap-5 bg-white p-5 text-slate-950 xl:grid-cols-[340px_1fr]">
        <aside className="grid gap-3 self-start">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              Focus
            </p>
            <p className="mt-2 text-sm font-black">{selectedMatchLabel}</p>
            <p className="mt-1 text-sm text-slate-600">
              {campaignForm.featuredProduct} · {formatMinorUnits(poundsToMinor(campaignForm.minimumBasketValuePounds))} basket · {resultLabel(campaignForm.requiredResult)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {studioModes.map((mode) => (
              <button
                aria-label={`Select ${mode.label}`}
                className={`rounded-md border p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-[var(--matchday-accent,#124734)] ${
                  activeMode === mode.mode
                    ? "border-[var(--matchday-accent,#124734)] bg-[var(--matchday-badge-bg,#e8f1ec)]"
                    : "border-slate-200 bg-white hover:border-[var(--matchday-accent,#124734)]/40"
                }`}
                disabled={!canMutate || isRunning}
                key={mode.mode}
                type="button"
                onClick={() => selectMode(mode.mode)}
              >
                <span className="block text-sm font-black">{mode.label}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  {mode.description}
                </span>
              </button>
            ))}
          </div>

          <label
            className="rounded-md border border-slate-200 bg-[var(--matchday-surface,#f6f8f5)] p-4 text-sm font-bold text-slate-800"
            htmlFor="merchant-brief"
          >
            What should Codex pressure-test?
            <textarea
              className="mt-2 min-h-32 w-full resize-y rounded-md border border-slate-200 bg-white p-3 text-sm font-medium leading-6 text-slate-800 outline-none transition focus:border-[var(--matchday-accent,#124734)] focus:ring-2 focus:ring-[var(--matchday-accent,#124734)]/20"
              disabled={!canMutate || isRunning}
              id="merchant-brief"
              value={merchantBrief}
              onChange={(event) => setMerchantBrief(event.target.value)}
            />
          </label>
          <Button
            block
            color="primary"
            disabled={!canMutate || isRunning}
            loading={isRunning}
            type="button"
            onClick={() => runStudio(activeMode)}
          >
            Ask Codex for a merchant plan
          </Button>
        </aside>

        <div className="space-y-4">
          {studioMessage ? (
            <p className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700">
              {studioMessage}
            </p>
          ) : null}

          <div className="codex-turn-panel">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="codex-turn-panel__kicker">
                  Live turn
                </p>
                <h3 className="mt-2 text-lg font-black">
                  {isRunning
                    ? "Codex is building the plan..."
                    : studioResult
                      ? "Ready for merchant action"
                      : "Select a mode and brief Codex"}
                </h3>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-white/72">
                  {isRunning
                    ? "Reading the selected team, fixture, product, basket threshold, and your brief."
                    : studioResult?.proof.merchantNote ??
                      "Codex will return a practical campaign draft and approval-ready storefront cards."}
                </p>
                {studioResult ? (
                  <p className="codex-turn-panel__summary">
                    Codex generated 1 campaign draft and {totalGeneratedCards}{" "}
                    storefront {totalGeneratedCards === 1 ? "card" : "cards"}.
                    Apply the draft, approve cards below, then publish them to
                    Matchday Intel.
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge color={studioResult?.proof.artifactSource === "codex-json" ? "success" : "info"} pill>
                  {studioResult?.proof.artifactSource === "codex-json"
                    ? "Generated by Codex"
                    : studioResult
                      ? "Drafted for review"
                      : "Awaiting brief"}
                </Badge>
                <Badge color="info" pill>
                  {approvedInsights.length}/{studioResult?.insights.length ?? 0} approved
                </Badge>
              </div>
            </div>
            <ol className="mt-4 grid gap-2 md:grid-cols-3">
              {(isRunning
                ? [
                    "Brief received",
                    "Codex thinking",
                    "Drafts incoming",
                  ]
                : lastEvents.length
                  ? lastEvents.map((event) => event.label)
                  : [
                      "Choose a Studio mode",
                      "Edit the brief",
                      "Ask Codex for a plan",
                    ]
              ).map((label, index) => (
                <li
                  className="codex-turn-step"
                  key={`${label}-${index}`}
                >
                  <span className="codex-turn-step__number">
                    {index + 1}
                  </span>
                  {label}
                </li>
              ))}
            </ol>
          </div>

          <div className="grid gap-3 lg:grid-cols-[0.9fr_1.1fr]">
            {studioResult ? (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                  Campaign draft
                </p>
                <h3 className="mt-2 text-lg font-black">
                  {studioResult.campaignSuggestion.name}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Codex has prepared an editable campaign. Open it in Campaigns,
                  change anything you need, then save it to the storefront rules.
                </p>
                <div className="mt-4 grid gap-2 rounded-md border border-slate-200 bg-white p-3 text-sm">
                  <CampaignDiffRow
                    label="Discount"
                    current={`${campaignForm.discountPercent}%`}
                    suggested={`${suggestedCampaign?.discountPercent ?? campaignForm.discountPercent}%`}
                  />
                  <CampaignDiffRow
                    label="Basket"
                    current={formatMinorUnits(
                      poundsToMinor(campaignForm.minimumBasketValuePounds),
                    )}
                    suggested={formatMinorUnits(
                      suggestedCampaign?.minimumBasketValueMinor ??
                        poundsToMinor(campaignForm.minimumBasketValuePounds),
                    )}
                  />
                  <CampaignDiffRow
                    label="Product"
                    current={campaignForm.featuredProduct}
                    suggested={
                      suggestedCampaign?.featuredProduct ??
                      campaignForm.featuredProduct
                    }
                  />
                  <CampaignDiffRow
                    label="Trigger"
                    current={resultLabel(campaignForm.requiredResult)}
                    suggested={resultLabel(
                      suggestedCampaign?.requiredResult ??
                        campaignForm.requiredResult,
                    )}
                  />
                </div>
                <div className="mt-4 grid gap-2">
                  <button
                    className="matchday-button-primary px-4 py-3 text-sm"
                    type="button"
                    onClick={() =>
                      onApplyCampaignSuggestion(studioResult.campaignSuggestion)
                    }
                  >
                    Edit this campaign in Campaigns
                  </button>
                  <button
                    className="matchday-button-secondary px-4 py-3 text-sm"
                    type="button"
                    onClick={onPreviewImpact}
                  >
                    Preview storefront impact
                  </button>
                </div>
              </div>
            ) : (
              <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-5 text-sm leading-6 text-slate-600">
                Codex will return a campaign draft and storefront insight cards
                for the selected team. Nothing changes until you apply or
                publish.
              </p>
            )}

            <div className="rounded-md border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                What Codex used
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-700">
                {selectedTeamLabel} · {selectedMatchLabel} ·{" "}
                {campaignForm.featuredProduct} ·{" "}
                {formatMinorUnits(poundsToMinor(campaignForm.minimumBasketValuePounds))} basket ·{" "}
                {resultLabel(campaignForm.requiredResult)}
              </p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
                Uses local fixture data only. You approve every fan-facing card.
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {(studioResult?.insights ?? []).map((insight) => (
              <InsightReviewCard
                approved={approvedInsightKeys.includes(getInsightReviewKey(insight))}
                insight={insight}
                key={`${insight.category}-${insight.title}`}
                onToggle={() => toggleInsightApproval(insight)}
              />
            ))}
          </div>

          {studioResult ? (
            <div className="sticky bottom-4 z-10 rounded-md border border-slate-200 bg-white/95 p-4 shadow-xl shadow-slate-950/10 backdrop-blur">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                    Publish approved cards
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-700">
                    {approvedInsights.length > 0
                      ? `${approvedInsights.length} card ${
                          approvedInsights.length === 1 ? "is" : "are"
                        } approved for ${selectedMatchLabel} and will appear in storefront Matchday Intel.`
                      : "Approve one or more storefront preview cards above to make this publishable."}
                  </p>
                  {hasPublishedCurrentSelection ? (
                    <p className="mt-2 rounded-md border border-green-200 bg-green-50 p-3 text-sm font-bold text-green-800">
                      Published {approvedInsights.length} storefront{" "}
                      {approvedInsights.length === 1 ? "card" : "cards"} to
                      Matchday Intel.
                    </p>
                  ) : null}
                </div>
                <button
                  className="matchday-button-primary px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-45 lg:min-w-72"
                  disabled={
                    isPublishing ||
                    approvedInsights.length === 0 ||
                    hasPublishedCurrentSelection
                  }
                  type="button"
                  onClick={publishInsights}
                >
                  {isPublishing
                    ? "Publishing..."
                    : hasPublishedCurrentSelection
                      ? "Published to storefront"
                      : approvedInsights.length > 0
                        ? `Publish ${approvedInsights.length} approved ${
                            approvedInsights.length === 1 ? "card" : "cards"
                          } to storefront`
                        : "Approve a card to publish"}
                </button>
              </div>
            </div>
          ) : null}

          {studioResult && studioResult.insights.length === 0 ? (
            <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-5 text-sm leading-6 text-slate-600">
              Codex did not return storefront cards for this run. Try a more
              specific merchant brief or switch Studio mode.
            </p>
          ) : null}

          <details className="rounded-md border border-slate-200 bg-slate-50 p-4">
            <summary className="cursor-pointer text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              Technical proof
            </summary>
            <div className="mt-4 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
              <ol className="space-y-2 text-sm text-slate-700">
                {(studioResult?.events ?? [
                  {
                    label: `${insights.length} approved insights available.`,
                    tone: "active" as const,
                  },
                ]).map((event) => (
                  <li className="flex gap-2" key={event.label}>
                    <span className="mt-2 h-2 w-2 rounded-full bg-[var(--matchday-accent,#124734)]" />
                    <span>{event.label}</span>
                  </li>
                ))}
              </ol>
              {studioResult ? (
                <div className="text-sm leading-6 text-slate-700">
                  <Metric label="Transport" value={studioResult.proof.transport} />
                  <Metric label="Thread" value={studioResult.proof.threadId} />
                  <p className="mt-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                    Protocol
                  </p>
                  <p>{studioResult.proof.protocolSteps.join(" -> ")}</p>
                </div>
              ) : null}
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}

function InsightReviewCard({
  approved,
  insight,
  onToggle,
}: {
  approved: boolean;
  insight: MatchdayInsightInput;
  onToggle: () => void;
}) {
  return (
    <article
      className={`rounded-md border p-4 transition ${
        approved
          ? "border-[var(--matchday-accent,#124734)] bg-[var(--matchday-badge-bg,#e8f1ec)]"
          : "border-slate-200 bg-slate-50"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <Badge color="info" pill>
          {getStudioModeLabel(insight.category)}
        </Badge>
        <button
          aria-pressed={approved}
          className={`rounded-full px-4 py-2 text-xs font-black uppercase tracking-[0.08em] transition focus:outline-none focus:ring-2 focus:ring-[var(--matchday-accent,#124734)] focus:ring-offset-2 ${
            approved
              ? "bg-[var(--matchday-accent,#124734)] text-white"
              : "border border-slate-300 bg-white text-slate-800 hover:border-[var(--matchday-accent,#124734)]"
          }`}
          type="button"
          onClick={onToggle}
        >
          {approved ? "Approved for storefront" : "Approve this card"}
        </button>
      </div>
      <h3 className="mt-3 text-base font-black">{insight.title}</h3>
      <div className="mt-3 rounded-md border border-slate-950/10 bg-white p-4 shadow-sm">
        <p className="text-xs font-black uppercase tracking-[0.12em] text-[var(--matchday-accent,#124734)]">
          Storefront preview
        </p>
        <h4 className="mt-2 text-lg font-black text-slate-950">{insight.title}</h4>
        <p className="mt-2 text-sm leading-6 text-slate-700">{insight.body}</p>
      </div>
      <div className="mt-3 rounded-md border border-slate-200 bg-white p-3">
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-500">
          Why Codex recommends it
        </p>
        <p className="mt-1 text-sm leading-6 text-slate-700">{insight.summary}</p>
      </div>
      <div className="mt-3 rounded-md border border-slate-200 bg-white p-3">
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--matchday-accent,#124734)]">
          Publish destination
        </p>
        <p className="mt-1 text-sm font-semibold text-slate-700">
          Storefront Matchday Intel
        </p>
      </div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
        {insight.citations.join(" · ") || "Merchant approved"}
      </p>
    </article>
  );
}

function CampaignDiffRow({
  current,
  label,
  suggested,
}: {
  current: string;
  label: string;
  suggested: string;
}) {
  return (
    <div className="grid grid-cols-[90px_1fr] gap-3 rounded-md bg-slate-50 px-3 py-2 sm:grid-cols-[90px_1fr_1fr]">
      <span className="text-xs font-bold uppercase tracking-[0.1em] text-slate-500">
        {label}
      </span>
      <span className="text-slate-500 line-through decoration-slate-300">
        {current}
      </span>
      <span className="font-bold text-slate-950">{suggested}</span>
    </div>
  );
}

function SavedCampaigns({
  campaigns,
  onLoadCampaignDraft,
  tenantName,
}: {
  campaigns: Campaign[];
  onLoadCampaignDraft: (campaign: Campaign) => void;
  tenantName: string;
}) {
  return (
    <section className="matchday-panel-light p-5">
      <h2 className="text-lg font-bold">Saved campaigns</h2>
      <div className="mt-4 grid gap-3">
        {campaigns.length > 0 ? (
          campaigns.map((campaign) => (
            <article className="matchday-tile-light p-4" key={campaign.id}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-bold">{campaign.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {campaign.match} · {campaign.featuredProduct}
                  </p>
                  <p className="mt-1 text-xs font-semibold uppercase text-slate-500">
                    {campaign.targetTeamCode ?? "All teams"} ·{" "}
                    {campaign.targetMatchId ?? "All matches"}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase text-slate-700">
                  {campaign.status}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
                  type="button"
                  onClick={() => onLoadCampaignDraft(campaign)}
                >
                  Edit campaign
                </button>
                <p className="text-xs font-semibold text-slate-500">
                  Load this rule into the builder, edit the fields, then update
                  the storefront rule.
                </p>
              </div>
            </article>
          ))
        ) : (
          <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            No campaigns saved for {tenantName}.
          </p>
        )}
      </div>
    </section>
  );
}

function getFallbackTenantProducts(): TenantProduct[] {
  return listProducts().map((product) => ({
    ...product,
    tenantId: null,
    createdByUserId: null,
    createdAt: null,
    updatedAt: null,
  }));
}

function productToDraft(product: TenantProduct): ProductDraft {
  return {
    accentColor: product.accentColor,
    category: product.category,
    collection: product.collection,
    imageAlt: product.imageAlt,
    imageKind: product.imageKind,
    imageSrc: product.imageSrc,
    name: product.name,
    pricePounds: product.priceMinor / 100,
    story: product.story,
    teamCode: product.teamCode,
  };
}

function productDraftToPayload(productDraft: ProductDraft) {
  return {
    accentColor: productDraft.accentColor,
    category: productDraft.category,
    collection: productDraft.collection,
    currency: "GBP",
    imageAlt: productDraft.imageAlt,
    imageKind: productDraft.imageKind,
    imageSrc: productDraft.imageSrc,
    name: productDraft.name,
    priceMinor: poundsToMinor(productDraft.pricePounds),
    story: productDraft.story,
    teamCode: productDraft.teamCode,
  };
}

function getFanMomentKey(moment: FanMomentCard) {
  return `${moment.targetMatchId}-${moment.title}`;
}

function TextInput({
  label,
  onChange,
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  type?: string;
  value: string;
}) {
  return (
    <label className="flex flex-col gap-2 text-sm font-semibold">
      {label}
      <input
        className="matchday-input"
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function NumberInput({
  label,
  min,
  onChange,
  value,
}: {
  label: string;
  min: number;
  onChange: (value: number) => void;
  value: number;
}) {
  return (
    <label className="mt-4 flex flex-col gap-2 text-sm font-semibold">
      {label}
      <input
        className="matchday-input"
        min={min}
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
        {label}
      </p>
      <p className="mt-1 text-sm font-bold capitalize text-slate-950">{value}</p>
    </div>
  );
}

function poundsToMinor(amount: number) {
  return Math.round(amount * 100);
}

function resultLabel(result: MatchResult) {
  if (result === "win") {
    return "win";
  }

  if (result === "loss") {
    return "loss";
  }

  return "draw";
}

function formatMatchLabel(match: TournamentMatch) {
  return `${match.homeTeamName} v ${match.awayTeamName}`;
}

function formatMatchOption(match: TournamentMatch) {
  return `M${match.matchNumber}: ${formatMatchLabel(match)}`;
}

function listTeamsByName() {
  return [...listTeams()].toSorted((first, second) =>
    first.name.localeCompare(second.name),
  );
}

function getStudioModeLabel(mode: CodexStudioMode) {
  return studioModes.find((studioMode) => studioMode.mode === mode)?.label ?? mode;
}

function getInsightReviewKey(insight: Pick<MatchdayInsightInput, "category" | "title">) {
  return `${insight.category}:${insight.title}`;
}

function getDefaultMerchantBrief(
  mode: CodexStudioMode,
  campaignForm: typeof defaultCampaignForm,
) {
  const team = campaignForm.targetTeamCode || "the selected team";
  const match = campaignForm.match || "the selected fixture";
  const product = campaignForm.featuredProduct;

  if (mode === "rivalry") {
    return `For ${team}, pressure-test a rivalry or storyline angle for ${match}. Give me storefront cards I can approve, and keep the campaign commercially useful for ${product}.`;
  }

  if (mode === "final-whistle") {
    return `For ${team}, turn the explicit final-whistle result into a practical post-match offer. Tell me what to apply to the campaign and what to publish for fans.`;
  }

  if (mode === "fan-pulse") {
    return `For ${team}, identify the fan mood we can safely use on the storefront for ${match}. Keep it useful, brand-safe, and approval-ready.`;
  }

  return `For ${team}, challenge the current campaign for ${match}. Give me one stronger offer angle and the storefront cards worth approving.`;
}
