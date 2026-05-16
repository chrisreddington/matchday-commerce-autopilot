"use client";

import { useEffect, useMemo, useState } from "react";
import { FixtureExplorer } from "./components/storefront/fixture-explorer";
import { GroupExplorer } from "./components/storefront/group-explorer";
import { CartOverlay } from "./components/storefront/cart-overlay";
import { MarketplaceRail } from "./components/storefront/marketplace-rail";
import { PromoMomentCard } from "./components/storefront/promo-moment-card";
import StorefrontShell from "./components/storefront/storefront-shell";
import { StorefrontThemeProvider } from "./components/storefront/theme-provider";
import {
  Campaign,
  evaluatePromotionEligibility,
  formatMinorUnits,
  getActiveCampaign,
} from "@/lib/campaigns";
import { listProducts } from "@/lib/products";
import { getFanPocAnswer, type FanPocPromptKey } from "@/lib/codex-studio";
import {
  getTeamByCode,
  listMatchesForTeam,
  listTeams,
} from "@/lib/tournament";
import type { MatchdayInsight } from "@/lib/matchday-insights";
import type { Product } from "@/lib/products";
import { getTeamTheme, POC_THEME_TEAM_CODES } from "@/lib/team-themes";
import {
  getLiveCoverageSummaries,
  getLiveRouteForMatch,
} from "@/lib/matchday-live/coverage";
import type { TeamCode, TournamentMatch } from "@/lib/tournament";
import type { ShellUser } from "./components/shell/user-menu";

const FAVORITE_TEAM_STORAGE_KEY = "matchday-commerce-autopilot:favorite-team";
const FOLLOWED_MATCHES_STORAGE_KEY = "matchday-commerce-autopilot:followed-matches";
const MIGRATION_STORAGE_KEY = "matchday-commerce-autopilot:preferences-migrated";
const fanPromptOptions: Array<{ key: FanPocPromptKey; label: string }> = [
  { key: "why-this-fixture", label: "Why this fixture matters" },
  { key: "fan-mood", label: "Fan mood" },
  { key: "promotion-angle", label: "Promotion angle" },
];

type CartItem = {
  product: Product;
  quantity: number;
};

function getStoredFavoriteTeamCode() {
  if (typeof window === "undefined") {
    return "";
  }

  const storedTeamCode = window.localStorage.getItem(FAVORITE_TEAM_STORAGE_KEY);

  return storedTeamCode && getTeamByCode(storedTeamCode) ? storedTeamCode : "";
}

