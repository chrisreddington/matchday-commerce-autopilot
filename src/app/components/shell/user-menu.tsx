"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";

export type ShellUser = {
  id?: string | null;
  name?: string | null;
  role?: string | null;
};

export function isMerchandiserLikeUser(user: ShellUser | null | undefined) {
  return user?.role === "merchandiser" || user?.role === "admin";
}

export default function UserMenu({ user }: { user?: ShellUser | null }) {
  const displayName = user?.name?.trim() || "Fan";

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          className="matchday-link-button text-sm font-black text-[#fff8ea]/80 transition hover:bg-white/10 hover:text-[#e9be48] focus:outline-none focus:ring-2 focus:ring-[#e9be48] focus:ring-offset-2 focus:ring-offset-[#071d18]"
          href="/login"
        >
          Log in
        </Link>
        <Link
          className="matchday-link-button matchday-button-primary text-sm focus:outline-none focus:ring-2 focus:ring-[#e9be48] focus:ring-offset-2 focus:ring-offset-[#071d18]"
          href="/register"
        >
          Register
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="hidden text-sm font-bold text-[#fff8ea]/82 sm:inline">
        {displayName}
      </span>
      {isMerchandiserLikeUser(user) ? (
        <>
          <span aria-hidden="true" className="hidden text-[#fff8ea]/30 sm:inline">·</span>
          <Link
            className="matchday-link-button matchday-button-primary text-sm focus:outline-none focus:ring-2 focus:ring-[#e9be48] focus:ring-offset-2 focus:ring-offset-[#071d18]"
            href="/admin"
          >
            Admin
          </Link>
        </>
      ) : null}
      <button
        className="matchday-link-button matchday-button-secondary text-sm focus:outline-none focus:ring-2 focus:ring-[#e9be48] focus:ring-offset-2 focus:ring-offset-[#071d18]"
        type="button"
        onClick={() => void signOut({ callbackUrl: "/" })}
      >
        Log out
      </button>
    </div>
  );
}
