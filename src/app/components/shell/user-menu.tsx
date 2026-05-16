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
          className="inline-flex min-h-10 items-center rounded-md px-3 text-sm font-black text-slate-700 transition hover:bg-[#124734]/10 hover:text-[#124734] focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2"
          href="/login"
        >
          Log in
        </Link>
        <Link
          className="inline-flex min-h-10 items-center rounded-md bg-[#124734] px-4 text-sm font-black text-white transition hover:bg-[#0d3426] focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2"
          href="/register"
        >
          Register
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="hidden text-sm font-bold text-slate-700 sm:inline">
        {displayName}
      </span>
      {isMerchandiserLikeUser(user) ? (
        <Link
          className="inline-flex min-h-10 items-center rounded-md bg-[#124734] px-4 text-sm font-black text-white transition hover:bg-[#0d3426] focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2"
          href="/admin"
        >
          Admin
        </Link>
      ) : null}
      <button
        className="inline-flex min-h-10 items-center rounded-md border border-slate-300 px-3 text-sm font-black text-slate-700 transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2"
        type="button"
        onClick={() => void signOut({ callbackUrl: "/" })}
      >
        Log out
      </button>
    </div>
  );
}
