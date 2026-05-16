import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const generatorVersion = "1";
const coveredMatchIds = ["400021507", "400021458", "400021456", "400021464"];
const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(repoRoot, "src", "lib", "match-events");
const tournamentDataPath = path.join(repoRoot, "src", "lib", "tournament-data.ts");

const eventTypes = {
  ballReceipt: { id: 42, name: "Ball Receipt" },
  carry: { id: 43, name: "Carry" },
  duel: { id: 4, name: "Duel" },
  foul: { id: 22, name: "Foul Committed" },
  goalkeeper: { id: 23, name: "Goal Keeper" },
  halfEnd: { id: 34, name: "Half End" },
  halfStart: { id: 18, name: "Half Start" },
  pass: { id: 30, name: "Pass" },
  pressure: { id: 17, name: "Pressure" },
  shot: { id: 16, name: "Shot" },
  substitution: { id: 19, name: "Substitution" },
};

await mkdir(outputDir, { recursive: true });

const matches = await loadMatchesFromTournamentData();
const manifest = { generatorVersion, matches: [] };

for (const matchId of coveredMatchIds) {
  const match = matches.find((candidate) => candidate.id === matchId);

  if (!match) {
    throw new Error(`Unknown fixture ${matchId}`);
  }

  const seed = seedForFixture(match);
  const fixtureHash = fixtureHashFor(match);
  const random = mulberry32(Number.parseInt(seed.slice(0, 8), 16));
  const eventCount = 360 + Math.floor(random() * 90);
  const packageJson = buildMatchPackage({ eventCount, fixtureHash, match, random, seed });

  manifest.matches.push({
    eventCount: packageJson.events.length,
    fixtureHash,
    generatorVersion,
    matchId,
    scoreline: packageJson.generated.scoreline,
    seed,
  });

  await writeJson(path.join(outputDir, `${matchId}.json`), packageJson);
}

await writeJson(path.join(outputDir, "manifest.json"), manifest);

function buildMatchPackage({ eventCount, fixtureHash, match, random, seed }) {
  const homeTeam = { id: stableTeamId(match.homeTeamCode), name: requiredTeamName(match.homeTeamName, match.id) };
  const awayTeam = { id: stableTeamId(match.awayTeamCode), name: requiredTeamName(match.awayTeamName, match.id) };
  const teams = { away: awayTeam, home: homeTeam };
  const scoreline = {
    away: Math.floor(random() * 3),
    home: Math.floor(random() * 3),
  };
  const halfEndIndex = Math.floor(eventCount / 2);
  const reservedSlots = new Set([1, halfEndIndex, halfEndIndex + 1]);
  const goalSlots = buildGoalSlots({ eventCount, random, reservedSlots, scoreline });
  const forcedShotIndex = chooseOpenSlot({
    eventCount,
    preferred: Math.floor(eventCount * 0.72),
    reservedSlots,
    takenSlots: goalSlots,
  });
  const forcedSubstitutionIndex = chooseOpenSlot({
    eventCount,
    preferred: Math.floor(eventCount * 0.64),
    reservedSlots,
    takenSlots: goalSlots,
  });
  const forcedGoalKickIndex = chooseOpenSlot({
    eventCount,
    preferred: Math.floor(eventCount * 0.42),
    reservedSlots: new Set([...reservedSlots, forcedShotIndex, forcedSubstitutionIndex]),
    takenSlots: goalSlots,
  });
  const events = [];

  for (let index = 1; index <= eventCount; index += 1) {
    const eventKind = chooseEventKind({
      forcedGoalKickIndex,
      forcedShotIndex,
      forcedSubstitutionIndex,
      goalSlots,
      halfEndIndex,
      index,
      random,
    });
    const side = goalSlots.get(index) ?? chooseTeamSide(random);
    const team = teams[side];
    const timing = eventTiming(index, eventCount, halfEndIndex);

    events.push(buildEvent({ eventKind, index, match, random, team, timing }));
  }

  return {
    context: buildContext({ fixtureHash, match, random }),
    events,
    fixture: {
      awayTeamCode: match.awayTeamCode,
      awayTeamName: match.awayTeamName,
      homeTeamCode: match.homeTeamCode,
      homeTeamName: match.homeTeamName,
      id: match.id,
      kickoffUtc: match.kickoffUtc,
    },
    generated: {
      eventCount: events.length,
      generatorVersion,
      scoreline,
      seed,
    },
  };
}

