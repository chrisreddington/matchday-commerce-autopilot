"use client";

import { useEffect, useMemo, useState } from "react";
import { Campaign } from "@/lib/campaigns";
import { AgentFrame, MerchantProposal, orchestrateAgents, possessionSplit, reduceMatchEvents, replayIndexForNow } from "@/lib/live-intelligence";
import { MatchEvent, MatchEventStream } from "@/lib/match-events";
import { getTeamTheme } from "@/lib/team-themes";
import { StorefrontThemeProvider, useStorefrontTheme } from "../storefront-theme-provider";

export type LiveHudRole = "fan" | "merchant";

export function MatchdayLiveHud({ role, stream }: { role: LiveHudRole; stream: MatchEventStream }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [proposalStatuses, setProposalStatuses] = useState<Record<string, MerchantProposal["status"]>>({});
  const [approvedCampaigns, setApprovedCampaigns] = useState<Campaign[]>([]);
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const eventIndex = replayIndexForNow(stream, nowMs);
  const state = useMemo(() => reduceMatchEvents(stream, eventIndex), [stream, eventIndex]);
  const frame = useMemo(() => orchestrateAgents(stream, state), [stream, state]);
  const proposals = mergeProposalStatuses(frame.merchantProposals, proposalStatuses);
  const homeTheme = getTeamTheme(stream.fixture.homeTeam);
  const awayTheme = getTeamTheme(stream.fixture.awayTeam);

  async function approveProposal(proposal: MerchantProposal) {
    setProposalStatuses((current) => ({ ...current, [proposal.id]: "approved" }));
    setActionMessage("Creating deterministic draft campaign…");
    const response = await fetch(`/api/live/${stream.fixture.id}/proposals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(proposal.campaignDraft),
    });
    const payload = (await response.json()) as { campaign?: Campaign; message?: string };
    if (!response.ok || !payload.campaign) {
      setProposalStatuses((current) => ({ ...current, [proposal.id]: "review" }));
      setActionMessage(payload.message ?? "Draft creation failed");
      return;
    }
    setApprovedCampaigns((current) => [payload.campaign!, ...current]);
    setActionMessage(`Draft created: ${payload.campaign.name}`);
  }

  return (
    <StorefrontThemeProvider value={{ home: homeTheme, away: awayTheme }}>
      <main className="min-h-screen bg-[#07130f] px-4 py-5 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-4">
          <TopBar stream={stream} state={state} />
          <section className={`grid gap-4 ${role === "merchant" ? "xl:grid-cols-[1.05fr_1fr_0.78fr]" : "xl:grid-cols-[1.1fr_1fr]"}`}>
            <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
              <PitchPanel events={state.recentEvents} lastEvent={state.lastEvent} />
              <TimelineRibbon events={state.recentEvents} />
            </div>
            <FanIntelligence frame={frame} homeTeam={stream.fixture.homeTeam} awayTeam={stream.fixture.awayTeam} />
            {role === "merchant" ? (
              <MerchantQueue proposals={proposals} actionMessage={actionMessage} approvedCampaigns={approvedCampaigns} onApprove={approveProposal} onDismiss={(proposal) => setProposalStatuses((current) => ({ ...current, [proposal.id]: "dismissed" }))} />
            ) : null}
          </section>
          {role === "merchant" ? <TransparencyTicker frame={frame} /> : null}
        </div>
      </main>
    </StorefrontThemeProvider>
  );
}

function TopBar({ stream, state }: { stream: MatchEventStream; state: ReturnType<typeof reduceMatchEvents> }) {
  const split = possessionSplit(state, stream.fixture.homeTeam, stream.fixture.awayTeam);
  const minute = Math.floor(state.clockSeconds / 60);
  const second = state.clockSeconds % 60;
  const momentum = split.home === split.away ? "Balanced" : split.home > split.away ? stream.fixture.homeTeam : stream.fixture.awayTeam;
  return <header className="rounded-2xl border border-white/10 bg-white/10 p-4 shadow-2xl backdrop-blur">
    <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
      <TeamName align="left" name={stream.fixture.homeTeam} />
      <div className="text-center">
        <p className="text-xs font-black uppercase tracking-[0.24em] text-emerald-200">Matchday Live Intelligence</p>
        <div className="mt-2 rounded-xl bg-black/40 px-6 py-3 text-5xl font-black tabular-nums shadow-inner animate-pulse">{state.score[stream.fixture.homeTeam]} — {state.score[stream.fixture.awayTeam]}</div>
        <p className="mt-2 text-sm font-bold text-white/70">{minute}:{String(second).padStart(2, "0")} · {state.period === 1 ? "First half" : "Second half"}{minute === 45 ? " · Half-time beat" : ""}</p>
      </div>
      <TeamName align="right" name={stream.fixture.awayTeam} />
    </div>
    <div className="mt-4 grid gap-3 md:grid-cols-3">
      <Meter label="Possession" left={split.home} right={split.away} />
      <div className="rounded-xl bg-black/30 p-3 text-center text-sm"><b>Momentum</b><br />{momentum}</div>
      <div className="rounded-xl bg-black/30 p-3 text-center text-sm"><b>Period</b><br />{stream.fixture.group} opener</div>
    </div>
  </header>;
}

function TeamName({ align, name }: { align: "left" | "right"; name: string }) {
  return <div className={align === "right" ? "text-right" : ""}><p className="text-sm uppercase tracking-[0.2em] text-white/50">Team</p><h1 className="text-3xl font-black">{name}</h1></div>;
}

function Meter({ label, left, right }: { label: string; left: number; right: number }) {
  return <div className="rounded-xl bg-black/30 p-3"><div className="flex justify-between text-xs font-bold uppercase tracking-wide text-white/60"><span>{label}</span><span>{left}% / {right}%</span></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-300 transition-all" style={{ width: `${left}%` }} /></div></div>;
}

function PitchPanel({ events, lastEvent }: { events: MatchEvent[]; lastEvent: MatchEvent | null }) {
  const { home, away } = useStorefrontTheme();
  return <section className="rounded-2xl border border-white/10 bg-[#0d2f21] p-4 shadow-xl">
    <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-black">Live pitch</h2><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">120×80 event map</span></div>
    <svg className="aspect-[3/2] w-full rounded-xl bg-[#145c3d]" viewBox="0 0 120 80" role="img" aria-label="Animated SVG pitch with ball trail and heatmap">
      <rect x="1" y="1" width="118" height="78" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1" />
      <line x1="60" y1="1" x2="60" y2="79" stroke="rgba(255,255,255,.35)" />
      <circle cx="60" cy="40" r="9" fill="none" stroke="rgba(255,255,255,.35)" />
      {events.map((event, index) => <circle key={event.id} cx={event.location[0]} cy={event.location[1]} r={2 + index / 4} fill={event.team.name === home.name ? home.secondary : away.primary} opacity={0.08 + index / 22} />)}
      {events.map((event, index) => <circle key={`${event.id}-ball`} cx={event.location[0]} cy={event.location[1]} r={index === events.length - 1 ? 3.8 : 1.8} fill="#f8fafc" opacity={0.25 + index / 20} />)}
      {lastEvent?.type.name === "Shot" ? <rect x="90" y="0" width="30" height="80" fill="#facc15" opacity="0.18" /> : null}
      {lastEvent ? <circle cx={lastEvent.location[0]} cy={lastEvent.location[1]} r="7" fill="none" stroke="#facc15" strokeWidth="2"><animate attributeName="r" from="4" to="11" dur="0.8s" repeatCount="indefinite" /></circle> : null}
    </svg>
  </section>;
}

function TimelineRibbon({ events }: { events: MatchEvent[] }) {
  return <section className="rounded-2xl border border-white/10 bg-white/10 p-3"><div className="flex gap-2 overflow-x-auto pb-1">{events.map((event) => <div key={event.id} className="min-w-20 rounded-xl bg-black/30 p-2 text-center text-xs"><div className="text-lg">{eventIcon(event)}</div><b>{event.minute}&apos;</b><p className="truncate text-white/60">{event.type.name}</p></div>)}</div></section>;
}

function FanIntelligence({ frame, homeTeam, awayTeam }: { frame: AgentFrame; homeTeam: string; awayTeam: string }) {
  return <section className="space-y-4"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{frame.fanInsight.stats.map((stat) => <article className="rounded-2xl border border-white/10 bg-white/10 p-4 transition animate-pulse" key={stat.label}><p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-200">{stat.label}</p><p className="mt-2 text-2xl font-black tabular-nums">{stat.home} <span className="text-white/35">/</span> {stat.away}</p><p className="mt-1 text-xs text-white/55">{stat.comparison}</p></article>)}</div><article className="rounded-2xl border border-emerald-300/20 bg-emerald-300/10 p-5"><h2 className="text-xl font-black">Fan agent prediction</h2><div className="mt-4 grid gap-3 sm:grid-cols-3"><Metric label={`${homeTeam} win`} value={`${frame.fanInsight.probability.homeWin}%`} /><Metric label="Draw" value={`${frame.fanInsight.probability.draw}%`} /><Metric label={`${awayTeam} win`} value={`${frame.fanInsight.probability.awayWin}%`} /></div><p className="mt-4 text-2xl font-black">{frame.fanInsight.predictedFinalScore}</p><p className="mt-3 leading-7 text-white/75">{frame.fanTokens.map((token, index) => <span className="inline-block animate-pulse" style={{ animationDelay: `${index * 35}ms` }} key={`${token}-${index}`}>{token}&nbsp;</span>)}</p><p className="mt-4 rounded-xl bg-black/30 p-3 text-sm text-emerald-100">{frame.fanInsight.tournamentImpact}</p></article></section>;
}

function Metric({ label, value }: { label: string; value: string }) { return <div className="rounded-xl bg-black/30 p-3"><p className="text-xs uppercase tracking-wider text-white/50">{label}</p><p className="mt-1 text-2xl font-black">{value}</p></div>; }

function MerchantQueue({ proposals, actionMessage, approvedCampaigns, onApprove, onDismiss }: { proposals: MerchantProposal[]; actionMessage: string; approvedCampaigns: Campaign[]; onApprove: (proposal: MerchantProposal) => void; onDismiss: (proposal: MerchantProposal) => void }) {
  return <aside className="rounded-2xl border border-amber-300/20 bg-amber-300/10 p-4"><h2 className="text-xl font-black">Merchant proposal queue</h2><p className="mt-1 text-sm text-white/65">Review only. The merchant agent never auto-publishes.</p><div className="mt-4 space-y-3">{proposals.length ? proposals.map((proposal) => <article className="rounded-xl bg-black/35 p-4" key={proposal.id}><div className="flex items-start justify-between gap-3"><div><h3 className="font-black">{proposal.title}</h3><p className="mt-1 text-sm text-white/60">{proposal.segment} · {proposal.discountPercent}% · {proposal.durationMinutes} min</p></div><span className="rounded-full bg-white/10 px-2 py-1 text-xs font-bold uppercase">{proposal.status}</span></div><p className="mt-3 text-sm leading-6 text-white/70">{proposal.rationale}</p>{proposal.status === "review" ? <div className="mt-3 flex gap-2"><button className="rounded-lg bg-emerald-300 px-3 py-2 text-sm font-black text-slate-950" onClick={() => onApprove(proposal)} type="button">Approve draft</button><button className="rounded-lg bg-white/10 px-3 py-2 text-sm font-black" onClick={() => onDismiss(proposal)} type="button">Dismiss</button></div> : null}</article>) : <p className="rounded-xl border border-dashed border-white/20 p-4 text-sm text-white/60">No proposal on this beat. Watching goals, shots, cards, and set pieces.</p>}</div>{actionMessage ? <p className="mt-4 rounded-xl bg-black/30 p-3 text-sm">{actionMessage}</p> : null}{approvedCampaigns.length ? <div className="mt-4 text-sm text-emerald-100">Drafts this session: {approvedCampaigns.map((campaign) => campaign.name).join(", ")}</div> : null}</aside>;
}

function TransparencyTicker({ frame }: { frame: AgentFrame }) {
  return <footer className="overflow-hidden rounded-2xl border border-white/10 bg-black/45 p-3 text-xs text-emerald-100"><div className="animate-pulse whitespace-nowrap">{frame.transparency.join("  ·  ")}</div></footer>;
}

function eventIcon(event: MatchEvent) {
  if (event.shot?.outcome.name === "Goal") return "⚽";
  if (event.type.name === "Shot") return "🎯";
  if (event.bad_behaviour?.card) return "🟨";
  if (event.type.name === "Substitution") return "🔁";
  if (event.set_piece) return "🚩";
  return "•";
}

function mergeProposalStatuses(proposals: MerchantProposal[], statuses: Record<string, MerchantProposal["status"]>) {
  return proposals.map((proposal) => ({ ...proposal, status: statuses[proposal.id] ?? proposal.status }));
}
