import { describe, expect, it } from "vitest";
import {
  getMatchById,
  getNextMatchForTeam,
  getTeamByCode,
  listMatches,
  listMatchesForTeam,
  listTeams,
  tournamentMetadata,
} from "./tournament";

const validTeamCodes = new Set(listTeams().map((team) => team.code));

describe("FIFA World Cup 2026 tournament data", () => {
  it("lists the 48 approved qualified teams", () => {
    expect(listTeams()).toHaveLength(48);
    expect(listTeams().map((team) => team.name)).toEqual([
      "Canada",
      "Mexico",
      "USA",
      "Australia",
      "Iraq",
      "IR Iran",
      "Japan",
      "Jordan",
      "Korea Republic",
      "Qatar",
      "Saudi Arabia",
      "Uzbekistan",
      "Algeria",
      "Cabo Verde",
      "Congo DR",
      "Côte d'Ivoire",
      "Egypt",
      "Ghana",
      "Morocco",
      "Senegal",
      "South Africa",
      "Tunisia",
      "Curaçao",
      "Haiti",
      "Panama",
      "Argentina",
      "Brazil",
      "Colombia",
      "Ecuador",
      "Paraguay",
      "Uruguay",
      "New Zealand",
      "Austria",
      "Belgium",
      "Bosnia and Herzegovina",
      "Croatia",
      "Czechia",
      "England",
      "France",
      "Germany",
      "Netherlands",
      "Norway",
      "Portugal",
      "Scotland",
      "Spain",
      "Sweden",
      "Switzerland",
      "Türkiye",
    ]);
  });

  it("finds teams by FIFA code", () => {
    expect(getTeamByCode("ENG")).toMatchObject({
      code: "ENG",
      name: "England",
    });
    expect(getTeamByCode("NOPE")).toBeNull();
  });

  it("lists 104 fixtures matching source metadata", () => {
    expect(listMatches()).toHaveLength(104);
    expect(tournamentMetadata.fixtureCount).toBe(104);
    expect(tournamentMetadata.fixtureCount).toBe(listMatches().length);
  });

  it("keeps every fixture tied to valid team codes or official bracket placeholders", () => {
    for (const match of listMatches()) {
      if (match.homeTeamCode) {
        expect(validTeamCodes.has(match.homeTeamCode)).toBe(true);
      } else {
        expect(match.homeTeamPlaceholder).toMatch(/^(?:[12][A-L]|3[A-L]+|W\d{2,3}|RU\d{2,3})$/);
      }

      if (match.awayTeamCode) {
        expect(validTeamCodes.has(match.awayTeamCode)).toBe(true);
      } else {
        expect(match.awayTeamPlaceholder).toMatch(/^(?:[12][A-L]|3[A-L]+|W\d{2,3}|RU\d{2,3})$/);
      }
    }
  });

  it("stores valid canonical UTC kickoff dates with venue-local metadata", () => {
    for (const match of listMatches()) {
      expect(match.kickoffUtc).toMatch(/Z$/);
      expect(Number.isNaN(Date.parse(match.kickoffUtc))).toBe(false);
      expect(match.venue.timeZone).toMatch(/^[A-Za-z_]+\/[A-Za-z_]+/);
      expect(match.venue.localKickoff).toMatch(/^2026-/);
    }
  });

  it("finds matches by id", () => {
    expect(getMatchById("400021443")).toMatchObject({
      matchNumber: 1,
      homeTeamCode: "MEX",
      awayTeamCode: "RSA",
    });
    expect(getMatchById("unknown")).toBeNull();
  });

  it("returns team matches in chronological order", () => {
    const englandMatches = listMatchesForTeam("ENG");

    expect(englandMatches).toHaveLength(3);
    expect(englandMatches.map((match) => match.matchNumber)).toEqual([22, 45, 67]);
    expect(englandMatches.map((match) => match.kickoffUtc)).toEqual(
      [...englandMatches.map((match) => match.kickoffUtc)].sort(),
    );
  });

  it("finds the next match for a team after a reference date", () => {
    expect(getNextMatchForTeam("ENG", new Date("2026-06-18T00:00:00Z"))).toMatchObject({
      matchNumber: 45,
    });
    expect(getNextMatchForTeam("ENG", new Date("2026-07-01T00:00:00Z"))).toBeNull();
  });
});
