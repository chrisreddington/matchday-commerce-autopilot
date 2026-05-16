import TopNavigation from "../shell/top-navigation";
import type { ReactNode } from "react";
import type { ShellUser } from "../shell/user-menu";

export default function StorefrontShell({
  basketCount = 0,
  basketTotalLabel = "£0.00",
  children,
  onBasketClick,
  user,
}: {
  basketCount?: number;
  basketTotalLabel?: string;
  children: ReactNode;
  onBasketClick?: () => void;
  user?: ShellUser | null;
}) {
  return (
    <div className="matchday-shell">
      <TopNavigation
        basketCount={basketCount}
        basketTotalLabel={basketTotalLabel}
        user={user}
        onBasketClick={onBasketClick}
      />
      {children}
    </div>
  );
}
