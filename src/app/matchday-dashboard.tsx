"use client";

import Link from "next/link";
import { FormEvent, useCallback, useMemo, useState } from "react";
import {
  Campaign,
  MatchResult,
  UserRole,
  canCreateCampaign,
  evaluatePromotionEligibility,
  formatMinorUnits,
} from "@/lib/campaigns";
import { listProducts } from "@/lib/products";
import {
  PromotionSuggestion,
  suggestPromotions,
} from "@/lib/promotion-suggestions";
import { TournamentMatch, listMatchesForTeam, listTeams } from "@/lib/tournament";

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
};

const defaultSignupForm = {
  name: "Marta",
  email: "marta@example.com",
  password: "matchday-demo",
  tenantName: "England Retail",
  role: "merchandiser" as UserRole,
};

const defaultLoginForm = {
  email: "marta@example.com",
  password: "matchday-demo",
};

const defaultCampaignForm = {
  name: "England opener",
  match: "England v Croatia",
  featuredProduct: "Home shirt",
  discountPercent: 20,
  minimumBasketValuePounds: 75,
  requiredResult: "home-win" as MatchResult,
  finalWhistleAt: "2026-06-17T21:50",
  targetTeamCode: "ENG",
  targetMatchId: "400021507",
};

export default function MatchdayDashboard({
  initialSession = { user: null, campaigns: [] },
}: {
  initialSession?: SessionPayload;
}) {
  const [signedInUser, setSignedInUser] = useState<PublicUser | null>(
    initialSession.user,
  );
  const [campaigns, setCampaigns] = useState<Campaign[]>(
    initialSession.campaigns,
  );
  const [signupForm, setSignupForm] = useState(defaultSignupForm);
  const [loginForm, setLoginForm] = useState(defaultLoginForm);
  const [campaignForm, setCampaignForm] = useState(defaultCampaignForm);
  const [basketValuePounds, setBasketValuePounds] = useState(90);
  const [simulatedResult, setSimulatedResult] = useState<MatchResult>("home-win");
  const [simulatedFinalWhistleAt, setSimulatedFinalWhistleAt] = useState(
    "2026-06-14T20:50",
  );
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

  const deliverySteps = useMemo(
    () => [
      "GitHub issues split auth, SQLite, campaign rules, and UI polish",
      "Codex opens a branch and uses TDD for each behavior change",
      "@codex review checks the PR before local gh-address-comments follow-up",
      "Codex automation can monitor CI, PR review, and demo readiness",
    ],
    [],
  );

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await authenticate("/api/auth/signup", signupForm);
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await authenticate("/api/auth/login", loginForm);
  }

  async function authenticate(url: string, body: unknown) {
    setErrorMessage("");
    try {
      const payload = await requestJson<SessionPayload>(url, {
        body: JSON.stringify(body),
        method: "POST",
      });

      setSignedInUser(payload.user);
      setCampaigns(payload.campaigns);
    } catch {
      // The alert is rendered from requestJson so the form stays in place.
    }
  }

  async function handleLogout() {
    const payload = await requestJson<SessionPayload>("/api/auth/logout", {
      method: "POST",
    });

    setSignedInUser(payload.user);
    setCampaigns(payload.campaigns);
  }

  async function handleCreateCampaign() {
    setErrorMessage("");
    try {
      const payload = await requestJson<{ campaigns: Campaign[] }>("/api/campaigns", {
        body: JSON.stringify({
          ...campaignForm,
          minimumBasketValueMinor: poundsToMinor(
            campaignForm.minimumBasketValuePounds,
          ),
        }),
        method: "POST",
      });

      setCampaigns(payload.campaigns);
      setSimulatedResult(campaignForm.requiredResult);
      setSimulatedFinalWhistleAt(campaignForm.finalWhistleAt);
    } catch {
      // The alert is rendered from requestJson so the campaign draft is preserved.
    }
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
              Matchday Commerce Admin
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/80">
              Sign up, log in, create tenant-scoped campaigns, simulate matchday
              promotions, and power the public storefront experience.
            </p>
          </div>

          {signedInUser ? (
            <div className="w-full max-w-sm rounded-md border border-white/20 bg-white/10 p-4">
              <p className="text-sm font-bold">{signedInUser.name} · {signedInUser.tenantName}</p>
              <p className="mt-1 text-sm text-white/75">
                {signedInUser.email} · {signedInUser.role}
              </p>
              <button
                className="mt-4 rounded-md bg-white px-4 py-2 text-sm font-bold text-[#124734]"
                type="button"
                onClick={handleLogout}
              >
                Log out
              </button>
              <Link
                className="ml-3 inline-flex rounded-md bg-white/10 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/20"
                href="/"
              >
                View storefront
              </Link>
            </div>
          ) : (
            <Link
              className="rounded-md bg-white px-4 py-3 text-sm font-bold text-[#124734]"
              href="/"
            >
              View storefront
            </Link>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-6">
        {errorMessage ? (
          <p
            className="mb-4 rounded-md border border-[#d71920]/30 bg-[#d71920]/10 p-4 text-sm font-semibold text-[#9f1116]"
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
            campaigns={campaigns}
            canMutate={canMutate}
            deliverySteps={deliverySteps}
            promotionEligibility={promotionEligibility}
            signedInUser={signedInUser}
            simulatedFinalWhistleAt={simulatedFinalWhistleAt}
            simulatedResult={simulatedResult}
            onBasketValueChange={setBasketValuePounds}
            onCampaignFormChange={setCampaignForm}
            onCreateCampaign={handleCreateCampaign}
            onSimulatedFinalWhistleChange={setSimulatedFinalWhistleAt}
            onSimulatedResultChange={setSimulatedResult}
          />
        ) : (
          <AuthPanels
            loginForm={loginForm}
            signupForm={signupForm}
            onLogin={handleLogin}
            onLoginFormChange={setLoginForm}
            onSignup={handleSignup}
            onSignupFormChange={setSignupForm}
          />
        )}
      </div>
    </main>
  );
}

function AuthPanels({
  loginForm,
  signupForm,
  onLogin,
  onLoginFormChange,
  onSignup,
  onSignupFormChange,
}: {
  loginForm: typeof defaultLoginForm;
  signupForm: typeof defaultSignupForm;
  onLogin: (event: FormEvent<HTMLFormElement>) => void;
  onLoginFormChange: (form: typeof defaultLoginForm) => void;
  onSignup: (event: FormEvent<HTMLFormElement>) => void;
  onSignupFormChange: (form: typeof defaultSignupForm) => void;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">Create demo account</h2>
        <form className="mt-4 space-y-4" onSubmit={onSignup}>
          <TextInput
            label="Signup name"
            value={signupForm.name}
            onChange={(name) => onSignupFormChange({ ...signupForm, name })}
          />
          <TextInput
            label="Signup email"
            type="email"
            value={signupForm.email}
            onChange={(email) => onSignupFormChange({ ...signupForm, email })}
          />
          <TextInput
            label="Signup password"
            type="password"
            value={signupForm.password}
            onChange={(password) =>
              onSignupFormChange({ ...signupForm, password })
            }
          />
          <TextInput
            label="Tenant name"
            value={signupForm.tenantName}
            onChange={(tenantName) =>
              onSignupFormChange({ ...signupForm, tenantName })
            }
          />
          <label className="flex flex-col gap-2 text-sm font-semibold">
            Signup role
            <select
              className="rounded-md border border-slate-300 px-3 py-2"
              value={signupForm.role}
              onChange={(event) =>
                onSignupFormChange({
                  ...signupForm,
                  role: event.target.value as UserRole,
                })
              }
            >
              <option value="merchandiser">Merchandiser</option>
              <option value="viewer">Viewer</option>
            </select>
          </label>
          <button
            className="w-full rounded-md bg-[#d71920] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#b9151b]"
            type="submit"
          >
            Create account
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">Log in</h2>
        <form className="mt-4 space-y-4" onSubmit={onLogin}>
          <TextInput
            label="Login email"
            type="email"
            value={loginForm.email}
            onChange={(email) => onLoginFormChange({ ...loginForm, email })}
          />
          <TextInput
            label="Login password"
            type="password"
            value={loginForm.password}
            onChange={(password) =>
              onLoginFormChange({ ...loginForm, password })
            }
          />
          <button
            className="w-full rounded-md bg-[#124734] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f3a2b]"
            type="submit"
          >
            Sign in
          </button>
        </form>
      </section>
    </div>
  );
}

function DashboardBody({
  activeCampaign,
  basketValuePounds,
  campaignForm,
  campaigns,
  canMutate,
  deliverySteps,
  promotionEligibility,
  signedInUser,
  simulatedFinalWhistleAt,
  simulatedResult,
  onBasketValueChange,
  onCampaignFormChange,
  onCreateCampaign,
  onSimulatedFinalWhistleChange,
  onSimulatedResultChange,
}: {
  activeCampaign: Campaign | undefined;
  basketValuePounds: number;
  campaignForm: typeof defaultCampaignForm;
  campaigns: Campaign[];
  canMutate: boolean;
  deliverySteps: string[];
  promotionEligibility: ReturnType<typeof evaluatePromotionEligibility> | null;
  signedInUser: PublicUser;
  simulatedFinalWhistleAt: string;
  simulatedResult: MatchResult;
  onBasketValueChange: (value: number) => void;
  onCampaignFormChange: (form: typeof defaultCampaignForm) => void;
  onCreateCampaign: () => void;
  onSimulatedFinalWhistleChange: (value: string) => void;
  onSimulatedResultChange: (value: MatchResult) => void;
}) {
  const products = listProducts();
  const teams = listTeams();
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
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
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
            Campaign reads and writes use the signed-in session. Tenant scoping
            and merchandiser-only creation are enforced on the server.
          </p>
        </section>

        <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Campaign builder</h2>
          {canMutate ? (
            <div className="mt-4 space-y-4">
              <TextInput
                label="Campaign name"
                value={campaignForm.name}
                onChange={(name) =>
                  onCampaignFormChange({ ...campaignForm, name })
                }
              />
              <label className="flex flex-col gap-2 text-sm font-semibold">
                Target team
                <select
                  className="rounded-md border border-slate-300 px-3 py-2"
                  value={campaignForm.targetTeamCode}
                  onChange={(event) => updateTargetTeam(event.target.value)}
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
                  className="rounded-md border border-slate-300 px-3 py-2"
                  value={campaignForm.targetMatchId}
                  onChange={(event) => updateTargetMatch(event.target.value)}
                >
                  <option value="">All matches</option>
                  {targetMatches.map((match) => (
                    <option key={match.id} value={match.id}>
                      {formatMatchOption(match)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-2 text-sm font-semibold">
                Featured product
                <select
                  className="rounded-md border border-slate-300 px-3 py-2"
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
                  className="rounded-md border border-slate-300 px-3 py-2"
                  value={campaignForm.requiredResult}
                  onChange={(event) =>
                    onCampaignFormChange({
                      ...campaignForm,
                      requiredResult: event.target.value as MatchResult,
                    })
                  }
                >
                  <option value="home-win">Home win</option>
                  <option value="away-win">Away win</option>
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
                className="w-full rounded-md bg-[#d71920] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#b9151b]"
                type="button"
                onClick={onCreateCampaign}
              >
                Create campaign
              </button>
              <p className="text-xs leading-5 text-slate-500">
                Campaign targets stay optional. Selected teams and matches are
                validated against local fixture data before the server saves.
              </p>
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

        <SavedCampaigns campaigns={campaigns} tenantName={signedInUser.tenantName} />

        <CodexAssistantPanel
          suggestions={assistantSuggestions}
          onApplySuggestion={applySuggestion}
        />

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
    <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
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
          className="rounded-md border border-slate-300 px-3 py-2"
          value={simulatedResult}
          onChange={(event) => onSimulatedResultChange(event.target.value as MatchResult)}
        >
          <option value="home-win">Home win</option>
          <option value="away-win">Away win</option>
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
        className={`mt-4 rounded-md p-4 text-sm font-semibold ${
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

function CodexAssistantPanel({
  onApplySuggestion,
  suggestions,
}: {
  onApplySuggestion: (suggestion: PromotionSuggestion) => void;
  suggestions: PromotionSuggestion[];
}) {
  return (
    <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">Codex Matchday Assistant</h2>
          <p className="mt-1 text-sm text-slate-600">
            Deterministic promo options from the selected local fixture.
          </p>
        </div>
        <span className="rounded-full bg-[#124734]/10 px-3 py-1 text-xs font-bold uppercase text-[#124734]">
          Local data
        </span>
      </div>

      {suggestions.length > 0 ? (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {suggestions.map((suggestion) => (
            <article
              className="rounded-md border border-slate-200 bg-slate-50 p-4"
              key={suggestion.label}
            >
              <h3 className="font-bold">{suggestion.label}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {suggestion.discountPercent}% off after{" "}
                {resultLabel(suggestion.requiredResult)} with a basket from{" "}
                {formatMinorUnits(suggestion.minimumBasketValueMinor)}.
              </p>
              {suggestion.scoreSummary ? (
                <p className="mt-3 rounded-md bg-white p-3 text-xs font-bold uppercase tracking-[0.08em] text-[#124734]">
                  {suggestion.scoreSummary}
                </p>
              ) : null}
              <button
                className="mt-4 rounded-md bg-[#124734] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0f3a2b]"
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

function SavedCampaigns({
  campaigns,
  tenantName,
}: {
  campaigns: Campaign[];
  tenantName: string;
}) {
  return (
    <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold">Saved campaigns</h2>
      <div className="mt-4 grid gap-3">
        {campaigns.length > 0 ? (
          campaigns.map((campaign) => (
            <article className="rounded-md border border-slate-200 p-4" key={campaign.id}>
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
        className="rounded-md border border-slate-300 px-3 py-2"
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
        className="rounded-md border border-slate-300 px-3 py-2"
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
  return result.replace("-", " ");
}

function formatMatchLabel(match: TournamentMatch) {
  return `${match.homeTeamName} v ${match.awayTeamName}`;
}

function formatMatchOption(match: TournamentMatch) {
  return `M${match.matchNumber}: ${formatMatchLabel(match)}`;
}
