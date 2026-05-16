import type { CSSProperties, ReactNode } from "react";
import { getTeamTheme } from "@/lib/team-themes";
import type { TeamCode } from "@/lib/tournament";

type ThemeProviderProps = {
  children: ReactNode;
  className?: string;
  teamCode?: TeamCode | null;
};

type StorefrontThemeStyle = CSSProperties & {
  "--matchday-accent": string;
  "--matchday-secondary": string;
  "--matchday-accent-text": string;
  "--matchday-accent-gradient": string;
  "--matchday-badge-bg": string;
  "--matchday-badge-text": string;
  "--matchday-highlight": string;
  "--matchday-surface": string;
  "--matchday-motif": string;
};

export function StorefrontThemeProvider({
  children,
  className,
  teamCode,
}: ThemeProviderProps) {
  const theme = getTeamTheme(teamCode);
  const style: StorefrontThemeStyle = {
    "--matchday-accent": theme.accent,
    "--matchday-secondary": theme.secondary,
    "--matchday-accent-text": theme.accentText,
    "--matchday-accent-gradient": theme.accentGradient,
    "--matchday-badge-bg": theme.badgeBackground,
    "--matchday-badge-text": theme.badgeText,
    "--matchday-highlight": theme.highlight,
    "--matchday-surface": theme.surface,
    "--matchday-motif": theme.motif,
  };

  return (
    <div
      className={className}
      data-matchday-theme={theme.teamCode ?? "neutral"}
      style={style}
    >
      {children}
    </div>
  );
}
