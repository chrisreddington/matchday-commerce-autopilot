import Link from "next/link";
import UserMenu, { type ShellUser } from "./user-menu";

const primaryLinks = [
  { href: "#my-matchday", label: "My Matchday" },
  { href: "#groups", label: "Groups" },
  { href: "#fixtures", label: "Fixtures" },
  { href: "#shop", label: "Shop" },
] as const;

export default function TopNavigation({ user }: { user?: ShellUser | null }) {
  return (
    <header className="border-b border-slate-950/10 bg-[#fffaf0]/95 text-slate-950 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link
            className="text-base font-black tracking-normal text-[#124734] focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-4"
            href="/"
          >
            Matchday Commerce
          </Link>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:flex-1">
          <nav aria-label="Primary" className="flex gap-2 overflow-x-auto">
            {primaryLinks.map((link) => (
              <a
                className="inline-flex min-h-10 shrink-0 items-center rounded-md px-3 text-sm font-black text-slate-700 transition hover:bg-[#124734]/10 hover:text-[#124734] focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2"
                href={link.href}
                key={link.href}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <UserMenu user={user} />
        </div>
      </div>
    </header>
  );
}