function buildGoalSlots({ eventCount, random, reservedSlots, scoreline }) {
  const slots = new Map();

  for (let homeGoal = 0; homeGoal < scoreline.home; homeGoal += 1) {
    slots.set(nextGoalSlot({ eventCount, random, reservedSlots, slots }), "home");
  }

  for (let awayGoal = 0; awayGoal < scoreline.away; awayGoal += 1) {
    slots.set(nextGoalSlot({ eventCount, random, reservedSlots, slots }), "away");
  }

  return slots;
}

function nextGoalSlot({ eventCount, random, reservedSlots, slots }) {
  const firstOpenSlot = 24;
  const lastOpenSlot = eventCount - 20;
  let slot = firstOpenSlot + Math.floor(random() * (lastOpenSlot - firstOpenSlot));

  while (reservedSlots.has(slot) || slots.has(slot)) {
    slot += 1;

    if (slot > lastOpenSlot) {
      slot = firstOpenSlot;
    }
  }

  return slot;
}

function chooseOpenSlot({ eventCount, preferred, reservedSlots, takenSlots }) {
  let slot = clamp(preferred, 2, eventCount - 2);

  while (reservedSlots.has(slot) || takenSlots.has(slot)) {
    slot += 1;

    if (slot >= eventCount) {
      slot = 2;
    }
  }

  return slot;
}

function chooseEventKind({
  forcedGoalKickIndex,
  forcedShotIndex,
  forcedSubstitutionIndex,
  goalSlots,
  halfEndIndex,
  index,
  random,
}) {
  if (index === 1 || index === halfEndIndex + 1) {
    return "half-start";
  }

  if (index === halfEndIndex) {
    return "half-end";
  }

  if (goalSlots.has(index)) {
    return "goal";
  }

  if (index === forcedShotIndex) {
    return "shot";
  }

  if (index === forcedSubstitutionIndex) {
    return "substitution";
  }

  if (index === forcedGoalKickIndex) {
    return "goal-kick";
  }

  const roll = random();

  if (roll < 0.38) return "pass";
  if (roll < 0.52) return "carry";
  if (roll < 0.62) return "ball-receipt";
  if (roll < 0.72) return "pressure";
  if (roll < 0.81) return "duel";
  if (roll < 0.88) return "foul";
  if (roll < 0.93) return "shot";
  if (roll < 0.96) return "substitution";
  if (roll < 0.985) return "set-piece";
  return "goalkeeper";
}

