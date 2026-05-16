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

const liveEventTypeNames = [
  "Ball Receipt",
  "Carry",
  "Duel",
  "Foul Committed",
  "Goal Keeper",
  "Half End",
  "Half Start",
  "Pass",
  "Pressure",
  "Shot",
  "Substitution",
] as const satisfies readonly LiveEventTypeName[];

export function validateLiveMatchPackage(value: unknown): LiveMatchPackage {
  const packageValue = readRecord(value, "Live match package");
  const events = readArray(packageValue.events, "events").map(readEvent);
  const generated = readGenerated(packageValue.generated);

  if (generated.eventCount !== events.length) {
    throw new Error("generated.eventCount must match events length");
  }

  return {
    context: readContext(packageValue.context),
    events,
    fixture: readFixture(packageValue.fixture),
    generated,
  };
}

function readEvent(value: unknown): LiveMatchEvent {
  const event = readRecord(value, "event");
  const liveEvent: LiveMatchEvent = {
    id: readNonEmptyString(event.id, "event.id"),
    index: readInteger(event.index, "event.index"),
    minute: readInteger(event.minute, "event.minute"),
    period: readPeriod(event.period),
    second: readInteger(event.second, "event.second"),
    team: readRef(event.team, "event.team"),
    timestamp: readNonEmptyString(event.timestamp, "event.timestamp"),
    type: readEventType(event.type),
  };

  if (event.location !== undefined) {
    liveEvent.location = validateLocation(event.location, "Event location");
  }

  if (event.player !== undefined) {
    liveEvent.player = readRef(event.player, "event.player");
  }

  if (event.pass !== undefined) {
    liveEvent.pass = readPass(event.pass);
  }

  if (event.carry !== undefined) {
    liveEvent.carry = readCarry(event.carry);
  }

  if (event.duel !== undefined) {
    liveEvent.duel = readDuel(event.duel);
  }

  if (event.foul_committed !== undefined) {
    liveEvent.foul_committed = readFoulCommitted(event.foul_committed);
  }

  if (event.pressure !== undefined) {
    readRecord(event.pressure, "event.pressure");
    liveEvent.pressure = {};
  }

  if (event.shot !== undefined) {
    liveEvent.shot = readShot(event.shot);
  }

  if (event.substitution !== undefined) {
    liveEvent.substitution = readSubstitution(event.substitution);
  }

  return liveEvent;
}

function readPass(value: unknown): LiveMatchEvent["pass"] {
  const pass = readRecord(value, "event.pass");
  const livePass: NonNullable<LiveMatchEvent["pass"]> = {
    end_location: validateLocation(pass.end_location, "Pass end location"),
    outcome: readNullableRef(pass.outcome, "event.pass.outcome"),
  };

  if (pass.recipient !== undefined) {
    livePass.recipient = readRef(pass.recipient, "event.pass.recipient");
  }

  if (pass.type !== undefined) {
    livePass.type = readRef(pass.type, "event.pass.type");
  }

  return livePass;
}

function readCarry(value: unknown): NonNullable<LiveMatchEvent["carry"]> {
  const carry = readRecord(value, "event.carry");

  return {
    end_location: validateLocation(carry.end_location, "Carry end location"),
  };
}

function readDuel(value: unknown): NonNullable<LiveMatchEvent["duel"]> {
  const duel = readRecord(value, "event.duel");

  return {
    outcome: readNullableRef(duel.outcome, "event.duel.outcome"),
    type: readRef(duel.type, "event.duel.type"),
  };
}

function readFoulCommitted(value: unknown): NonNullable<LiveMatchEvent["foul_committed"]> {
  const foul = readRecord(value, "event.foul_committed");

  if (foul.card === undefined) {
    return {};
  }

  return {
    card: readRef(foul.card, "event.foul_committed.card"),
  };
}

function readShot(value: unknown): NonNullable<LiveMatchEvent["shot"]> {
  const shot = readRecord(value, "event.shot");
  const statsbombXg = readFiniteNumber(shot.statsbomb_xg, "Shot xG");

  if (statsbombXg < 0 || statsbombXg > 1) {
    throw new Error("Shot xG must be between 0 and 1");
  }

  return {
    end_location: validateLocation(shot.end_location, "Shot end location"),
    outcome: readRef(shot.outcome, "event.shot.outcome"),
    statsbomb_xg: statsbombXg,
  };
}

function readSubstitution(value: unknown): NonNullable<LiveMatchEvent["substitution"]> {
  const substitution = readRecord(value, "event.substitution");

  return {
    replacement: readRef(substitution.replacement, "event.substitution.replacement"),
  };
}

function readEventType(value: unknown): LiveMatchEvent["type"] {
  const type = readRecord(value, "event.type");
  const name = readNonEmptyString(type.name, "event.type.name");

  if (!liveEventTypeNames.includes(name as LiveEventTypeName)) {
    throw new Error(`Event type must be one of ${liveEventTypeNames.join(", ")}`);
  }

  return {
    id: readInteger(type.id, "event.type.id"),
    name: name as LiveEventTypeName,
  };
}

