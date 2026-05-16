"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { useMemo, useState } from "react";
import { formatMinorUnits } from "@/lib/campaigns";
import type { Product } from "@/lib/products";
import type { TeamCode } from "@/lib/tournament";

type MarketplaceRailProps = {
  favoriteTeamCode?: TeamCode | null;
  favoriteTeamName?: string | null;
  onAddToCart?: (product: Product) => void;
  products: readonly Product[];
  subtitle?: string;
  title: string;
};

export function MarketplaceRail({
  favoriteTeamCode,
  favoriteTeamName,
  onAddToCart,
  products,
  subtitle,
  title,
}: MarketplaceRailProps) {
  const hasFavoriteTeam = Boolean(favoriteTeamCode && favoriteTeamName);
  const favoriteTeamProductCount = favoriteTeamCode
    ? products.filter((product) => product.teamCode === favoriteTeamCode).length
    : 0;
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? "");
  const selectedProduct = useMemo(
    () =>
      products.find((product) => product.id === selectedProductId) ??
      products[0] ??
      null,
    [products, selectedProductId],
  );

  return (
    <section className="space-y-5" aria-labelledby="marketplace-rail-title">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="matchday-section-kicker">Fan marketplace</p>
          <h2 id="marketplace-rail-title" className="mt-2 text-3xl font-black">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
              {subtitle}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {hasFavoriteTeam ? (
            <span className="w-fit rounded-full bg-[var(--matchday-badge-bg,#e8f1ec)] px-3 py-1 text-xs font-bold text-[var(--matchday-badge-text,#124734)]">
              {favoriteTeamProductCount > 0
                ? `Tuned for ${favoriteTeamName}`
                : `Following ${favoriteTeamName}`}
            </span>
          ) : null}
          <span className="w-fit rounded-full bg-slate-950 px-3 py-1 text-xs font-bold uppercase text-white">
            {products.length} curated picks
          </span>
        </div>
      </div>

      {products.length > 0 ? (
        <>
          {selectedProduct ? (
            <div className="grid gap-4 rounded-lg border border-[#12130f]/10 bg-[#030403] p-4 text-white shadow-[0_18px_60px_rgba(18,19,15,0.16)] lg:grid-cols-[220px_minmax(0,1fr)]">
              <div className="overflow-hidden rounded-lg">
                <ProductVisual product={selectedProduct} />
              </div>
              <div className="flex flex-col justify-center">
                <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--matchday-highlight,#f3c848)]">
                  Selected pick
                </p>
                <h3 className="mt-2 text-3xl font-black">
                  {selectedProduct.name}
                </h3>
                <p className="mt-2 text-sm font-bold text-white/72">
                  {selectedProduct.collection} ·{" "}
                  {getCategoryLabel(selectedProduct.category)} ·{" "}
                  {selectedProduct.teamCode}
                </p>
                <p className="mt-4 max-w-2xl text-sm leading-6 text-white/78">
                  {selectedProduct.story}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <span className="text-2xl font-black">
                    {formatMinorUnits(selectedProduct.priceMinor)}
                  </span>
                  <span className="rounded-full bg-white/12 px-3 py-1 text-xs font-bold">
                    Added to matchday shortlist
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product, index) => {
              const isFavoriteTeamPick = favoriteTeamCode === product.teamCode;
              const isSelected = product.id === selectedProduct?.id;

              return (
                <article
                  className={`group overflow-hidden rounded-lg border bg-white shadow-[0_18px_50px_rgba(18,19,15,0.08)] transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-[0_22px_70px_rgba(18,19,15,0.14)] ${
                    isSelected
                      ? "border-[var(--matchday-accent,#0f4a37)]"
                      : "border-[#12130f]/10"
                  }`}
                  key={product.id}
                >
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[var(--matchday-surface,#f7f3ea)]">
                    <div className="absolute inset-0 bg-[var(--matchday-motif,linear-gradient(135deg,rgba(18,63,48,0.08),rgba(233,190,72,0.12)))]" />
                    <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-2">
                      <span className="rounded-full bg-[#030403]/85 px-3 py-1 text-xs font-black uppercase text-[#fff8ea]">
                        {product.teamCode}
                      </span>
                      {isFavoriteTeamPick ? (
                        <span className="rounded-full bg-[var(--matchday-badge-bg,#e8f1ec)] px-3 py-1 text-xs font-black text-[var(--matchday-badge-text,#124734)]">
                          Your team
                        </span>
                      ) : index === 0 ? (
                        <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-black text-slate-950">
                          Featured rail pick
                        </span>
                      ) : null}
                    </div>
                    <ProductVisual product={product} />
                  </div>
                  <div className="space-y-4 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500">
                          {product.collection}
                        </p>
                        <h3 className="mt-1 text-lg font-black">
                          {product.name}
                        </h3>
                        <p className="mt-1 text-sm text-slate-600">
                          {getCategoryLabel(product.category)}
                        </p>
                      </div>
                      <p className="shrink-0 text-lg font-black">
                        {formatMinorUnits(product.priceMinor)}
                      </p>
                    </div>
                    <p className="min-h-12 text-sm leading-6 text-slate-600">
                      {product.story}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {isFavoriteTeamPick ? (
                        <p className="w-fit rounded-full bg-[var(--matchday-badge-bg,#e8f1ec)] px-3 py-1 text-xs font-bold text-[var(--matchday-badge-text,#124734)]">
                          {favoriteTeamName
                            ? `Recommended for ${favoriteTeamName}`
                            : "Favorite team pick"}
                        </p>
                      ) : null}
                      <p className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                        Unofficial supporter edition
                      </p>
                    </div>
                    <button
                      aria-pressed={isSelected}
                      aria-label={`Show ${product.name} details`}
                      className="inline-flex w-full items-center justify-center rounded-md bg-[var(--matchday-accent,#0f4a37)] px-4 py-3 text-sm font-black text-[var(--matchday-accent-text,#ffffff)] transition hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-[var(--matchday-accent,#0f4a37)] focus:ring-offset-2"
                      type="button"
                      onClick={() => setSelectedProductId(product.id)}
                    >
                      {isSelected ? "Selected" : "View matchday fit"}{" "}
                      <span aria-hidden="true" className="ml-2">
                        -&gt;
                      </span>
                    </button>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <a
                        aria-label={`View ${product.name} details`}
                        className="inline-flex items-center justify-center rounded-md border border-slate-300 px-3 py-2 text-sm font-black text-slate-950 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[var(--matchday-accent,#0f4a37)] focus:ring-offset-2"
                        href={`/products/${product.id}`}
                      >
                        Details
                      </a>
                      <button
                        aria-label={`Add ${product.name} to bag`}
                        className="inline-flex items-center justify-center rounded-md bg-slate-950 px-3 py-2 text-sm font-black text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2"
                        type="button"
                        onClick={() => onAddToCart?.(product)}
                      >
                        Add to bag
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
          No marketplace products match this context yet.
        </p>
      )}
    </section>
  );
}

function ProductVisual({ product }: { product: Product }) {
  if (!isFrameworkPlaceholder(product.imageSrc)) {
    return (
      <Image
        alt={product.imageAlt}
        className="relative h-full w-full object-cover transition duration-500 group-hover:scale-105"
        height={420}
        src={product.imageSrc}
        width={560}
      />
    );
  }

  const style = {
    "--product-accent": product.accentColor,
  } as CSSProperties & { "--product-accent": string };

  return (
    <div
      aria-label={product.imageAlt}
      className="relative flex h-full w-full items-center justify-center overflow-hidden p-8 transition duration-500 group-hover:scale-105"
      role="img"
      style={style}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.72),transparent_12rem),linear-gradient(135deg,var(--product-accent),#111827)]" />
      <div className="absolute -right-10 top-8 h-36 w-36 rounded-full border-[18px] border-white/20" />
      <div className="absolute -left-10 bottom-4 h-32 w-32 rotate-45 rounded-[2rem] border-[16px] border-white/18" />
      <div className="relative grid h-full min-h-40 w-full place-items-center rounded-[1.4rem] border border-white/35 bg-white/16 text-center text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.22em] text-white/70">
            {product.collection}
          </p>
          <p className="mt-2 text-4xl font-black tracking-normal">
            {product.teamCode}
          </p>
          <p className="mt-1 text-sm font-bold text-white/82">
            {getCategoryLabel(product.category)}
          </p>
        </div>
      </div>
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