function buildEvent({ eventKind, index, match, random, team, timing }) {
  if (eventKind === "half-start" || eventKind === "half-end") {
    return {
      id: stableEventId(match.id, index, eventKind),
      index,
      minute: timing.minute,
      period: timing.period,
      second: timing.second,
      team,
      timestamp: timestamp(timing.minute, timing.second),
      type: eventKind === "half-start" ? eventTypes.halfStart : eventTypes.halfEnd,
    };
  }

  const location = randomLocation(random);
  const base = {
    id: stableEventId(match.id, index, eventKind),
    index,
    location,
    minute: timing.minute,
    period: timing.period,
    player: playerFor(team, index),
    second: timing.second,
    team,
    timestamp: timestamp(timing.minute, timing.second),
  };

  if (eventKind === "goal" || eventKind === "shot") {
    const isHomeTeam = team.name === match.homeTeamName;
    const outcome = eventKind === "goal" ? { id: 97, name: "Goal" } : shotOutcome(random);

    return {
      ...base,
      location: attackingLocation(random, isHomeTeam),
      shot: {
        end_location: isHomeTeam ? [120, 40, 1.2] : [0, 40, 1.2],
        outcome,
        statsbomb_xg: round2(0.04 + random() * (eventKind === "goal" ? 0.52 : 0.24)),
      },
      type: eventTypes.shot,
    };
  }

  if (eventKind === "carry") {
    return {
      ...base,
      carry: { end_location: nearbyLocation(location, random) },
      type: eventTypes.carry,
    };
  }

  if (eventKind === "ball-receipt") {
    return {
      ...base,
      type: eventTypes.ballReceipt,
    };
  }

  if (eventKind === "pressure") {
    return {
      ...base,
      pressure: {},
      type: eventTypes.pressure,
    };
  }

  if (eventKind === "duel") {
    const won = random() > 0.48;

    return {
      ...base,
      duel: {
        outcome: { id: won ? 4 : 13, name: won ? "Won" : "Lost" },
        type: { id: 11, name: "Tackle" },
      },
      type: eventTypes.duel,
    };
  }

  if (eventKind === "foul") {
    return {
      ...base,
      foul_committed: random() > 0.82 ? { card: { id: 7, name: "Yellow Card" } } : {},
      type: eventTypes.foul,
    };
  }

  if (eventKind === "substitution") {
    return {
      ...base,
      substitution: { replacement: playerFor(team, index + 100) },
      type: eventTypes.substitution,
    };
  }

  if (eventKind === "goalkeeper") {
    return {
      ...base,
      location: goalkeeperLocation(random, team.name === match.homeTeamName),
      type: eventTypes.goalkeeper,
    };
  }

  return {
    ...base,
    pass: {
      end_location: nearbyLocation(location, random),
      outcome: random() > 0.84 ? { id: 9, name: "Incomplete" } : null,
      recipient: playerFor(team, index + 1),
      type: eventKind === "goal-kick" ? { id: 64, name: "Goal Kick" } : setPieceTypeFor(eventKind, random),
    },
    type: eventTypes.pass,
  };
}

function eventTiming(index, eventCount, halfEndIndex) {
  if (index === halfEndIndex) {
    return { minute: 45, period: 1, second: 0 };
  }

  if (index === halfEndIndex + 1) {
    return { minute: 45, period: 2, second: 0 };
  }

  if (index < halfEndIndex) {
    const progress = (index - 1) / Math.max(1, halfEndIndex - 2);
    const elapsedSeconds = Math.min(45 * 60, Math.floor(progress * 45 * 60));

    return {
      minute: Math.floor(elapsedSeconds / 60),
      period: 1,
      second: elapsedSeconds % 60,
    };
  }

  const secondHalfEvents = eventCount - halfEndIndex - 1;
  const progress = (index - halfEndIndex - 1) / Math.max(1, secondHalfEvents - 1);
  const elapsedSeconds = Math.min(95 * 60, 45 * 60 + Math.floor(progress * 50 * 60));

  return {
    minute: Math.floor(elapsedSeconds / 60),
    period: 2,
    second: elapsedSeconds % 60,
  };
}

function buildContext({ fixtureHash, match, random }) {
  const homeSyntheticGoals = Math.floor(random() * 4);
  const awaySyntheticGoals = Math.floor(random() * 4);

  return {
    lastHeadToHead: `Synthetic demo context: ${match.homeTeamName} ${homeSyntheticGoals}-${awaySyntheticGoals} ${match.awayTeamName}`,
    recentForm: {
      away: form(random),
      home: form(random),
    },
    teamAverages: {
      away: teamAverages(random),
      home: teamAverages(random),
    },
    topScorers: {
      away: seedDerivedScorers(match.awayTeamName, random),
      home: seedDerivedScorers(match.homeTeamName, random),
    },
    tournamentImpact: [
      `Synthetic demo context ${fixtureHash.slice(0, 8)}: winner takes early control of Group ${match.group}.`,
      `${match.homeTeamName} and ${match.awayTeamName} are modelled from the local World Cup 2026 fixture list only.`,
    ],
  };
}

function teamAverages(random) {
  return {
    passAccuracy: 78 + Math.floor(random() * 12),
    possession: 44 + Math.floor(random() * 14),
    shots: 8 + Math.floor(random() * 8),
    tackles: 12 + Math.floor(random() * 8),
    xg: round2(0.8 + random() * 1.4),
  };
}

function form(random) {
  const marks = ["W", "D", "L"];

  return Array.from({ length: 5 }, () => marks[Math.floor(random() * marks.length)]);
}