function readFixture(value: unknown): LiveMatchPackage["fixture"] {
  const fixture = readRecord(value, "fixture");

  return {
    awayTeamCode: readNullableString(fixture.awayTeamCode, "fixture.awayTeamCode"),
    awayTeamName: readNullableString(fixture.awayTeamName, "fixture.awayTeamName"),
    homeTeamCode: readNullableString(fixture.homeTeamCode, "fixture.homeTeamCode"),
    homeTeamName: readNullableString(fixture.homeTeamName, "fixture.homeTeamName"),
    id: readNonEmptyString(fixture.id, "fixture.id"),
    kickoffUtc: readNonEmptyString(fixture.kickoffUtc, "fixture.kickoffUtc"),
  };
}

function readGenerated(value: unknown): LiveMatchPackage["generated"] {
  const generated = readRecord(value, "generated");
  const scoreline = readRecord(generated.scoreline, "generated.scoreline");

  return {
    eventCount: readNonNegativeInteger(generated.eventCount, "generated.eventCount"),
    generatorVersion: readNonEmptyString(generated.generatorVersion, "generated.generatorVersion"),
    scoreline: {
      away: readNonNegativeInteger(scoreline.away, "generated.scoreline.away"),
      home: readNonNegativeInteger(scoreline.home, "generated.scoreline.home"),
    },
    seed: readNonEmptyString(generated.seed, "generated.seed"),
  };
}

function readContext(value: unknown): LiveMatchContext {
  const context = readRecord(value, "context");
  const recentForm = readRecord(context.recentForm, "context.recentForm");
  const teamAverages = readRecord(context.teamAverages, "context.teamAverages");
  const topScorers = readRecord(context.topScorers, "context.topScorers");

  return {
    lastHeadToHead: readNonEmptyString(context.lastHeadToHead, "context.lastHeadToHead"),
    recentForm: {
      away: readStringArray(recentForm.away, "context.recentForm.away"),
      home: readStringArray(recentForm.home, "context.recentForm.home"),
    },
    teamAverages: {
      away: readTeamAverages(teamAverages.away, "context.teamAverages.away"),
      home: readTeamAverages(teamAverages.home, "context.teamAverages.home"),
    },
    topScorers: {
      away: readStringArray(topScorers.away, "context.topScorers.away"),
      home: readStringArray(topScorers.home, "context.topScorers.home"),
    },
    tournamentImpact: readStringArray(context.tournamentImpact, "context.tournamentImpact"),
  };
}

function readTeamAverages(value: unknown, label: string): LiveTeamAverages {
  const averages = readRecord(value, label);

  return {
    passAccuracy: readFiniteNumber(averages.passAccuracy, `${label}.passAccuracy`),
    possession: readFiniteNumber(averages.possession, `${label}.possession`),
    shots: readFiniteNumber(averages.shots, `${label}.shots`),
    tackles: readFiniteNumber(averages.tackles, `${label}.tackles`),
    xg: readFiniteNumber(averages.xg, `${label}.xg`),
  };
}

function validateLocation(value: unknown, label: string): LiveLocation {
  if (!Array.isArray(value) || (value.length !== 2 && value.length !== 3)) {
    throw new Error(`${label} must include two or three finite numeric coordinates`);
  }

  value.forEach((coordinate) => {
    if (typeof coordinate !== "number" || !Number.isFinite(coordinate)) {
      throw new Error(`${label} must include two or three finite numeric coordinates`);
    }
  });

  const location = value as LiveLocation;
  const [x, y] = location;

  if (x < 0 || x > 120 || y < 0 || y > 80) {
    throw new Error(`${label} must be inside a 120 by 80 pitch`);
  }

  return location;
}

function readRef(value: unknown, label: string): LiveTeamRef {
  const ref = readRecord(value, label);

  return {
    id: readInteger(ref.id, `${label}.id`),
    name: readNonEmptyString(ref.name, `${label}.name`),
  };
}

function readNullableRef(value: unknown, label: string): LivePlayerRef | null {
  if (value === null) {
    return null;
  }

  return readRef(value, label);
}

function readArray(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be an array`);
  }

  return value;
}

function readStringArray(value: unknown, label: string): string[] {
  const values = readArray(value, label);

  if (!values.every((item) => typeof item === "string")) {
    throw new Error(`${label} must be an array of strings`);
  }

  return values;
}

function readRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }

  return value;
}

function readNonEmptyString(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${label} must be a non-empty string`);
  }

  return value;
}

function readNullableString(value: unknown, label: string): string | null {
  if (value === null) {
    return null;
  }

  if (typeof value !== "string") {
    throw new Error(`${label} must be a string or null`);
  }

  return value;
}

function readInteger(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new Error(`${label} must be an integer`);
  }

  return value;
}

function readNonNegativeInteger(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer`);
  }

  return value;
}

function readFiniteNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number`);
  }

  return value;
}

function readPeriod(value: unknown): LiveMatchEvent["period"] {
  if (value !== 1 && value !== 2 && value !== 3) {
    throw new Error("event.period must be 1, 2, or 3");
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
