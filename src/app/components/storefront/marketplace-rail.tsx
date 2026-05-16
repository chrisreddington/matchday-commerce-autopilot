import Image from "next/image";
import { formatMinorUnits } from "@/lib/campaigns";
import type { Product } from "@/lib/products";
import type { TeamCode } from "@/lib/tournament";

type MarketplaceRailProps = {
  favoriteTeamCode?: TeamCode | null;
  products: readonly Product[];
  subtitle?: string;
  title: string;
};

export function MarketplaceRail({
  favoriteTeamCode,
  products,
  subtitle,
  title,
}: MarketplaceRailProps) {
  return (
    <section className="space-y-4" aria-labelledby="marketplace-rail-title">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="marketplace-rail-title" className="text-xl font-black">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
              {subtitle}
            </p>
          ) : null}
        </div>
        <span className="w-fit rounded-full bg-[var(--matchday-badge-bg,#e8f1ec)] px-3 py-1 text-xs font-bold uppercase text-[var(--matchday-badge-text,#124734)]">
          {products.length} picks
        </span>
      </div>

      {products.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <article
              className="rounded-lg border border-slate-950/10 bg-white p-4 shadow-sm"
              key={product.id}
            >
              <div className="flex aspect-[4/3] items-center justify-center rounded-md bg-[var(--matchday-surface,#f7f3ea)]">
                <Image
                  alt={product.imageAlt}
                  className="h-16 w-16 object-contain"
                  height={64}
                  src={product.imageSrc}
                  width={64}
                />
              </div>
              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold">{product.name}</h3>
                  <p className="mt-1 text-sm capitalize text-slate-600">
                    {product.category}
                  </p>
                </div>
                <p className="text-lg font-black">
                  {formatMinorUnits(product.priceMinor)}
                </p>
              </div>
              <p className="mt-3 min-h-12 text-sm leading-6 text-slate-600">
                {product.story}
              </p>
              {favoriteTeamCode === product.teamCode ? (
                <p className="mt-3 w-fit rounded-full bg-[var(--matchday-badge-bg,#e8f1ec)] px-3 py-1 text-xs font-bold text-[var(--matchday-badge-text,#124734)]">
                  Favorite team pick
                </p>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
          No marketplace products match this context yet.
        </p>
      )}
    </section>
  );
}
