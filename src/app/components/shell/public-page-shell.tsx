import type { ReactNode } from "react";
import TopNavigation from "./top-navigation";
import type { ShellUser } from "./user-menu";

export default function PublicPageShell({
  children,
  user,
}: {
  children: ReactNode;
  user?: ShellUser | null;
}) {
  return (
    <div className="matchday-shell min-h-screen">
      <TopNavigation showBasket={false} user={user} />
      {children}
    </div>
  );
}
