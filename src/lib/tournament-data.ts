export type TournamentFixture = {
  id: string;
  homeTeam: string;
  awayTeam: string;
  group: string;
  kickoffAt: string;
  groupStageOpener: boolean;
};

export const tournamentFixtures: TournamentFixture[] = [
  { id: "england-croatia-2026", homeTeam: "England", awayTeam: "Croatia", group: "Group B", kickoffAt: "2026-06-14T19:00:00.000Z", groupStageOpener: true },
  { id: "usa-germany-2026", homeTeam: "USA", awayTeam: "Germany", group: "Group D", kickoffAt: "2026-06-13T18:00:00.000Z", groupStageOpener: true },
  { id: "spain-argentina-2026", homeTeam: "Spain", awayTeam: "Argentina", group: "Group C", kickoffAt: "2026-06-15T20:00:00.000Z", groupStageOpener: true },
  { id: "france-brazil-2026", homeTeam: "France", awayTeam: "Brazil", group: "Group A", kickoffAt: "2026-06-12T21:00:00.000Z", groupStageOpener: true },
  { id: "netherlands-usa-2026", homeTeam: "Netherlands", awayTeam: "USA", group: "Group D", kickoffAt: "2026-06-18T18:00:00.000Z", groupStageOpener: false },
];

export function getFixtureById(matchId: string) {
  return tournamentFixtures.find((fixture) => fixture.id === matchId) ?? null;
}
