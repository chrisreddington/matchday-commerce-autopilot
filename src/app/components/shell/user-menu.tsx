import Link from "next/link";

export type ShellUser = {
  name?: string | null;
  role?: string | null;
};

export function isMerchandiserLikeUser(user: ShellUser | null | undefined) {
  return user?.role === "merchandiser" || user?.role === "admin";
}

export default function UserMenu({ user }: { user?: ShellUser | null }) {
  const displayName = user?.name?.trim() || "Fan";

  return (
    <div className="flex items-center gap-3">
      {user ? (
        <span className="hidden text-sm font-bold text-slate-700 sm:inline">
          {displayName}
        </span>
      ) : null}
      {isMerchandiserLikeUser(user) ? (
        <Link
          className="inline-flex min-h-10 items-center rounded-md bg-[#124734] px-4 text-sm font-black text-white transition hover:bg-[#0d3426] focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2"
          href="/admin"
        >
          Admin
        </Link>
      ) : null}
    </div>
  );
}
