"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { useState } from "react";
import { CartOverlay } from "./cart-overlay";
import StorefrontShell from "./storefront-shell";
import { StorefrontThemeProvider } from "./theme-provider";
import { evaluatePromotionEligibility, formatMinorUnits } from "@/lib/campaigns";
import type { Campaign } from "@/lib/campaigns";
import type { Product } from "@/lib/products";
import type { TeamCode } from "@/lib/tournament";
import type { ShellUser } from "../shell/user-menu";

export function ProductDetail({
  activeCampaign = null,
  product,
  recommendations,
  user = null,
}: {
  activeCampaign?: Campaign | null;
  product: Product;
  recommendations: readonly Product[];
  user?: ShellUser | null;
}) {
  const [isAdded, setIsAdded] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [orderName, setOrderName] = useState("");
  const hasActivePromo =
    activeCampaign?.featuredProduct.toLowerCase() === product.name.toLowerCase();
  const cartItems = isAdded ? [{ product, quantity: 1 }] : [];
  const cartTotalMinor = isAdded ? product.priceMinor : 0;
  const eligibility =
    activeCampaign && isAdded
      ? evaluatePromotionEligibility(activeCampaign, {
          basketValueMinor: cartTotalMinor,
          finalWhistleAt: activeCampaign.finalWhistleAt,
          matchResult: activeCampaign.requiredResult,
          selectedProduct: product.name,
        })
      : null;

  function addToBag() {
    setIsAdded(true);
    setIsCartOpen(true);
    setOrderName("");
  }

  function placeOrder() {
    setOrderName(checkoutName.trim() || "Matchday fan");
  }

  return (
    <StorefrontShell
      basketCount={isAdded ? 1 : 0}
      basketTotalLabel={isAdded ? formatMinorUnits(product.priceMinor) : "£0.00"}
      user={user}
      onBasketClick={() => setIsCartOpen(true)}
    >
      <StorefrontThemeProvider
        className="matchday-themed-canvas"
        teamCode={product.teamCode as TeamCode | null}
      >
        <main>
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Link
          className="matchday-link-button text-sm font-black text-[#fff8ea]/80 hover:text-[#f3c848]"
          href="/#shop"
        >
          Back to shop
        </Link>
        <section className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div className="matchday-panel overflow-hidden p-0">
            <div className="relative aspect-[4/3] bg-[var(--matchday-surface,#f7f3ea)]">
              {isFrameworkPlaceholder(product.imageSrc) ? (
                <div
                  aria-label={product.imageAlt}
                  className="grid h-full place-items-center bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.75),transparent_13rem),linear-gradient(135deg,var(--product-accent),#111827)] p-8 text-center text-white"
                  role="img"
                  style={{ "--product-accent": product.accentColor } as CSSProperties}
                >
                  <div className="rounded-[2rem] border border-white/35 bg-white/16 px-12 py-10 backdrop-blur">
                    <p className="text-xs font-black uppercase tracking-[0.24em] text-white/70">
                      {product.collection}
                    </p>
                    <p className="mt-3 text-6xl font-black">{product.teamCode}</p>
                    <p className="mt-2 text-sm font-bold text-white/80">
                      {getCategoryLabel(product.category)}
                    </p>
                  </div>
                </div>
              ) : (
                <Image
                  alt={product.imageAlt}
                  className="h-full w-full object-cover"
                  height={720}
                  priority
                  src={product.imageSrc}
                  width={960}
                />
              )}
              {hasActivePromo ? (
                <div className="absolute left-5 top-5 rounded-full bg-[#f3c848] px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-[#12130f]">
                  Active promo
                </div>
              ) : null}
            </div>
          </div>

          <div className="matchday-team-flare p-6" data-team-code={product.teamCode}>
            <div className="relative z-10">
            <p className="matchday-eyebrow">{product.collection}</p>
            <h1 className="mt-3 text-5xl font-black">{product.name}</h1>
            <p className="mt-3 text-lg text-white/74">{product.story}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-black">
                {formatMinorUnits(product.priceMinor)}
              </span>
              <span className="rounded-full bg-white/12 px-3 py-1 text-xs font-black uppercase tracking-[0.12em]">
                {product.teamCode}
              </span>
              <span className="rounded-full bg-white/12 px-3 py-1 text-xs font-black">
                {getCategoryLabel(product.category)}
              </span>
            </div>
            {hasActivePromo ? (
              <div className="mt-6 rounded-[1.35rem] border border-[#f3c848]/40 bg-[#f3c848]/14 p-4">
                <p className="matchday-eyebrow">Reward available</p>
                <h2 className="mt-2 text-2xl font-black">
                  Active matchday promo
                </h2>
                <p className="mt-2 text-xl font-black">
                  {activeCampaign.discountPercent}% off{" "}
                  {activeCampaign.featuredProduct}
                </p>
                <p className="mt-2 text-sm text-white/72">
                  {activeCampaign.name} · {activeCampaign.match}
                </p>
                <p className="mt-2 text-sm font-bold text-white">
                  Minimum basket{" "}
                  {formatMinorUnits(activeCampaign.minimumBasketValueMinor)}
                </p>
              </div>
            ) : null}
            <button
              className="matchday-button-primary mt-6 px-5 py-3 text-sm"
              type="button"
              onClick={addToBag}
            >
              Add to bag
            </button>
            {isAdded ? (
              <p className="mt-4 rounded-2xl border border-[#f3c848]/30 bg-[#f3c848]/14 p-3 text-sm font-semibold text-white">
                Added to your matchday bag. You can review your reward from the
                bag in the header.
              </p>
            ) : null}
            </div>
          </div>
          <div className="matchday-panel-light p-6 lg:col-span-2">
            <p className="matchday-section-kicker">Why fans care</p>
            <h2 className="mt-2 text-3xl font-black">Built for the route to kickoff</h2>
            <dl className="mt-5 grid gap-3 sm:grid-cols-4">
              <div className="matchday-tile-light p-4">
                <dt className="font-black">Fit</dt>
                <dd className="mt-1 text-sm text-slate-600">
                  Easy layer for travel, fan zones, and watch parties.
                </dd>
              </div>
              <div className="matchday-tile-light p-4">
                <dt className="font-black">Team cue</dt>
                <dd className="mt-1 text-sm text-slate-600">
                  Uses safe color blocking without official marks.
                </dd>
              </div>
              <div className="matchday-tile-light p-4">
                <dt className="font-black">Matchday use</dt>
                <dd className="mt-1 text-sm text-slate-600">
                  Designed for carrying the day from commute to final whistle.
                </dd>
              </div>
              <div className="matchday-tile-light p-4">
                <dt className="font-black">Admin metadata</dt>
                <dd className="mt-1 text-sm text-slate-600">
                  {product.id} · {product.imageKind} · {product.currency}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="matchday-panel-light mt-6 p-6">
          <p className="matchday-section-kicker">Recommended for you</p>
          <h2 className="mt-2 text-3xl font-black">Recommended for you</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {recommendations.map((recommendation) => (
              <Link
                className="matchday-tile-light group block overflow-hidden p-0 transition hover:-translate-y-0.5 hover:border-[var(--matchday-accent,#124734)]"
                href={`/products/${recommendation.id}`}
                key={recommendation.id}
              >
                <RecommendationImage product={recommendation} />
                <div className="p-4">
                  <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-500">
                    {recommendation.teamCode} · {recommendation.collection}
                  </p>
                  <h3 className="mt-2 font-black">{recommendation.name}</h3>
                  <p className="mt-2 text-sm font-bold text-slate-700">
                    {formatMinorUnits(recommendation.priceMinor)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
      </main>
      </StorefrontThemeProvider>
      <CartOverlay
        activeCampaign={activeCampaign}
        cartItems={cartItems}
        cartTotalMinor={cartTotalMinor}
        checkoutEmail={checkoutEmail}
        checkoutName={checkoutName}
        eligibilityMessage={eligibility?.message ?? "No active reward for this item yet."}
        isEligible={eligibility?.eligible ?? false}
        isOpen={isCartOpen}
        orderName={orderName}
        selectedContextLabel={`${product.teamCode} matchday`}
        onCheckoutEmailChange={setCheckoutEmail}
        onCheckoutNameChange={setCheckoutName}
        onClose={() => setIsCartOpen(false)}
        onPlaceOrder={placeOrder}
      />
    </StorefrontShell>
  );
}

function RecommendationImage({ product }: { product: Product }) {
  if (isFrameworkPlaceholder(product.imageSrc)) {
    return (
      <div
        aria-label={product.imageAlt}
        className="grid aspect-[5/3] place-items-center bg-[radial-gradient(circle_at_20%_18%,rgba(255,255,255,0.7),transparent_9rem),linear-gradient(135deg,var(--product-accent),#111827)] p-5 text-center text-white"
        role="img"
        style={{ "--product-accent": product.accentColor } as CSSProperties}
      >
        <div className="rounded-2xl border border-white/30 bg-white/16 px-6 py-4 backdrop-blur transition group-hover:scale-[1.02]">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-white/70">
            {product.teamCode}
          </p>
          <p className="mt-1 text-sm font-black">
            {getCategoryLabel(product.category)}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-[5/3] overflow-hidden bg-[#f5f0e5]">
      <Image
        alt={product.imageAlt}
        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
        height={420}
        src={product.imageSrc}
        width={700}
      />
    </div>
  );
}

function isFrameworkPlaceholder(imageSrc: string) {
  return ["/next.svg", "/vercel.svg", "/globe.svg", "/window.svg", "/file.svg"].includes(
    imageSrc,
  );
}

function getCategoryLabel(category: Product["category"]) {
  const labels: Record<Product["category"], string> = {
    accessory: "Accessories",
    kit: "Supporter layers",
    training: "Travel and warmup",
  };

  return labels[category];
}
