"use client";

import Link from "next/link";
import UserMenu, { type ShellUser } from "./user-menu";
import {
  getLiveCoverageSummaries,
  getLiveRouteForMatch,
} from "@/lib/matchday-live/coverage";

const headlineCoverage = getLiveCoverageSummaries().find((coverage) => coverage.headline);
const fanHeadlineLiveHref =
  (headlineCoverage ? getLiveRouteForMatch(headlineCoverage.matchId, "fan") : null) ??
  "/#fixtures";
const merchantHeadlineLiveHref =
  (headlineCoverage ? getLiveRouteForMatch(headlineCoverage.matchId, "merchant") : null) ??
  "/admin";

const primaryLinks = [
  { href: "/matchday", label: "My Matchday" },
  { href: fanHeadlineLiveHref, label: "Live" },
  { href: "/#groups", label: "Groups" },
  { href: "/#fixtures", label: "Fixtures" },
  { href: "/#shop", label: "Shop" },
] as const;

export default function TopNavigation({
  basketCount = 0,
  basketTotalLabel = "£0.00",
  onBasketClick,
  showBasket = true,
  variant = "storefront",
  user,
}: {
  basketCount?: number;
  basketTotalLabel?: string;
  onBasketClick?: () => void;
  showBasket?: boolean;
  variant?: "admin" | "storefront";
  user?: ShellUser | null;
}) {
  const isAdmin = variant === "admin";
  const links = isAdmin
    ? [
        { href: "/", label: "Storefront" },
        { href: merchantHeadlineLiveHref, label: "Live" },
      ]
    : primaryLinks;

  return (
    <header className="matchday-topbar sticky top-0 z-50 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link
            aria-label={isAdmin ? "Matchday Admin" : "Matchday Commerce"}
            className="group inline-flex items-center gap-3 text-sm font-black uppercase tracking-[0.14em] text-[#fff8ea] focus:outline-none focus:ring-2 focus:ring-[#f3c848] focus:ring-offset-4 focus:ring-offset-[#030403]"
            href={isAdmin ? "/admin" : "/"}
          >
            <span className="grid h-12 w-10 place-items-center rounded-[1.1rem] border border-[#f3c848]/50 bg-[#030403] text-xl leading-none text-[#f3c848] shadow-[inset_0_0_18px_rgba(243,200,72,0.24)]">
              <span className="-mt-0.5">2</span>
              <span className="-mt-2">6</span>
            </span>
            <span className="leading-tight">
              Matchday
              <span className="block text-[0.68rem] font-bold tracking-[0.24em] text-[#f3c848]">
                {isAdmin ? "Admin" : "Commerce"}
              </span>
            </span>
          </Link>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:flex-1">
          <nav aria-label="Primary" className="flex gap-2 overflow-x-auto">
            {links.map((link) => (
              <Link
                className="inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-black text-[#fff8ea]/78 transition hover:bg-white/10 hover:text-[#f3c848] focus:outline-none focus:ring-2 focus:ring-[#f3c848] focus:ring-offset-2 focus:ring-offset-[#030403]"
                href={link.href}
                key={link.href}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {isAdmin || !showBasket ? null : (
              <button
                aria-label={`Open bag with ${basketCount} item${basketCount === 1 ? "" : "s"}`}
                className="matchday-link-button border border-[#f3c848]/35 bg-[#f3c848]/12 text-sm font-black text-[#fff8ea] transition hover:bg-[#f3c848]/20 focus:outline-none focus:ring-2 focus:ring-[#f3c848] focus:ring-offset-2 focus:ring-offset-[#071d18]"
                type="button"
                onClick={onBasketClick}
              >
                Bag · {basketCount} · {basketTotalLabel}
              </button>
            )}
            <UserMenu user={user} />
          </div>
        </div>
      </div>
    </header>
  );
}
