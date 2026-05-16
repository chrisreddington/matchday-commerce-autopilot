"use client";

import { useMemo, useState } from "react";
import {
  Campaign,
  canCreateCampaign,
  createCampaign,
  evaluatePromotionEligibility,
  getTenantCampaignStorageKey,
  UserRole,
} from "@/lib/campaigns";

type DemoUser = {
  id: string;
  name: string;
  role: UserRole;
  tenantId: string;
  tenantName: string;
};

const demoUsers: DemoUser[] = [
  {
    id: "marta",
    name: "Marta, merchandiser",
    role: "merchandiser",
    tenantId: "england-retail",
    tenantName: "England Retail",
  },
  {
    id: "oliver",
    name: "Oliver, viewer",
    role: "viewer",
    tenantId: "england-retail",
    tenantName: "England Retail",
  },
  {
    id: "nina",
    name: "Nina, merchandiser",
    role: "merchandiser",
    tenantId: "argentina-retail",
    tenantName: "Argentina Retail",
  },
];

const defaultForm = {
  name: "England opener",
  match: "England v Brazil",
  featuredProduct: "Home shirt",
  discountPercent: 20,
  minimumBasketValue: 75,
};

function readCampaigns(tenantId: string): Campaign[] {
  if (typeof window === "undefined") {
    return [];
  }

  const storedCampaigns = window.localStorage.getItem(
    getTenantCampaignStorageKey(tenantId),
  );

  if (!storedCampaigns) {
    return [];
  }

  try {
    return JSON.parse(storedCampaigns) as Campaign[];
  } catch {
    return [];
  }
}

function saveCampaigns(tenantId: string, campaigns: Campaign[]) {
  window.localStorage.setItem(
    getTenantCampaignStorageKey(tenantId),
    JSON.stringify(campaigns),
  );
}

