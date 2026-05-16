import { describe, expect, it } from "vitest";
import {
  POC_THEME_TEAM_CODES,
  getTeamTheme,
  listTeamThemes,
} from "./team-themes";

describe("team themes", () => {
  it("covers the six product-image POC teams", () => {
    expect(POC_THEME_TEAM_CODES).toEqual([
      "USA",
      "ENG",
      "ESP",
      "FRA",
      "GER",
      "BRA",
    ]);
    expect(listTeamThemes().map((theme) => theme.teamCode)).toEqual(
      POC_THEME_TEAM_CODES,
    );
  });

  it("falls back to the neutral matchday theme for unsupported teams", () => {
    expect(getTeamTheme("JPN")).toMatchObject({
      accent: "#124734",
      label: "Matchday",
      teamCode: null,
    });
  });

  it("returns restrained visual tokens for supported teams", () => {
    expect(getTeamTheme("BRA")).toMatchObject({
      accent: expect.stringMatching(/^#[0-9A-F]{6}$/i),
      badgeBackground: expect.stringMatching(/^#[0-9A-F]{6}$/i),
      highlight: expect.stringMatching(/^#[0-9A-F]{6}$/i),
      label: "Brazil",
      teamCode: "BRA",
    });
  });
});
