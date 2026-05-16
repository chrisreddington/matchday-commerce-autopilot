export type LiveEventTypeName =
  | "Ball Receipt"
  | "Carry"
  | "Duel"
  | "Foul Committed"
  | "Goal Keeper"
  | "Half End"
  | "Half Start"
  | "Pass"
  | "Pressure"
  | "Shot"
  | "Substitution";

export type LiveTeamRef = { id: number; name: string };
export type LivePlayerRef = { id: number; name: string };
export type LiveLocation = [number, number] | [number, number, number];

export type LiveMatchEvent = {
  carry?: { end_location: LiveLocation };
  duel?: { outcome: { id: number; name: string } | null; type: { id: number; name: string } };
  foul_committed?: { card?: { id: number; name: string } };
  id: string;
  index: number;
  location?: LiveLocation;
  minute: number;
  pass?: {
    end_location: LiveLocation;
    outcome: { id: number; name: string } | null;
    recipient?: LivePlayerRef;
    type?: { id: number; name: string };
  };
  period: 1 | 2 | 3;
  player?: LivePlayerRef;
  pressure?: Record<string, never>;
  second: number;
  shot?: {
    end_location: LiveLocation;
    outcome: { id: number; name: string };
    statsbomb_xg: number;
  };
  substitution?: { replacement: LivePlayerRef };
  team: LiveTeamRef;
  timestamp: string;
  type: { id: number; name: LiveEventTypeName };
};

export type LiveTeamAverages = {
  passAccuracy: number;
  possession: number;
  shots: number;
  tackles: number;
  xg: number;
};

export type LiveMatchContext = {
  lastHeadToHead: string;
  recentForm: { away: string[]; home: string[] };
  teamAverages: {
    away: LiveTeamAverages;
    home: LiveTeamAverages;
  };
  topScorers: { away: string[]; home: string[] };
  tournamentImpact: string[];
};

export type LiveMatchPackage = {
  context: LiveMatchContext;
  events: LiveMatchEvent[];
  fixture: {
    awayTeamCode: string | null;
    awayTeamName: string | null;
    homeTeamCode: string | null;
    homeTeamName: string | null;
    id: string;
    kickoffUtc: string;
  };
  generated: {
    eventCount: number;
    generatorVersion: string;
    scoreline: { away: number; home: number };
    seed: string;
  };
};

export function validateLiveMatchPackage(value: unknown): LiveMatchPackage {
  if (!isRecord(value)) {
    throw new Error("Live match package must be an object");
  }

  const events = readArray(value.events, "events") as LiveMatchEvent[];

  events.forEach(validateEvent);

  return {
    context: readContext(value.context),
    events,
    fixture: readRecord(value.fixture, "fixture") as LiveMatchPackage["fixture"],
    generated: readRecord(value.generated, "generated") as LiveMatchPackage["generated"],
  };
}

function validateEvent(event: LiveMatchEvent) {
  if (!event.id || !Number.isInteger(event.index)) {
    throw new Error("Live event id and index are required");
  }

  if (event.location) {
    validateLocation(event.location, "Event location");
  }

  if (event.pass) {
    validateLocation(event.pass.end_location, "Pass end location");
  }

  if (event.carry) {
    validateLocation(event.carry.end_location, "Carry end location");
  }

  if (event.shot) {
    validateLocation(event.shot.end_location, "Shot end location");
    if (event.shot.statsbomb_xg < 0 || event.shot.statsbomb_xg > 1) {
      throw new Error("Shot xG must be between 0 and 1");
    }
  }
}

function validateLocation(location: LiveLocation, label: string) {
  const [x, y] = location;

  if (x < 0 || x > 120 || y < 0 || y > 80) {
    throw new Error(`${label} must be inside a 120 by 80 pitch`);
  }
}

function readContext(value: unknown): LiveMatchContext {
  return readRecord(value, "context") as LiveMatchContext;
}

function readArray(value: unknown, label: string) {
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be an array`);
  }
  return value;
}

function readRecord(value: unknown, label: string) {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