export default function MatchdayDashboard() {
  const [selectedUserId, setSelectedUserId] = useState(demoUsers[0].id);
  const [campaigns, setCampaigns] = useState<Campaign[]>(() =>
    readCampaigns(demoUsers[0].tenantId),
  );
  const [form, setForm] = useState(defaultForm);
  const [basketValue, setBasketValue] = useState(90);

  const signedInUser =
    demoUsers.find((user) => user.id === selectedUserId) ?? demoUsers[0];
  const activeCampaign = campaigns[0];
  const promotionEligibility = activeCampaign
    ? evaluatePromotionEligibility(activeCampaign, {
        basketValue,
        selectedProduct: activeCampaign.featuredProduct,
      })
    : null;
  const canMutate = canCreateCampaign(signedInUser);

  const deliverySteps = useMemo(
    () => [
      "Codex opens a branch for the campaign rules",
      "Tests prove role access and tenant scoping",
      "GitHub pull request previews storefront changes",
      "Merchandising approves the World Cup launch",
    ],
    [],
  );

  function updateTextField(
    field: "name" | "match" | "featuredProduct",
    value: string,
  ) {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  }

  function updateNumberField(
    field: "discountPercent" | "minimumBasketValue",
    value: string,
  ) {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: Number(value),
    }));
  }

  function handleCreateCampaign() {
    if (!canMutate) {
      return;
    }

    const campaign = createCampaign({
      ...form,
      tenantId: signedInUser.tenantId,
      createdByUserId: signedInUser.id,
    });
    const nextCampaigns = [campaign, ...campaigns];

    setCampaigns(nextCampaigns);
    saveCampaigns(signedInUser.tenantId, nextCampaigns);
  }

  function handleUserChange(userId: string) {
    const nextUser = demoUsers.find((user) => user.id === userId) ?? demoUsers[0];

    setSelectedUserId(nextUser.id);
    setCampaigns(readCampaigns(nextUser.tenantId));
  }

  return (
    <main className="min-h-screen bg-[#f7f3ea] text-slate-950">
      <section className="border-b border-slate-950/10 bg-[#124734] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#f4c542]">
              World Cup commerce control room
            </p>
            <h1 className="mt-3 text-4xl font-black tracking-normal sm:text-5xl">
              Matchday Commerce Autopilot
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/80">
              Create a campaign, persist it by tenant, preview storefront
              changes, and walk through the Codex to GitHub delivery story.
            </p>
          </div>

          <label className="flex w-full max-w-sm flex-col gap-2 text-sm font-semibold">
            Signed-in user
            <select
              className="rounded-md border border-white/20 bg-white px-3 py-3 text-slate-950 shadow-sm"
              value={selectedUserId}
              onChange={(event) => handleUserChange(event.target.value)}
            >
              {demoUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-[360px_1fr]">
        <aside className="space-y-6">
          <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">Access</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {signedInUser.tenantName} · {signedInUser.role}
                </p>
              </div>
              <span className="rounded-full bg-[#f4c542] px-3 py-1 text-xs font-bold uppercase text-slate-950">
                {canMutate ? "Can create" : "Read-only access"}
              </span>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Campaign storage is scoped to the active tenant so another tenant
              cannot see or change this matchday plan.
            </p>
          </section>

          <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Campaign builder</h2>
            {canMutate ? (
              <div className="mt-4 space-y-4">
                <label className="flex flex-col gap-2 text-sm font-semibold">
                  Campaign name
                  <input
                    className="rounded-md border border-slate-300 px-3 py-2"
                    value={form.name}
                    onChange={(event) =>
                      updateTextField("name", event.target.value)
                    }
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold">
                  Match
                  <input
                    className="rounded-md border border-slate-300 px-3 py-2"
                    value={form.match}
                    onChange={(event) =>
                      updateTextField("match", event.target.value)
                    }
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold">
                  Featured product
                  <input
                    className="rounded-md border border-slate-300 px-3 py-2"
                    value={form.featuredProduct}
                    onChange={(event) =>
                      updateTextField("featuredProduct", event.target.value)
                    }
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-2 text-sm font-semibold">
                    Discount %
                    <input
                      className="rounded-md border border-slate-300 px-3 py-2"
                      min={1}
                      type="number"
                      value={form.discountPercent}
                      onChange={(event) =>
                        updateNumberField("discountPercent", event.target.value)
                      }
                    />
                  </label>
                  <label className="flex flex-col gap-2 text-sm font-semibold">
                    Basket £
                    <input
                      className="rounded-md border border-slate-300 px-3 py-2"
                      min={1}
                      type="number"
                      value={form.minimumBasketValue}
                      onChange={(event) =>
                        updateNumberField(
                          "minimumBasketValue",
                          event.target.value,
                        )
                      }
                    />
                  </label>
                </div>
                <button
                  className="w-full rounded-md bg-[#d71920] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#b9151b]"
                  type="button"
                  onClick={handleCreateCampaign}
                >
                  Create campaign
                </button>
              </div>
            ) : (
              <p className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                Read-only access keeps viewers close to the plan without giving
                them mutation rights.
              </p>
            )}
          </section>
        </aside>

        <section className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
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
                      {activeCampaign.discountPercent}% off{" "}
                      {activeCampaign.featuredProduct}
                    </h3>
                    <p className="mt-3 text-white/80">
                      Spend £{activeCampaign.minimumBasketValue} before kick-off
                      to trigger this campaign.
                    </p>
                  </div>
                  <div className="grid gap-4 bg-white p-5 sm:grid-cols-3">
                    <Metric label="Campaign" value={activeCampaign.name} />
                    <Metric
                      label="Status"
                      value={activeCampaign.status.replaceAll("-", " ")}
                    />
                    <Metric label="Tenant" value={signedInUser.tenantName} />
                  </div>
                </div>
              ) : (
                <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600">
                  Create a campaign to light up the storefront preview.
                </div>
              )}
            </section>

            <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold">Promotion simulator</h2>
              <label className="mt-5 flex flex-col gap-2 text-sm font-semibold">
                Basket value
                <input
                  className="rounded-md border border-slate-300 px-3 py-2"
                  min={0}
                  type="number"
                  value={basketValue}
                  onChange={(event) => setBasketValue(Number(event.target.value))}
                />
              </label>
              <div
                className={`mt-4 rounded-md p-4 text-sm font-semibold ${
                  promotionEligibility?.eligible
                    ? "bg-[#124734]/10 text-[#124734]"
                    : "bg-[#d71920]/10 text-[#9f1116]"
                }`}
              >
                {promotionEligibility?.message ??
                  "No active campaign to simulate yet."}
              </div>
            </section>
          </div>

          <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Saved campaigns</h2>
            <div className="mt-4 grid gap-3">
              {campaigns.length > 0 ? (
                campaigns.map((campaign) => (
                  <article
                    className="rounded-md border border-slate-200 p-4"
                    key={campaign.id}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="font-bold">{campaign.name}</h3>
                        <p className="mt-1 text-sm text-slate-600">
                          {campaign.match} · {campaign.featuredProduct}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase text-slate-700">
                        {campaign.status}
                      </span>
                    </div>
                  </article>
                ))
              ) : (
                <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                  No campaigns saved for {signedInUser.tenantName}.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Codex + GitHub workflow</h2>
            <ol className="mt-4 grid gap-3 md:grid-cols-4">
              {deliverySteps.map((step, index) => (
                <li
                  className="rounded-md border border-slate-200 bg-slate-50 p-4 text-sm leading-6"
                  key={step}
                >
                  <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#124734] text-sm font-black text-white">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </section>
        </section>
      </div>
    </main>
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
