"use client";

import { createContext, ReactNode, useContext } from "react";
import { TeamTheme } from "@/lib/team-themes";

type StorefrontTheme = { home: TeamTheme; away: TeamTheme };
const StorefrontThemeContext = createContext<StorefrontTheme | null>(null);

export function StorefrontThemeProvider({ children, value }: { children: ReactNode; value: StorefrontTheme }) {
  return <StorefrontThemeContext.Provider value={value}>{children}</StorefrontThemeContext.Provider>;
}

export function useStorefrontTheme() {
  const theme = useContext(StorefrontThemeContext);
  if (!theme) throw new Error("StorefrontThemeProvider is required");
  return theme;
}
