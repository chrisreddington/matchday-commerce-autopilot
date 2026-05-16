import type { TeamCode } from "./tournament";

export type StorefrontTeamTheme = {
  teamCode: TeamCode | null;
  label: string;
  accent: `#${string}`;
  accentText: `#${string}`;
  badgeBackground: `#${string}`;
  badgeText: `#${string}`;
  highlight: `#${string}`;
  surface: `#${string}`;
  motif: string;
};

export const POC_THEME_TEAM_CODES = [
  "USA",
  "ENG",
  "ESP",
  "FRA",
  "GER",
  "BRA",
] as const satisfies readonly TeamCode[];

export const neutralTeamTheme = {
  teamCode: null,
  label: "Matchday",
  accent: "#124734",
  accentText: "#FFFFFF",
  badgeBackground: "#E8F1EC",
  badgeText: "#124734",
  highlight: "#F4C542",
  surface: "#F7F3EA",
  motif: "linear-gradient(135deg, rgba(18, 71, 52, 0.08), rgba(244, 197, 66, 0.12))",
} as const satisfies StorefrontTeamTheme;

const teamThemes = [
  {
    teamCode: "USA",
    label: "USA",
    accent: "#1F4E79",
    accentText: "#FFFFFF",
    badgeBackground: "#E7EEF8",
    badgeText: "#1F4E79",
    highlight: "#B22234",
    surface: "#F4F7FB",
    motif: "linear-gradient(135deg, rgba(31, 78, 121, 0.1), rgba(178, 34, 52, 0.1))",
  },
  {
    teamCode: "ENG",
    label: "England",
    accent: "#C8102E",
    accentText: "#FFFFFF",
    badgeBackground: "#FBE9ED",
    badgeText: "#8F1025",
    highlight: "#FFFFFF",
    surface: "#FAF4F5",
    motif: "linear-gradient(135deg, rgba(200, 16, 46, 0.1), rgba(255, 255, 255, 0.9))",
  },
  {
    teamCode: "ESP",
    label: "Spain",
    accent: "#AA151B",
    accentText: "#FFFFFF",
    badgeBackground: "#FBE8E9",
    badgeText: "#851015",
    highlight: "#F1BF00",
    surface: "#FCF6E5",
    motif: "linear-gradient(135deg, rgba(170, 21, 27, 0.1), rgba(241, 191, 0, 0.16))",
  },
  {
    teamCode: "FRA",
    label: "France",
    accent: "#21468B",
    accentText: "#FFFFFF",
    badgeBackground: "#E8EEF8",
    badgeText: "#21468B",
    highlight: "#D64B4B",
    surface: "#F4F6FA",
    motif: "linear-gradient(135deg, rgba(33, 70, 139, 0.1), rgba(214, 75, 75, 0.1))",
  },
  {
    teamCode: "GER",
    label: "Germany",
    accent: "#1D1D1B",
    accentText: "#FFFFFF",
    badgeBackground: "#ECEBE8",
    badgeText: "#1D1D1B",
    highlight: "#DD0000",
    surface: "#F7F4EB",
    motif: "linear-gradient(135deg, rgba(29, 29, 27, 0.09), rgba(255, 206, 0, 0.16))",
  },
  {
    teamCode: "BRA",
    label: "Brazil",
    accent: "#1B8F3A",
    accentText: "#FFFFFF",
    badgeBackground: "#E8F6EC",
    badgeText: "#116329",
    highlight: "#F7D117",
    surface: "#F4FAED",
    motif: "linear-gradient(135deg, rgba(27, 143, 58, 0.12), rgba(247, 209, 23, 0.18))",
  },
] as const satisfies readonly StorefrontTeamTheme[];

export function listTeamThemes(): readonly StorefrontTeamTheme[] {
  return teamThemes;
}

export function getTeamTheme(teamCode: TeamCode | null | undefined) {
  return teamThemes.find((theme) => theme.teamCode === teamCode) ?? neutralTeamTheme;
}
