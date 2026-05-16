"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Campaign,
  MatchResult,
  evaluatePromotionEligibility,
  formatMinorUnits,
  getActiveCampaign,
} from "@/lib/campaigns";
import { listProducts, poundsToMinor } from "@/lib/products";

export default function Storefront({ campaigns }: { campaigns: Campaign[] }) {
  const activeCampaign = getActiveCampaign(campaigns);
  const products = listProducts();
  const [basketValuePounds, setBasketValuePounds] = useState(90);
  const [matchResult, setMatchResult] = useState<MatchResult>("home-win");
  const [finalWhistleAt, setFinalWhistleAt] = useState("2026-06-14T20:50");

  const eligibility = activeCampaign
    ? evaluatePromotionEligibility(activeCampaign, {
        basketValueMinor: poundsToMinor(basketValuePounds),
        selectedProduct: activeCampaign.featuredProduct,
        matchResult,
        finalWhistleAt,
      })
    : null;

  return (
    <main className="min-h-screen bg-[#f7f3ea] text-slate-950">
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
              Browse supporter essentials and preview the matchday offer powered
              by the admin campaign control room.
            </p>
          </div>
          <a
            className="inline-flex w-fit rounded-md bg-white px-4 py-3 text-sm font-bold text-[#124734]"
            href="/admin"
          >
            Admin
          </a>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-[1fr_360px]">
        <section className="space-y-6">
          <section className="rounded-lg border border-slate-950/10 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-black">Featured kit</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Prices are stored in minor units and displayed for shoppers.
                </p>
              </div>
              <span className="rounded-full bg-[#124734]/10 px-3 py-1 text-xs font-bold uppercase text-[#124734]">
                {products.length} products
              </span>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {products.map((product) => (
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
