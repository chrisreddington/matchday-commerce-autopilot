import { describe, expect, it } from "vitest";
import {
  POC_THEME_TEAM_CODES,
  getTeamTheme,
  listTeamThemes,
  neutralTeamTheme,
} from "./team-themes";

describe("team themes", () => {
  it("covers the eight storefront theme POC teams", () => {
    expect(POC_THEME_TEAM_CODES).toEqual([
      "USA",
      "ENG",
      "ESP",
      "FRA",
      "GER",
      "BRA",
      "ARG",
      "NED",
    ]);
    expect(listTeamThemes().map((theme) => theme.teamCode)).toEqual(
      POC_THEME_TEAM_CODES,
    );
  });

  it("falls back to the neutral matchday theme for unsupported or empty teams", () => {
    expect(getTeamTheme("JPN")).toBe(neutralTeamTheme);
    expect(getTeamTheme(null)).toBe(neutralTeamTheme);
    expect(getTeamTheme(undefined)).toBe(neutralTeamTheme);
    expect(neutralTeamTheme).toMatchObject({
      accent: "#124734",
      accentGradient: expect.stringContaining("linear-gradient"),
      label: "Matchday",
      motifLabel: "Host city glow",
      secondary: "#1E6B50",
      teamCode: null,
    });
  });

  it("returns brand-safe World Cup 26 inspired tokens for every supported team", () => {
    const expected = {
      USA: ["USA", "Star-spangled kickoff"],
      ENG: ["England", "Wembley ribbon"],
      ESP: ["Spain", "Golden tempo"],
      FRA: ["France", "Tricolour wave"],
      GER: ["Germany", "Champions stripe"],
      BRA: ["Brazil", "Carnival curve"],
      ARG: ["Argentina", "Skyline sash"],
      NED: ["Netherlands", "Oranje surge"],
    } as const;

    for (const teamCode of POC_THEME_TEAM_CODES) {
      const [label, motifLabel] = expected[teamCode];

      expect(getTeamTheme(teamCode)).toMatchObject({
        accent: expect.stringMatching(/^#[0-9A-F]{6}$/i),
        accentGradient: expect.stringContaining("linear-gradient"),
        badgeBackground: expect.stringMatching(/^#[0-9A-F]{6}$/i),
        highlight: expect.stringMatching(/^#[0-9A-F]{6}$/i),
        label,
        motif: expect.stringContaining("linear-gradient"),
        motifLabel,
        secondary: expect.stringMatching(/^#[0-9A-F]{6}$/i),
        teamCode,
      });
    }
  });
});