function seedDerivedScorers(teamName, random) {
  const shirtNumbers = [
    7 + Math.floor(random() * 4),
    9 + Math.floor(random() * 5),
  ];

  return shirtNumbers.map((shirtNumber) => `${teamName} Player ${shirtNumber}`);
}

function playerFor(team, index) {
  return {
    id: team.id * 100 + (index % 23),
    name: `${team.name} Player ${(index % 23) + 1}`,
  };
}

function setPieceTypeFor(eventKind, random) {
  if (eventKind !== "set-piece") {
    return undefined;
  }

  const setPieces = [
    { id: 61, name: "Corner" },
    { id: 62, name: "Free Kick" },
    { id: 63, name: "Throw-in" },
    { id: 64, name: "Goal Kick" },
  ];

  return setPieces[Math.floor(random() * setPieces.length)];
}

function shotOutcome(random) {
  return random() > 0.55 ? { id: 100, name: "Saved" } : { id: 98, name: "Off T" };
}

function randomLocation(random) {
  return [Math.round(random() * 120), Math.round(random() * 80)];
}

function attackingLocation(random, isHomeTeam) {
  const x = isHomeTeam ? 86 + random() * 30 : 4 + random() * 30;

  return [Math.round(x), Math.round(20 + random() * 40)];
}

function goalkeeperLocation(random, isHomeTeam) {
  const x = isHomeTeam ? 3 + random() * 14 : 103 + random() * 14;

  return [Math.round(x), Math.round(22 + random() * 36)];
}

function nearbyLocation([x, y], random) {
  return [
    clamp(Math.round(x + random() * 20 - 10), 0, 120),
    clamp(Math.round(y + random() * 16 - 8), 0, 80),
  ];
}

function chooseTeamSide(random) {
  return random() > 0.48 ? "home" : "away";
}

function timestamp(minute, second) {
  return `00:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}.000`;
}

function seedForFixture(match) {
  return createHash("sha256")
    .update(`${match.id}|${match.homeTeamCode}|${match.awayTeamCode}|${match.kickoffUtc}|${generatorVersion}`)
    .digest("hex");
}

function fixtureHashFor(match) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        awayTeamCode: match.awayTeamCode,
        group: match.group,
        homeTeamCode: match.homeTeamCode,
        id: match.id,
        kickoffUtc: match.kickoffUtc,
        stage: match.stage,
      }),
    )
    .digest("hex");
}

function stableTeamId(code) {
  return Number.parseInt(createHash("sha256").update(String(code)).digest("hex").slice(0, 6), 16);
}

function stableEventId(matchId, index, eventKind) {
  return createHash("sha256").update(`${matchId}|${index}|${eventKind}|${generatorVersion}`).digest("hex");
}

function requiredTeamName(teamName, matchId) {
  if (!teamName) {
    throw new Error(`Fixture ${matchId} must have concrete team names for live event generation`);
  }

  return teamName;
}

function round2(value) {
  return Number(value.toFixed(2));
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function mulberry32(seed) {
  return function random() {
    let state = (seed += 0x6d2b79f5);
    state = Math.imul(state ^ (state >>> 15), state | 1);
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

async function writeJson(filePath, value) {
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

async function loadMatchesFromTournamentData() {
  const source = await readFile(tournamentDataPath, "utf8");
  const marker = "export const matches = ";
  const markerIndex = source.indexOf(marker);

  if (markerIndex === -1) {
    throw new Error("Unable to find matches export in tournament-data.ts");
  }

  const arrayStart = source.indexOf("[", markerIndex + marker.length);
  const arrayEnd = findMatchingArrayEnd(source, arrayStart);

  return JSON.parse(source.slice(arrayStart, arrayEnd + 1));
}

function findMatchingArrayEnd(source, arrayStart) {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = arrayStart; index < source.length; index += 1) {
    const character = source[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === "\"") {
        inString = false;
      }

      continue;
    }

    if (character === "\"") {
      inString = true;
    } else if (character === "[") {
      depth += 1;
    } else if (character === "]") {
      depth -= 1;

      if (depth === 0) {
        return index;
      }
    }
  }

  throw new Error("Unable to parse matches array from tournament-data.ts");
}
