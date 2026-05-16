import { formatMinorUnits } from "@/lib/campaigns";
import type { Campaign } from "@/lib/campaigns";

type PromoMomentCardProps = {
  campaign: Campaign | null;
  contextLabel?: string;
  title?: string;
};

export function PromoMomentCard({
  campaign,
  contextLabel = "Matchday moment",
  title = "Active offer",
}: PromoMomentCardProps) {
  if (!campaign) {
    return (
      <section className="rounded-lg border border-dashed border-slate-300 bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase text-slate-500">
              {contextLabel}
            </p>
            <h2 className="mt-2 text-lg font-black">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              No live matchday offer yet.
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Your shop rail still has tournament pieces ready for browsing.
            </p>
          </div>
          <a
            className="inline-flex w-fit items-center justify-center rounded-md border border-slate-300 px-4 py-2 text-sm font-black text-slate-950 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-950 focus:ring-offset-2"
            href="#shop"
          >
            Browse shop
          </a>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="promo-moment-title"
      className="overflow-hidden rounded-lg border border-slate-950/10 bg-white shadow-[0_18px_50px_rgba(18,19,15,0.08)]"
    >
      <div className="bg-[var(--matchday-accent,#0f4a37)] px-5 py-6 text-[var(--matchday-accent-text,#ffffff)] sm:px-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase opacity-85">
              {contextLabel}
            </p>
            <h2 id="promo-moment-title" className="mt-3 text-3xl font-black">
              {campaign.discountPercent}% off {campaign.featuredProduct}
            </h2>
            <p className="mt-2 text-lg font-black">
              Basket trigger: {campaign.featuredProduct}
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-6 opacity-85">
              {campaign.name}
            </p>
            <p className="mt-2 max-w-2xl text-sm leading-6 opacity-85">
              Saved final-whistle reward for fans building a basket around this
              match context.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:items-end">
            <p className="inline-flex w-fit rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
              Featured for {contextLabel}
            </p>
            <a
              className="inline-flex w-fit items-center justify-center rounded-md bg-white px-4 py-2 text-sm font-black text-[var(--matchday-accent,#0f4a37)] transition hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[var(--matchday-accent,#0f4a37)]"
              href="#shop"
            >
              Shop eligible pick
            </a>
          </div>
        </div>
      </div>
      <dl className="grid gap-4 p-5 sm:grid-cols-3 sm:p-6">
        <PromoMetric
          label="Minimum basket"
          value={formatMinorUnits(campaign.minimumBasketValueMinor)}
        />
        <PromoMetric
          label="Required result"
          value={getResultLabel(campaign.requiredResult)}
        />
        <PromoMetric label="Final whistle" value={campaign.finalWhistleAt} />
      </dl>
    </section>
  );
}

function PromoMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-bold capitalize text-slate-950">
        {value}
      </dd>
    </div>
  );
}

function getResultLabel(result: Campaign["requiredResult"]) {
  const labels: Record<Campaign["requiredResult"], string> = {
    draw: "Draw",
    loss: "Loss",
    win: "Win",
  };

  return labels[result];
}