export default function Storefront({
  campaigns,
  initialFavoriteTeamCode = null,
  initialFollowedMatchIds = [],
  insights = [],
  products: initialProducts,
  user,
}: {
  campaigns: Campaign[];
  initialFavoriteTeamCode?: string | null;
  initialFollowedMatchIds?: string[];
  insights?: readonly MatchdayInsight[];
  products?: readonly Product[];
  user?: ShellUser | null;
}) {
  const teams = listTeamsByName();
  const products = initialProducts ?? listProducts();
  const liveCoverageByMatchId = useMemo(() => {
    return Object.fromEntries(
      getLiveCoverageSummaries().map((coverage) => [
        coverage.matchId,
        {
          href: getLiveRouteForMatch(coverage.matchId, "fan"),
          status: "covered" as const,
        },
      ]),
    );
  }, []);
  const [favoriteTeamCode, setFavoriteTeamCode] = useState(
    () => initialFavoriteTeamCode ?? "",
  );
  const [selectedMatchId, setSelectedMatchId] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [orderName, setOrderName] = useState("");
  const [followedMatchIds, setFollowedMatchIds] = useState<string[]>(
    () => initialFollowedMatchIds.length > 0
      ? initialFollowedMatchIds
      : getStoredFollowedMatchIds(),
  );
  const [fanPromptKey, setFanPromptKey] =
    useState<FanPocPromptKey>("why-this-fixture");
  const favoriteTeam = favoriteTeamCode
    ? getTeamByCode(favoriteTeamCode)
    : null;
  const isPocThemeActive = POC_THEME_TEAM_CODES.includes(
    favoriteTeamCode as (typeof POC_THEME_TEAM_CODES)[number],
  );
  const favoriteTeamTheme = getTeamTheme((favoriteTeamCode || null) as TeamCode | null);
  const favoriteMatches = favoriteTeam
    ? listMatchesForTeam(favoriteTeam.code)
    : [];
  const selectedMatch =
    favoriteMatches.find((match) => match.id === selectedMatchId) ??
    favoriteMatches[0] ??
    null;
  const contextCampaign = findCampaignForContext(
    campaigns,
    favoriteTeam?.name ?? null,
    selectedMatch,
  );
  const activeCampaign =
    contextCampaign ?? (favoriteTeam || selectedMatch ? null : getActiveCampaign(campaigns));
  const selectedOpponentTeamCode =
    selectedMatch && favoriteTeam
      ? getOpponentTeamCode(selectedMatch, favoriteTeam.code)
      : null;
  const contextualInsights = filterInsightsForContext(
    insights,
    favoriteTeamCode || null,
    selectedMatch?.id ?? null,
  );
  const fanPocAnswer =
    contextualInsights.length > 0
      ? getFanPocAnswer({
          insights: contextualInsights,
          matchId: selectedMatch?.id ?? null,
          promptKey: fanPromptKey,
          teamCode: favoriteTeamCode || null,
        })
      : null;
  const prioritizedProducts = prioritizeProducts(
    products,
    activeCampaign,
    favoriteTeam?.code ?? null,
    selectedOpponentTeamCode,
  );
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const cartTotalMinor = cartItems.reduce(
    (total, item) => total + item.product.priceMinor * item.quantity,
    0,
  );

  const eligibility = activeCampaign
    ? evaluatePromotionEligibility(activeCampaign, {
        basketValueMinor: cartTotalMinor,
        selectedProduct: cartItems.some(
          (item) =>
            item.product.name.toLowerCase() ===
            activeCampaign.featuredProduct.toLowerCase(),
        )
          ? activeCampaign.featuredProduct
          : "",
        matchResult: activeCampaign.requiredResult,
        finalWhistleAt: activeCampaign.finalWhistleAt,
      })
    : null;

  const selectedContextLabel = selectedMatch
    ? getMatchTitle(selectedMatch)
    : favoriteTeam
      ? `${favoriteTeam.name} matchday`
      : "Tournament matchday";

  function toggleFollowedMatch(matchId: string) {
    setFollowedMatchIds((currentMatchIds) =>
      currentMatchIds.includes(matchId)
        ? currentMatchIds.filter((currentMatchId) => currentMatchId !== matchId)
        : [...currentMatchIds, matchId],
    );
  }

  function addToCart(product: Product) {
    setCartItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.product.id === product.id);

      if (existingItem) {
        return currentItems.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [...currentItems, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
    setOrderName("");
  }

  function placeOrder() {
    setOrderName(checkoutName.trim() || "Matchday fan");
  }

  useEffect(() => {
    const storedFavoriteTeamCode = getStoredFavoriteTeamCode();

    if (!initialFavoriteTeamCode && storedFavoriteTeamCode) {
      const frameId = window.requestAnimationFrame(() => {
        setFavoriteTeamCode(storedFavoriteTeamCode);
      });

      return () => window.cancelAnimationFrame(frameId);
    }
  }, [initialFavoriteTeamCode]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (favoriteTeamCode) {
      window.localStorage.setItem(FAVORITE_TEAM_STORAGE_KEY, favoriteTeamCode);
      return;
    }

    window.localStorage.removeItem(FAVORITE_TEAM_STORAGE_KEY);
  }, [favoriteTeamCode]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(
      FOLLOWED_MATCHES_STORAGE_KEY,
      JSON.stringify(followedMatchIds),
    );
  }, [followedMatchIds]);

  useEffect(() => {
    if (!user?.id || typeof window === "undefined") {
      return;
    }

    const storedFavoriteTeamCode = getStoredFavoriteTeamCode();
    const followedMatchIds = getStoredFollowedMatchIds();
    const shouldMigrate =
      storedFavoriteTeamCode ||
      followedMatchIds.length > 0 ||
      window.localStorage.getItem(MIGRATION_STORAGE_KEY) !== user.id;

    if (!shouldMigrate) {
      return;
    }

    const favoriteTeamCodeToPersist =
      storedFavoriteTeamCode || favoriteTeamCode || initialFavoriteTeamCode || null;

    void fetch("/api/fan/preferences", {
      body: JSON.stringify({
        favoriteTeamCode: favoriteTeamCodeToPersist || null,
        followedMatchIds:
          followedMatchIds.length > 0 ? followedMatchIds : initialFollowedMatchIds,
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    }).then((response) => {
      if (response.ok) {
        window.localStorage.setItem(MIGRATION_STORAGE_KEY, user.id ?? "");
      }
    });
  }, [favoriteTeamCode, initialFavoriteTeamCode, initialFollowedMatchIds, user?.id]);

  return (
    <StorefrontShell
      basketCount={cartCount}
      basketTotalLabel={formatMinorUnits(cartTotalMinor)}
      user={user}
      onBasketClick={() => setIsCartOpen((isOpen) => !isOpen)}
    >
      <StorefrontThemeProvider teamCode={(favoriteTeamCode || null) as TeamCode | null}>
        <main>
          <section className="matchday-hero">
            <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-end lg:py-16">
              <div className="relative overflow-hidden">
                <div className="absolute -right-3 top-1 hidden matchday-26-mark lg:block">
                  26
                </div>
                <div className="relative">
                  <p className="matchday-eyebrow">
                    We are matchday
                  </p>
                  <h1 className="matchday-heading mt-3 max-w-4xl text-5xl sm:text-6xl lg:text-8xl">
                    Matchday Store 26
                  </h1>
                  <p className="matchday-copy mt-5 max-w-2xl text-base sm:text-lg">
                    Follow your team through the tournament, plan the fixtures
                    that matter, and find supporter pieces matched to the day.
                  </p>
                  <div className="mt-6 max-w-xl">
                    <div className="matchday-host-ribbon" />
                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="matchday-chip">48 teams</span>
                      <span className="matchday-chip">104 fixtures</span>
                      <span className="matchday-chip">Real fixtures</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="matchday-panel p-5">
                <p className="matchday-eyebrow">Choose your side</p>
                <label className="mt-4 flex flex-col gap-2 text-sm font-black">
                  Favorite team
                  <select
                    className="matchday-input w-full"
                    value={favoriteTeamCode}
                    onChange={(event) => {
                      setFavoriteTeamCode(event.target.value);
                      setSelectedMatchId("");
                    }}
                  >
                    <option value="">Choose a team</option>
                    {teams.map((team) => (
                      <option key={team.code} value={team.code}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                </label>
                {favoriteTeam ? (
                  <div
                    className="matchday-team-flare mt-4 p-4 text-sm text-white/88"
                    data-team-code={favoriteTeam.code}
                  >
                    <div className="mb-3 matchday-team-ribbon" />
                    <span className="relative z-10 block text-xs font-black uppercase tracking-[0.18em] text-white/70">
                      We are {favoriteTeam.name}
                    </span>
                    <span className="relative z-10 mt-1 block text-2xl font-black">
                      You&apos;re following {favoriteTeam.name}
                    </span>
                    <span className="relative z-10 mt-1 block text-white/70">
                      Group {favoriteTeam.group} · {favoriteTeam.confederation}
                    </span>
                    {selectedMatch ? (
                      <span className="relative z-10 mt-3 block rounded-2xl bg-black/22 p-3 text-xs font-bold uppercase tracking-[0.1em] text-white/82">
                        Next up · {getMatchTitle(selectedMatch)}
                      </span>
                    ) : null}
                    {isPocThemeActive ? (
                      <span className="relative z-10 mt-3 inline-flex rounded-full bg-white/12 px-3 py-1 text-xs font-black uppercase tracking-[0.12em] text-white/80">
                        {favoriteTeamTheme.motifLabel}
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <p className="mt-4 text-sm leading-6 text-white/78">
                    Choose a real tournament team to personalize fixtures,
                    offers, product order, and the page accent system.
                  </p>
                )}
              </div>
            </div>
          </section>

          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
            <section className="space-y-6">
              <section
                className="matchday-panel-light p-5 sm:p-6"
                id="my-matchday"
              >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="matchday-section-kicker">Follow your team</p>
                <h2 className="mt-2 text-3xl font-black">Your Matchday</h2>
                <p className="matchday-copy-dark mt-1 text-sm">
                  The fixtures, venues, and opponents shaping your supporter day.
                </p>
              </div>
              {favoriteTeam ? (
                <span className="matchday-chip matchday-chip-light">
                  {favoriteTeam.name}
                </span>
              ) : null}
            </div>

            {favoriteTeam && favoriteMatches.length > 0 ? (
              <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_300px]">
                <div className="grid gap-3 sm:grid-cols-2">
                  {favoriteMatches.map((match) => (
                    <MatchCard
                      favoriteTeamCode={favoriteTeam.code}
                      isSelected={match.id === selectedMatch?.id}
                      key={match.id}
                      match={match}
                      onSelect={setSelectedMatchId}
                    />
                  ))}
                </div>
                <div className="matchday-tile-light bg-[var(--matchday-surface,#f3eddf)] p-4">
                  <label className="flex flex-col gap-2 text-sm font-bold">
                    Match check-in
                    <select
                      className="matchday-input"
                      value={selectedMatch?.id ?? ""}
                      onChange={(event) => setSelectedMatchId(event.target.value)}
                    >
                      {favoriteMatches.map((match) => (
                        <option key={match.id} value={match.id}>
                          Match {match.matchNumber} · {getMatchTitle(match)}
                        </option>
                      ))}
                    </select>
                  </label>
                  {selectedMatch ? (
                    <div className="mt-4 rounded-[1.35rem] bg-white p-4 shadow-[0_18px_50px_rgba(18,19,15,0.08)]">
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#d71920]">
                        Checked in
                      </p>
                      <h3 className="mt-2 text-lg font-black">
                        {getMatchTitle(selectedMatch)}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {selectedMatch.venue.name} · {selectedMatch.venue.city}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
                Select a favorite team to see their real upcoming fixtures,
                venues, and match check-in options.
              </p>
            )}
          </section>

          <section
            className="matchday-panel-light p-5 sm:p-6"
            id="shop"
          >
            <MarketplaceRail
              favoriteTeamCode={(favoriteTeamCode || null) as TeamCode | null}
              favoriteTeamName={favoriteTeam?.name ?? null}
              onAddToCart={addToCart}
              products={prioritizedProducts}
              subtitle="Your team's pieces rise first, then opponent and tournament-day picks stay close by."
              title="Supporter shop"
            />
          </section>

          <PromoMomentCard
            campaign={activeCampaign}
            contextLabel={selectedContextLabel}
            title="Your matchday reward"
          />

          {contextualInsights.length > 0 ? (
            <MatchdayIntel
              answer={fanPocAnswer}
              insights={contextualInsights}
              onPromptChange={setFanPromptKey}
              selectedPrompt={fanPromptKey}
            />
          ) : null}

          {selectedMatch ? (
            <CodexMatchLens
              favoriteTeamCode={favoriteTeamCode || null}
              match={selectedMatch}
            />
          ) : null}

          <section id="fixtures">
            <FixtureExplorer
              favoriteTeamCode={favoriteTeamCode || null}
              followedMatchIds={followedMatchIds}
              key={`fixtures-${favoriteTeamCode || "all"}`}
              liveCoverageByMatchId={liveCoverageByMatchId}
              selectedMatchId={selectedMatch?.id ?? null}
              onSelectMatch={setSelectedMatchId}
              onToggleFollow={toggleFollowedMatch}
            />
          </section>

          <section id="groups">
            <GroupExplorer
              favoriteTeamCode={favoriteTeamCode || null}
              key={`groups-${favoriteTeamCode || "all"}`}
            />
          </section>
        </section>

      </div>
    </main>
      <CartOverlay
        activeCampaign={activeCampaign}
        cartItems={cartItems}
        cartTotalMinor={cartTotalMinor}
        checkoutEmail={checkoutEmail}
        checkoutName={checkoutName}
        eligibilityMessage={
          eligibility?.message ?? "No active reward for this match yet."
        }
        isEligible={eligibility?.eligible ?? false}
        isOpen={isCartOpen}
        orderName={orderName}
        selectedContextLabel={selectedContextLabel}
        onCheckoutEmailChange={setCheckoutEmail}
        onCheckoutNameChange={setCheckoutName}
        onClose={() => setIsCartOpen(false)}
        onPlaceOrder={placeOrder}
      />
      </StorefrontThemeProvider>
    </StorefrontShell>
  );
}

function getStoredFollowedMatchIds() {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(FOLLOWED_MATCHES_STORAGE_KEY) ?? "[]",
    );

    return Array.isArray(parsed)
      ? parsed.filter((matchId): matchId is string => typeof matchId === "string")
      : [];
  } catch {
    return [];
  }
}

function MatchCard({
  favoriteTeamCode,
  isSelected,
  match,
  onSelect,
}: {
  favoriteTeamCode: string;
  isSelected: boolean;
  match: TournamentMatch;
  onSelect: (matchId: string) => void;
}) {
  return (
    <button
      className={`rounded-2xl border p-4 text-left transition-[border-color,background-color,transform] duration-200 focus:outline-none focus:ring-2 focus:ring-[#e9be48] focus:ring-offset-2 ${
        isSelected
          ? "border-[#0f4a37] bg-[#0f4a37]/10"
          : "border-[#12130f]/14 bg-white hover:-translate-y-0.5 hover:border-[#0f4a37]/50"
      }`}
      type="button"
      onClick={() => onSelect(match.id)}
    >
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
        Match {match.matchNumber} · {match.stage}
      </p>
      <h3 className="mt-2 text-base font-black">{getMatchTitle(match)}</h3>
      <p className="mt-2 text-sm text-slate-600">
        {formatKickoff(match.kickoffUtc)}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-700">
        {match.venue.name} · {match.venue.city}
      </p>
      <p className="mt-3 text-xs font-bold uppercase tracking-[0.12em] text-[#124734]">
        {getOpponentLabel(match, favoriteTeamCode)}
      </p>
    </button>
  );
}

function MatchdayIntel({
  answer,
  insights,
  onPromptChange,
  selectedPrompt,
}: {
  answer: { body: string; title: string } | null;
  insights: readonly MatchdayInsight[];
  onPromptChange: (prompt: FanPocPromptKey) => void;
  selectedPrompt: FanPocPromptKey;
}) {
  return (
    <section className="matchday-panel-light p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-black">Matchday Intel</h2>
          <p className="matchday-copy-dark mt-1 text-sm">
            Curated fixture notes to help fans choose the right pieces for the day.
          </p>
        </div>
        <span className="matchday-chip matchday-chip-light">
          {insights.length} approved
        </span>
      </div>

      {insights.length > 0 ? (
        <>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {insights.map((insight) => (
              <article
                className="matchday-tile-light p-4"
                key={insight.id}
              >
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#d71920]">
                  {insight.category.replace("-", " ")}
                </p>
                <h3 className="mt-2 font-black">{insight.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {insight.summary}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-5 rounded-2xl border border-[#12130f]/12 bg-[#f5f0e5] p-4">
            <div className="flex flex-wrap gap-2">
              {fanPromptOptions.map((option) => (
                <button
                  className={`rounded-md px-3 py-2 text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-[#124734] ${
                    selectedPrompt === option.key
                      ? "bg-[#0f4a37] text-white"
                      : "bg-white text-slate-700 hover:bg-[#0f4a37]/10"
                  }`}
                  key={option.key}
                  type="button"
                  onClick={() => onPromptChange(option.key)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {answer ? (
              <div className="mt-4 rounded-2xl bg-white p-4">
                <h3 className="font-black">{answer.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {answer.body}
                </p>
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <p className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
          No approved Matchday Intel is available for this fixture yet.
        </p>
      )}
    </section>
  );
}

function CodexMatchLens({
  favoriteTeamCode,
  match,
}: {
  favoriteTeamCode: string | null;
  match: TournamentMatch;
}) {
  const favoriteTeam = favoriteTeamCode ? getTeamByCode(favoriteTeamCode) : null;
  const opponentCode =
    favoriteTeam && match.homeTeamCode === favoriteTeam.code
      ? match.awayTeamCode
      : match.homeTeamCode;
  const opponentTeam = opponentCode ? getTeamByCode(opponentCode) : null;

  return (
    <section className="matchday-panel-light p-5">
      <p className="matchday-section-kicker">Codex fan analysis</p>
      <h2 className="mt-2 text-xl font-black">Codex match lens</h2>
      <p className="matchday-copy-dark mt-2 text-sm">
        A storefront-safe analysis pass for {getMatchTitle(match)}, using local
        tournament context without touching the merchant Codex backend.
      </p>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <article className="matchday-tile-light p-4">
          <h3 className="font-black">Past encounters</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            This fixture is framed around tournament history, supporter
            memory, and the pressure of a real group-stage slot.
          </p>
        </article>
        <article className="matchday-tile-light p-4">
          <h3 className="font-black">Recent rhythm</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Codex would compare recent match notes, travel rhythm, and fan mood
            from local score files before shaping recommendations.
          </p>
        </article>
        <article className="matchday-tile-light p-4">
          <h3 className="font-black">Player connections</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Shared clubs, familiar leagues, and previous knockout stories can
            all become useful fan-commerce angles.
          </p>
        </article>
      </div>
      <p className="mt-4 rounded-2xl border border-[#12130f]/12 bg-[#f5f0e5] p-3 text-sm font-semibold text-slate-700">
        Suggested fan angle: {favoriteTeam?.name ?? match.homeTeamName} fans
        should prepare for {opponentTeam?.name ?? match.awayTeamName} with
        travel layers, scarves, and watch-party essentials.
      </p>
    </section>
  );
}

function findCampaignForContext(
  campaigns: readonly Campaign[],
  favoriteTeamName: string | null,
  selectedMatch: TournamentMatch | null,
) {
  if (selectedMatch) {
    const selectedMatchTitle = normalizeMatchName(getMatchTitle(selectedMatch));
    const matchCampaign = campaigns.find(
      (campaign) => normalizeMatchName(campaign.match) === selectedMatchTitle,
    );

    if (matchCampaign) {
      return matchCampaign;
    }
  }

  if (favoriteTeamName) {
    const normalizedTeam = favoriteTeamName.toLowerCase();
    return (
      campaigns.find((campaign) =>
        campaign.match.toLowerCase().includes(normalizedTeam),
      ) ?? null
    );
  }

  return null;
}

function filterInsightsForContext(
  insights: readonly MatchdayInsight[],
  favoriteTeamCode: string | null,
  selectedMatchId: string | null,
) {
  return insights.filter((insight) => {
    if (insight.status !== "published") {
      return false;
    }

    if (insight.targetMatchId && selectedMatchId) {
      return insight.targetMatchId === selectedMatchId;
    }

    if (insight.targetTeamCode && favoriteTeamCode) {
      return insight.targetTeamCode === favoriteTeamCode;
    }

    if (insight.targetMatchId || insight.targetTeamCode) {
      return false;
    }

    return true;
  });
}

function prioritizeProducts(
  products: readonly Product[],
  activeCampaign: Campaign | null,
  favoriteTeamCode: string | null,
  selectedOpponentTeamCode: string | null,
) {
  return [...products].toSorted((first, second) => {
    const firstScore = getProductScore(
      first,
      activeCampaign,
      favoriteTeamCode,
      selectedOpponentTeamCode,
    );
    const secondScore = getProductScore(
      second,
      activeCampaign,
      favoriteTeamCode,
      selectedOpponentTeamCode,
    );

    if (firstScore !== secondScore) {
      return secondScore - firstScore;
    }

    return first.name.localeCompare(second.name);
  });
}

function getProductScore(
  product: Product,
  activeCampaign: Campaign | null,
  favoriteTeamCode: string | null,
  selectedOpponentTeamCode: string | null,
) {
  let score = 0;

  if (
    activeCampaign &&
    product.name.toLowerCase() === activeCampaign.featuredProduct.toLowerCase()
  ) {
    score += 50;
  }

  if (favoriteTeamCode && product.teamCode === favoriteTeamCode) {
    score += 120;
  }

  if (selectedOpponentTeamCode && product.teamCode === selectedOpponentTeamCode) {
    score += 80;
  }

  if (product.category === "kit") {
    score += 10;
  }

  if (product.category === "accessory") {
    score += 5;
  }

  return score;
}

function getMatchTitle(match: TournamentMatch) {
  return `${match.homeTeamName ?? match.homeTeamPlaceholder ?? "TBD"} v ${
    match.awayTeamName ?? match.awayTeamPlaceholder ?? "TBD"
  }`;
}

function getOpponentLabel(match: TournamentMatch, favoriteTeamCode: string) {
  if (match.homeTeamCode === favoriteTeamCode) {
    return `Opponent: ${match.awayTeamName ?? match.awayTeamPlaceholder ?? "TBD"}`;
  }

  return `Opponent: ${match.homeTeamName ?? match.homeTeamPlaceholder ?? "TBD"}`;
}

function getOpponentTeamCode(match: TournamentMatch, favoriteTeamCode: string) {
  if (match.homeTeamCode === favoriteTeamCode) {
    return match.awayTeamCode;
  }

  return match.homeTeamCode;
}

function listTeamsByName() {
  return [...listTeams()].toSorted((first, second) =>
    first.name.localeCompare(second.name),
  );
}

function formatKickoff(kickoffUtc: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/London",
  }).format(new Date(kickoffUtc));
}

function normalizeMatchName(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}
