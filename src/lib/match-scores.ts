export type SimulatedMatchScore = {
  matchId: string;
  status: "scheduled" | "live" | "final";
  minute: string;
  homeScore: number;
  awayScore: number;
};

const simulatedScoreTextByMatchId: Record<string, string> = {
  "400021507": [
    "matchId=400021507",
    "status=final",
    "minute=90+4",
    "home=2",
    "away=1",
  ].join("\n"),
};

export function getSimulatedMatchScore(matchId: string | null) {
  if (!matchId) {
    return null;
  }

  const scoreText = simulatedScoreTextByMatchId[matchId];

  return scoreText ? parseSimulatedMatchScore(scoreText) : null;
}

export function parseSimulatedMatchScore(
  scoreText: string,
): SimulatedMatchScore | null {
  const fields = Object.fromEntries(
    scoreText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [key, ...valueParts] = line.split("=");
        return [key, valueParts.join("=")];
      }),
  );

  if (
    !fields.matchId ||
    !isScoreStatus(fields.status) ||
    !fields.minute ||
    !isIntegerString(fields.home) ||
    !isIntegerString(fields.away)
  ) {
    return null;
  }

  return {
    awayScore: Number(fields.away),
    homeScore: Number(fields.home),
    matchId: fields.matchId,
    minute: fields.minute,
    status: fields.status,
  };
}

function isScoreStatus(value: unknown): value is SimulatedMatchScore["status"] {
  return value === "scheduled" || value === "live" || value === "final";
}

function isIntegerString(value: unknown) {
  return typeof value === "string" && /^-?\d+$/.test(value);
}
