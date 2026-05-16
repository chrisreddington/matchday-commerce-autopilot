export type TeamCode = "ENG" | "CRO" | "USA" | "ESP" | "FRA" | "GER" | "BRA" | "ARG" | "NED";

export type TeamTheme = {
  code: TeamCode;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
};

export const teamThemes: Record<TeamCode, TeamTheme> = {
  ENG: { code: "ENG", name: "England", primary: "#ffffff", secondary: "#d71920", accent: "#0b1f3a" },
  CRO: { code: "CRO", name: "Croatia", primary: "#d71920", secondary: "#ffffff", accent: "#004c99" },
  USA: { code: "USA", name: "USA", primary: "#3c3b6e", secondary: "#b22234", accent: "#ffffff" },
  ESP: { code: "ESP", name: "Spain", primary: "#c60b1e", secondary: "#ffc400", accent: "#1f2937" },
  FRA: { code: "FRA", name: "France", primary: "#1d4ed8", secondary: "#ffffff", accent: "#ef4444" },
  GER: { code: "GER", name: "Germany", primary: "#111827", secondary: "#ffffff", accent: "#facc15" },
  BRA: { code: "BRA", name: "Brazil", primary: "#16a34a", secondary: "#facc15", accent: "#1d4ed8" },
  ARG: { code: "ARG", name: "Argentina", primary: "#75aadb", secondary: "#ffffff", accent: "#facc15" },
  NED: { code: "NED", name: "Netherlands", primary: "#f97316", secondary: "#ffffff", accent: "#1d4ed8" },
};

export function getTeamTheme(teamName: string) {
  const entry = Object.values(teamThemes).find((theme) => theme.name === teamName);
  if (!entry) {
    throw new Error(`No hardcoded theme for ${teamName}`);
  }
  return entry;
}
