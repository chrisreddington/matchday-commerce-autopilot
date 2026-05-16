import type { TeamCode } from "./tournament";

export type StorefrontTeamTheme = {
  teamCode: TeamCode | null;
  label: string;
  accent: `#${string}`;
  secondary: `#${string}`;
  accentText: `#${string}`;
  accentGradient: string;
  badgeBackground: `#${string}`;
  badgeText: `#${string}`;
  highlight: `#${string}`;
  surface: `#${string}`;
  motif: string;
  motifLabel: string;
};

export const POC_THEME_TEAM_CODES = [
  "USA",
  "ENG",
  "ESP",
  "FRA",
  "GER",
  "BRA",
  "ARG",
  "NED",
] as const satisfies readonly TeamCode[];

export const neutralTeamTheme = {
  teamCode: null,
  label: "Matchday",
  accent: "#124734",
  secondary: "#1E6B50",
  accentText: "#FFFFFF",
  accentGradient: "linear-gradient(135deg, #124734 0%, #1E6B50 52%, #F4C542 100%)",
  badgeBackground: "#E8F1EC",
  badgeText: "#124734",
  highlight: "#F4C542",
  surface: "#F7F3EA",
  motif: "linear-gradient(135deg, rgba(18, 71, 52, 0.08), rgba(244, 197, 66, 0.12))",
  motifLabel: "Host city glow",
} as const satisfies StorefrontTeamTheme;

const teamThemes = [
  {
    teamCode: "USA",
    label: "USA",
    accent: "#1F4E79",
    secondary: "#B22234",
    accentText: "#FFFFFF",
    accentGradient: "linear-gradient(135deg, #1F4E79 0%, #2E6FA6 46%, #B22234 100%)",
    badgeBackground: "#E7EEF8",
    badgeText: "#1F4E79",
    highlight: "#B22234",
    surface: "#F4F7FB",
    motif: "linear-gradient(135deg, rgba(31, 78, 121, 0.1), rgba(178, 34, 52, 0.1))",
    motifLabel: "Star-spangled kickoff",
  },
  {
    teamCode: "ENG",
    label: "England",
    accent: "#C8102E",
    secondary: "#324A84",
    accentText: "#FFFFFF",
    accentGradient: "linear-gradient(135deg, #FFFFFF 0%, #F7DDE3 42%, #C8102E 100%)",
    badgeBackground: "#FBE9ED",
    badgeText: "#8F1025",
    highlight: "#FFFFFF",
    surface: "#FAF4F5",
    motif: "linear-gradient(135deg, rgba(200, 16, 46, 0.1), rgba(255, 255, 255, 0.9))",
    motifLabel: "Wembley ribbon",
  },
  {
    teamCode: "ESP",
    label: "Spain",
    accent: "#AA151B",
    secondary: "#F1BF00",
    accentText: "#FFFFFF",
    accentGradient: "linear-gradient(135deg, #AA151B 0%, #D23A26 44%, #F1BF00 100%)",
    badgeBackground: "#FBE8E9",
    badgeText: "#851015",
    highlight: "#F1BF00",
    surface: "#FCF6E5",
    motif: "linear-gradient(135deg, rgba(170, 21, 27, 0.1), rgba(241, 191, 0, 0.16))",
    motifLabel: "Golden tempo",
  },
  {
    teamCode: "FRA",
    label: "France",
    accent: "#21468B",
    secondary: "#D64B4B",
    accentText: "#FFFFFF",
    accentGradient: "linear-gradient(135deg, #21468B 0%, #F7F7F7 52%, #D64B4B 100%)",
    badgeBackground: "#E8EEF8",
    badgeText: "#21468B",
    highlight: "#D64B4B",
    surface: "#F4F6FA",
    motif: "linear-gradient(135deg, rgba(33, 70, 139, 0.1), rgba(214, 75, 75, 0.1))",
    motifLabel: "Tricolour wave",
  },
  {
    teamCode: "GER",
    label: "Germany",
    accent: "#1D1D1B",
    secondary: "#FFCE00",
    accentText: "#FFFFFF",
    accentGradient: "linear-gradient(135deg, #1D1D1B 0%, #DD0000 50%, #FFCE00 100%)",
    badgeBackground: "#ECEBE8",
    badgeText: "#1D1D1B",
    highlight: "#DD0000",
    surface: "#F7F4EB",
    motif: "linear-gradient(135deg, rgba(29, 29, 27, 0.09), rgba(255, 206, 0, 0.16))",
    motifLabel: "Champions stripe",
  },
  {
    teamCode: "BRA",
    label: "Brazil",
    accent: "#1B8F3A",
    secondary: "#1C4FA3",
    accentText: "#FFFFFF",
    accentGradient: "linear-gradient(135deg, #1B8F3A 0%, #F7D117 48%, #1C4FA3 100%)",
    badgeBackground: "#E8F6EC",
    badgeText: "#116329",
    highlight: "#F7D117",
    surface: "#F4FAED",
    motif: "linear-gradient(135deg, rgba(27, 143, 58, 0.12), rgba(247, 209, 23, 0.18))",
    motifLabel: "Carnival curve",
  },
  {
    teamCode: "ARG",
    label: "Argentina",
    accent: "#75AADB",
    secondary: "#F6B40E",
    accentText: "#0B1C2C",
    accentGradient: "linear-gradient(135deg, #75AADB 0%, #FFFFFF 52%, #F6B40E 100%)",
    badgeBackground: "#E8F4FB",
    badgeText: "#1B5F8F",
    highlight: "#F6B40E",
    surface: "#F4FAFD",
    motif: "linear-gradient(135deg, rgba(117, 170, 219, 0.16), rgba(246, 180, 14, 0.14))",
    motifLabel: "Skyline sash",
  },
  {
    teamCode: "NED",
    label: "Netherlands",
    accent: "#F36C21",
    secondary: "#21468B",
    accentText: "#111111",
    accentGradient: "linear-gradient(135deg, #F36C21 0%, #FFB36C 45%, #21468B 100%)",
    badgeBackground: "#FFF0E6",
    badgeText: "#9F3A0F",
    highlight: "#21468B",
    surface: "#FFF7F0",
    motif: "linear-gradient(135deg, rgba(243, 108, 33, 0.16), rgba(33, 70, 139, 0.12))",
    motifLabel: "Oranje surge",
  },
] as const satisfies readonly StorefrontTeamTheme[];

export function listTeamThemes(): readonly StorefrontTeamTheme[] {
  return teamThemes;
}

export function getTeamTheme(teamCode: TeamCode | null | undefined) {
  return teamThemes.find((theme) => theme.teamCode === teamCode) ?? neutralTeamTheme;
}
