"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import StorefrontShell from "./components/storefront/storefront-shell";
import {
  Campaign,
  MatchResult,
  evaluatePromotionEligibility,
  formatMinorUnits,
  getActiveCampaign,
} from "@/lib/campaigns";
import { listProducts, poundsToMinor } from "@/lib/products";
import {
  getTeamByCode,
  listMatchesForTeam,
  listTeams,
} from "@/lib/tournament";
import type { Product } from "@/lib/products";
import type { TournamentMatch } from "@/lib/tournament";
import type { ShellUser } from "./components/shell/user-menu";

const FAVORITE_TEAM_STORAGE_KEY = "matchday-commerce-autopilot:favorite-team";
const FOLLOWED_MATCHES_STORAGE_KEY = "matchday-commerce-autopilot:followed-matches";
const MIGRATION_STORAGE_KEY = "matchday-commerce-autopilot:preferences-migrated";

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
  user,
}: {
  campaigns: Campaign[];
  initialFavoriteTeamCode?: string | null;
  initialFollowedMatchIds?: string[];
  user?: ShellUser | null;
}) {
  const teams = listTeams();
  const products = listProducts();
  const [favoriteTeamCode, setFavoriteTeamCode] = useState(
    () => initialFavoriteTeamCode ?? getStoredFavoriteTeamCode(),
  );
  const [selectedMatchId, setSelectedMatchId] = useState("");
  const [basketValuePounds, setBasketValuePounds] = useState(90);
  const [matchResult, setMatchResult] = useState<MatchResult>("home-win");
  const [finalWhistleAt, setFinalWhistleAt] = useState("2026-06-14T20:50");
  const favoriteTeam = favoriteTeamCode
    ? getTeamByCode(favoriteTeamCode)
    : null;
  const favoriteMatches = favoriteTeam
    ? listMatchesForTeam(favoriteTeam.code)
    : [];
  const selectedMatch =
    favoriteMatches.find((match) => match.id === selectedMatchId) ??
    favoriteMatches[0] ??
    null;
  const activeCampaign =
    findCampaignForContext(campaigns, favoriteTeam?.name ?? null, selectedMatch) ??
    getActiveCampaign(campaigns);
  const prioritizedProducts = prioritizeProducts(
    products,
    activeCampaign,
    favoriteTeam?.code ?? null,
  );

  const eligibility = activeCampaign
    ? evaluatePromotionEligibility(activeCampaign, {
        basketValueMinor: poundsToMinor(basketValuePounds),
        selectedProduct: activeCampaign.featuredProduct,
        matchResult,
        finalWhistleAt,
      })
    : null;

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
    <StorefrontShell user={user}>
    <main>
      <section className="bg-[#124734] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#f4c542]">
              Matchday commerce
            </p>
            <h1 className="mt-3 text-4xl font-black tracking-normal sm:text-5xl">
              World Cup Matchday Store
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/80">
              Pick your team, check into a fixture, and browse supporter
              essentials tuned to the match ahead.
            </p>
          </div>
          <div className="flex flex-col gap-3 rounded-lg bg-white/10 p-4 backdrop-blur sm:min-w-80">
            <label className="flex flex-col gap-2 text-sm font-bold">
              Favorite team
              <select
                className="rounded-md border border-white/30 bg-white px-3 py-2 text-slate-950"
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
              <p className="text-sm text-white/85">
                <span className="font-black">{favoriteTeam.name} fan mode</span>
                <span className="block text-white/70">
                  Group {favoriteTeam.group} · {favoriteTeam.confederation}
                </span>
              </p>
            ) : (
              <p className="text-sm text-white/75">
                Choose from the real tournament teams to personalize fixtures,
                offers, and product order.
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-[1fr_360px]">
        <section className="space-y-6">
          <section
            className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm"
            id="my-matchday"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-xl font-black">Your Matchday</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Real local tournament fixtures for your selected team.
                </p>
              </div>
              {favoriteTeam ? (
                <span className="rounded-full bg-[#124734]/10 px-3 py-1 text-xs font-bold uppercase text-[#124734]">
                  {favoriteTeam.name}
                </span>
              ) : null}
            </div>

            {favoriteTeam && favoriteMatches.length > 0 ? (
              <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_280px]">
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
                <div className="rounded-md border border-slate-200 bg-[#f7f3ea] p-4">
                  <label className="flex flex-col gap-2 text-sm font-bold">
                    Match check-in
                    <select
                      className="rounded-md border border-slate-300 bg-white px-3 py-2"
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
                    <div className="mt-4 rounded-md bg-white p-4">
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
            className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm"
            id="shop"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-black">Featured products</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Prices are stored in minor units and displayed for shoppers.
                </p>
              </div>
              <span className="rounded-full bg-[#124734]/10 px-3 py-1 text-xs font-bold uppercase text-[#124734]">
                {products.length} products
              </span>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {prioritizedProducts.map((product) => (
                <article
                  className="rounded-md border border-slate-200 bg-slate-50 p-4"
                  key={product.id}
                >
                  <div className="flex h-28 items-center justify-center rounded-md bg-white">
                    <Image
                      alt={product.imageAlt}
                      className="h-14 w-14 object-contain"
                      height={56}
                      src={product.imageSrc}
                      width={56}
                    />
                  </div>
                  <h3 className="mt-4 font-bold">{product.name}</h3>
                  <p className="mt-1 text-sm capitalize text-slate-600">
                    {product.category}
                  </p>
                  <p className="mt-3 text-lg font-black">
                    {formatMinorUnits(product.priceMinor)}
                  </p>
                  {favoriteTeam && product.teamCode === favoriteTeam.code ? (
                    <p className="mt-3 rounded-full bg-[#124734]/10 px-3 py-1 text-xs font-bold text-[#124734]">
                      Recommended for {favoriteTeam.name}
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-black">Live matchday offer</h2>
            {activeCampaign ? (
              <div className="mt-5 overflow-hidden rounded-lg border border-slate-950/10">
                <div className="bg-[#d71920] px-5 py-8 text-white">
                  <p className="text-sm font-bold uppercase tracking-[0.16em]">
                    {activeCampaign.match}
                  </p>
                  <h3 className="mt-3 text-3xl font-black">
                    {activeCampaign.discountPercent}% off{" "}
                    {activeCampaign.featuredProduct}
                  </h3>
                  <p className="mt-3 text-white/80">{activeCampaign.name}</p>
                  {selectedMatch ? (
                    <p className="mt-4 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
                      Featured for {getMatchTitle(selectedMatch)}
                    </p>
                  ) : null}
                </div>
                <div className="grid gap-4 bg-white p-5 sm:grid-cols-3">
                  <Metric
                    label="Minimum basket"
                    value={formatMinorUnits(
                      activeCampaign.minimumBasketValueMinor,
                    )}
                  />
                  <Metric
                    label="Required result"
                    value={activeCampaign.requiredResult.replace("-", " ")}
                  />
                  <Metric label="Final whistle" value={activeCampaign.finalWhistleAt} />
                </div>
              </div>
            ) : (
              <p className="mt-5 rounded-md border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
                No live matchday offer yet.
              </p>
            )}
          </section>
        </section>

        <aside className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Promotion check</h2>
          <NumberInput
            label="Basket value"
            min={0}
            value={basketValuePounds}
            onChange={setBasketValuePounds}
          />
          <label className="mt-4 flex flex-col gap-2 text-sm font-semibold">
            Match result
            <select
              className="rounded-md border border-slate-300 px-3 py-2"
              value={matchResult}
              onChange={(event) => setMatchResult(event.target.value as MatchResult)}
            >
              <option value="home-win">Home win</option>
              <option value="away-win">Away win</option>
              <option value="draw">Draw</option>
            </select>
          </label>
          <label className="mt-4 flex flex-col gap-2 text-sm font-semibold">
            Final whistle
            <input
              className="rounded-md border border-slate-300 px-3 py-2"
              type="datetime-local"
              value={finalWhistleAt}
              onChange={(event) => setFinalWhistleAt(event.target.value)}
            />
          </label>
          <div
            className={`mt-4 rounded-md p-4 text-sm font-semibold ${
              eligibility?.eligible
                ? "bg-[#124734]/10 text-[#124734]"
                : "bg-[#d71920]/10 text-[#9f1116]"
            }`}
          >
            {eligibility?.message ?? "No active campaign to simulate yet."}
          </div>
        </aside>
      </div>
    </main>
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
      className={`rounded-md border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2 ${
        isSelected
          ? "border-[#124734] bg-[#124734]/10"
          : "border-slate-200 bg-slate-50 hover:border-[#124734]/40"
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

function prioritizeProducts(
  products: readonly Product[],
  activeCampaign: Campaign | null,
  favoriteTeamCode: string | null,
) {
  return [...products].toSorted((first, second) => {
    const firstScore = getProductScore(first, activeCampaign, favoriteTeamCode);
    const secondScore = getProductScore(second, activeCampaign, favoriteTeamCode);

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
) {
  let score = 0;

  if (
    activeCampaign &&
    product.name.toLowerCase() === activeCampaign.featuredProduct.toLowerCase()
  ) {
    score += 100;
  }

  if (favoriteTeamCode && product.teamCode === favoriteTeamCode) {
    score += 20;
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

function formatKickoff(kickoffUtc: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(kickoffUtc));
}

function normalizeMatchName(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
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
