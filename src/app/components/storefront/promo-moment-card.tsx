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
        <p className="text-xs font-bold uppercase text-slate-500">
          {contextLabel}
        </p>
        <h2 className="mt-2 text-lg font-black">{title}</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          No contextual offer is active for this matchday yet.
        </p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-lg border border-slate-950/10 bg-white shadow-sm">
      <div className="bg-[var(--matchday-accent,#124734)] px-5 py-6 text-[var(--matchday-accent-text,#ffffff)]">
        <p className="text-xs font-bold uppercase tracking-[0.14em] opacity-85">
          {contextLabel}
        </p>
        <h2 className="mt-3 text-2xl font-black">
          {campaign.discountPercent}% off {campaign.featuredProduct}
        </h2>
        <p className="mt-2 text-sm leading-6 opacity-85">{campaign.name}</p>
      </div>
      <dl className="grid gap-4 p-5 sm:grid-cols-3">
        <PromoMetric
          label="Minimum basket"
          value={formatMinorUnits(campaign.minimumBasketValueMinor)}
        />
        <PromoMetric
          label="Required result"
          value={campaign.requiredResult.replace("-", " ")}
        />
        <PromoMetric label="Final whistle" value={campaign.finalWhistleAt} />
      </dl>
    </section>
  );
}

function PromoMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-bold capitalize text-slate-950">
        {value}
      </dd>
    </div>
  );
}
