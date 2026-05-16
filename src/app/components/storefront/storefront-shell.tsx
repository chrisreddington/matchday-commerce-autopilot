import TopNavigation from "../shell/top-navigation";
import type { ReactNode } from "react";
import type { ShellUser } from "../shell/user-menu";

export default function StorefrontShell({
  children,
  user,
}: {
  children: ReactNode;
  user?: ShellUser | null;
}) {
  return (
    <div className="min-h-screen bg-[#f7f3ea] text-slate-950">
      <TopNavigation user={user} />
      {children}
    </div>
  );
}
