import englandCroatia from "./match-events/england-croatia-2026.json";
import franceBrazil from "./match-events/france-brazil-2026.json";
import spainArgentina from "./match-events/spain-argentina-2026.json";
import usaGermany from "./match-events/usa-germany-2026.json";
import { getFixtureById } from "./tournament-data";

export type MatchEventType = { id: number; name: string };
export type MatchEvent = {
  id: string;
  index: number;
  period: number;
  timestamp: string;
  minute: number;
  second: number;
  type: MatchEventType;
  possession: number;
  possession_team: { name: string };
  team: { name: string };
  player: { name: string };
  location: [number, number];
  pass?: { end_location: [number, number]; outcome?: { name: string } | null; recipient?: { name: string } };
  carry?: { end_location: [number, number] };
  shot?: { statsbomb_xg: number; outcome: { name: string }; end_location: number[] };
  xg?: number;
  bad_behaviour?: { card: { name: string } };
  substitution?: { replacement: { name: string } };
  duel?: { type: { name: string }; outcome: { name: string } };
  foul_committed?: { advantage: boolean };
  set_piece?: { type: { name: string } };
};

export type HistoricalContext = {
  teamTournamentAverages: Record<string, { shots: number; shotsOnTarget: number; xg: number; possession: number; passAccuracy: number; cards: number; tackles: number }>;
  lastHeadToHead: { score: string; date: string; note: string };
  topScorers: Record<string, string[]>;
  recentForm: Record<string, string[]>;
};

export type MatchEventStream = {
  fixture: { id: string; homeTeam: string; awayTeam: string; group: string; kickoffAt: string; seed: number };
  historicalContext: HistoricalContext;
  events: MatchEvent[];
};

const streams: Record<string, MatchEventStream> = {
  "england-croatia-2026": englandCroatia as unknown as MatchEventStream,
  "france-brazil-2026": franceBrazil as unknown as MatchEventStream,
  "spain-argentina-2026": spainArgentina as unknown as MatchEventStream,
  "usa-germany-2026": usaGermany as unknown as MatchEventStream,
};

export const liveMatchIds = Object.keys(streams);

export function getMatchEventStream(matchId: string): MatchEventStream | null {
  return streams[matchId] ?? null;
}

export function hasLiveCoverage(matchId: string) {
  return Boolean(getMatchEventStream(matchId));
}

export function getLiveFixture(matchId: string) {
  const fixture = getFixtureById(matchId);
  const stream = getMatchEventStream(matchId);
  return fixture && stream ? { ...fixture, stream } : null;
}
