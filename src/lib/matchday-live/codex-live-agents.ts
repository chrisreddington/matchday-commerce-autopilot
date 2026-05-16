import {
  runCodexAppServerTurn,
  runCodexAppServerTurns,
  type CodexAppServerOutputSchema,
  type CodexAppServerTurnResult,
  type CodexAppServerTurnRequest,
} from "@/lib/codex-app-server";

export type FanLivePromptContext = {
  clockLabel: string;
  matchLabel: string;
  recentEvents: string[];
  scoreLabel: string;
  statsLabel: string;
  tournamentContext: string[];
};

export type MerchantLivePromptContext = {
  matchLabel: string;
  products: string[];
  recentEvents: string[];
  scoreLabel: string;
};

export type FanLiveTurn = {
  predictedScore: string;
  probabilities: { awayWin: number; draw: number; homeWin: number };
  rationale: string;
  tournamentImpact: string[];
};

export type MerchantLiveProposal = {
  audienceSegment: string;
  autoPublish: false;
  discountPercent: number;
  durationMinutes: number;
  featuredProduct: string;
  id?: string;
  minimumBasketValueMinor: number;
  previewText: string;
  rationale: string;
  status: "proposed";
  targetMatchId?: string;
  targetTeamCode?: string | null;
  title: string;
  trigger: string;
};

export type MerchantLiveTurn = {
  proposals: MerchantLiveProposal[];
};

type LiveTurnRunner = (args: {
  input: string;
  outputSchema?: CodexAppServerOutputSchema;
}) => Promise<CodexAppServerTurnResult>;

type LiveTurnsRunner = (args: {
  turns: readonly CodexAppServerTurnRequest[];
}) => Promise<CodexAppServerTurnResult[]>;

type LiveTurnRunOptions = {
  runTurn?: LiveTurnRunner;
  runTurns?: LiveTurnsRunner;
  timeoutMs?: number;
};

const defaultLiveTurnTimeoutMs = 45000;
const maxDiscountPercent = 50;
const maxDurationMinutes = 120;
const maxMerchantProposals = 3;

export const fanLiveOutputSchema = {
  additionalProperties: false,
  properties: {
    predictedScore: { type: "string" },
    probabilities: {
      additionalProperties: false,
      properties: {
        awayWin: { maximum: 100, minimum: 0, type: "number" },
        draw: { maximum: 100, minimum: 0, type: "number" },
        homeWin: { maximum: 100, minimum: 0, type: "number" },
      },
      required: ["homeWin", "draw", "awayWin"],
      type: "object",
    },
    rationale: { type: "string" },
    tournamentImpact: {
      items: { type: "string" },
      type: "array",
    },
  },
  required: ["predictedScore", "probabilities", "rationale", "tournamentImpact"],
  type: "object",
} as const satisfies CodexAppServerOutputSchema;

export const merchantLiveOutputSchema = {
  additionalProperties: false,
  properties: {
    proposals: {
      items: {
        additionalProperties: false,
        properties: {
          audienceSegment: { type: "string" },
          autoPublish: { enum: [false], type: "boolean" },
          discountPercent: { maximum: maxDiscountPercent, minimum: 1, type: "number" },
          durationMinutes: { maximum: maxDurationMinutes, minimum: 1, type: "number" },
          featuredProduct: { type: "string" },
          id: { type: "string" },
          minimumBasketValueMinor: { minimum: 0, type: "number" },
          previewText: { type: "string" },
          rationale: { type: "string" },
          status: { enum: ["proposed"], type: "string" },
          targetMatchId: { type: "string" },
          targetTeamCode: { type: ["string", "null"] },
          title: { type: "string" },
          trigger: { type: "string" },
        },
        required: [
          "audienceSegment",
          "autoPublish",
          "discountPercent",
          "durationMinutes",
          "featuredProduct",
          "id",
          "minimumBasketValueMinor",
          "previewText",
          "rationale",
          "status",
          "targetMatchId",
          "targetTeamCode",
          "title",
          "trigger",
        ],
        type: "object",
      },
      maxItems: maxMerchantProposals,
      type: "array",
    },
  },
  required: ["proposals"],
  type: "object",
} as const satisfies CodexAppServerOutputSchema;

export function buildFanLivePrompt(context: FanLivePromptContext): string {
  return [
    "You are the fan-facing Codex live intelligence agent.",
    "Use only the supplied local match facts. Do not call live sports APIs, browse, or infer missing official data. Do not invent official facts.",
    "Write user-visible analysis with the team names or match labels supplied here, not generic Home/Away labels.",
    `Match: ${context.matchLabel}`,
    `Clock: ${context.clockLabel}`,
    `Score: ${context.scoreLabel}`,
    `Stats: ${context.statsLabel}`,
    `Recent events: ${formatList(context.recentEvents)}`,
    `Tournament context: ${formatList(context.tournamentContext)}`,
    "If both teams have no shots and no xG yet, describe the early shape of the match instead of saying 0 shots, no shots, or 0.00 xG.",
    "Do not mention implementation details such as fallback, deterministic output, local model, synthetic data, demo context, or replay seeds.",
    "Return only JSON with predictedScore, probabilities, rationale, and tournamentImpact.",
    "probabilities must contain numeric homeWin, draw, and awayWin keys that sum to 100. Interpret homeWin as the first named team in the match label and awayWin as the second named team.",
  ].join("\n");
}

export function buildMerchantLivePrompt(context: MerchantLivePromptContext): string {
  return [
    "You are the merchant-facing Codex live intelligence agent.",
    "Use only the supplied local match facts and product names. Do not call live sports APIs, browse, or infer missing official data. Do not invent official facts.",
    "Write proposal copy with the team names or match labels supplied here, not generic Home/Away labels.",
    "Return structured proposal candidates and review candidates only. Never publish, schedule, activate, or imply an offer is live.",
    `Match: ${context.matchLabel}`,
    `Score: ${context.scoreLabel}`,
    `Recent events: ${formatList(context.recentEvents)}`,
    `Products: ${formatList(context.products)}`,
    "Do not mention implementation details such as fallback, deterministic output, local model, synthetic data, demo context, or replay seeds.",
    "Return only JSON with proposals. Preserve money in minimumBasketValueMinor minor units.",
    "Every proposal must include audienceSegment, autoPublish:false, discountPercent, durationMinutes, featuredProduct, id, minimumBasketValueMinor, previewText, rationale, status:\"proposed\", targetMatchId, targetTeamCode, title, and trigger.",
    "previewText must be concise customer-facing offer copy tied to the latest match event, pressure, momentum, score, or supporter context.",
  ].join("\n");
}

export function parseFanLiveTurn(text: string): FanLiveTurn {
  const parsed = parseJsonObject(text, "Fan live turn");
  const predictedScore = requireNonEmptyString(parsed.predictedScore, "predictedScore");
  const rationale = requireNonEmptyString(parsed.rationale, "rationale");
  const tournamentImpact = requireStringArray(parsed.tournamentImpact, "tournamentImpact");
  const probabilities = parseProbabilities(parsed.probabilities);

  return {
    predictedScore,
    probabilities,
    rationale,
    tournamentImpact,
  };
}

export function parseMerchantLiveTurn(text: string): MerchantLiveTurn {
  const parsed = parseJsonObject(text, "Merchant live turn");

  if (!Array.isArray(parsed.proposals)) {
    throw new Error("Merchant live turn proposals must be an array");
  }

  return {
    proposals: parsed.proposals
      .slice(0, maxMerchantProposals)
      .map((proposal, index) => parseMerchantProposal(proposal, index)),
  };
}

export async function runFanLiveTurn(
  context: FanLivePromptContext,
  options: LiveTurnRunOptions = {},
): Promise<FanLiveTurn> {
  const turn = await runWithTimeout(
    getRunner(options)({
      input: buildFanLivePrompt(context),
      outputSchema: fanLiveOutputSchema,
    }),
    options.timeoutMs ?? defaultLiveTurnTimeoutMs,
  );

  return parseFanLiveTurn(turn.text);
}

export async function runMerchantLiveTurn(
  context: MerchantLivePromptContext,
  options: LiveTurnRunOptions = {},
): Promise<MerchantLiveTurn> {
  const turn = await runWithTimeout(
    getRunner(options)({
      input: buildMerchantLivePrompt(context),
      outputSchema: merchantLiveOutputSchema,
    }),
    options.timeoutMs ?? defaultLiveTurnTimeoutMs,
  );

  return parseMerchantLiveTurn(turn.text);
}

export async function runLiveAgentTurns(
  {
    fanContext,
    merchantContext,
  }: {
    fanContext: FanLivePromptContext;
    merchantContext: MerchantLivePromptContext;
  },
  options: LiveTurnRunOptions = {},
): Promise<{
  fan: PromiseSettledResult<FanLiveTurn>;
  merchant: PromiseSettledResult<MerchantLiveTurn>;
}> {
  try {
    const [fanTurn, merchantTurn] = await runWithTimeout(
      getTurnsRunner(options)({
        turns: [
          {
            input: buildFanLivePrompt(fanContext),
            outputSchema: fanLiveOutputSchema,
          },
          {
            input: buildMerchantLivePrompt(merchantContext),
            outputSchema: merchantLiveOutputSchema,
          },
        ],
      }),
      options.timeoutMs ?? defaultLiveTurnTimeoutMs,
    );

    return {
      fan: settleParse(() => parseFanLiveTurn(fanTurn?.text ?? "")),
      merchant: settleParse(() => parseMerchantLiveTurn(merchantTurn?.text ?? "")),
    };
  } catch (error) {
    const reason = error instanceof Error ? error : new Error(String(error));

    return {
      fan: { reason, status: "rejected" },
      merchant: { reason, status: "rejected" },
    };
  }
}

function getRunner(options: LiveTurnRunOptions): LiveTurnRunner {
  return options.runTurn ?? runCodexAppServerTurn;
}

function getTurnsRunner(options: LiveTurnRunOptions): LiveTurnsRunner {
  return options.runTurns ?? runCodexAppServerTurns;
}

function settleParse<T>(parse: () => T): PromiseSettledResult<T> {
  try {
    return { status: "fulfilled", value: parse() };
  } catch (error) {
    return {
      reason: error instanceof Error ? error : new Error(String(error)),
      status: "rejected",
    };
  }
}

function formatList(items: string[]): string {
  return items.length > 0 ? items.join(" | ") : "None supplied";
}

function parseJsonObject(text: string, label: string): Record<string, unknown> {
  let parsed: unknown;

  try {
    parsed = JSON.parse(extractJsonObjectText(stripJsonFence(text)));
  } catch {
    throw new Error(`${label} did not return valid JSON: ${text.slice(0, 220)}`);
  }

  if (!isRecord(parsed)) {
    throw new Error(`${label} must be a JSON object`);
  }

  return parsed;
}

function stripJsonFence(text: string): string {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);

  return fenced?.[1] ?? trimmed;
}

function extractJsonObjectText(text: string): string {
  const trimmed = text.trim();

  if (trimmed.startsWith("{")) {
    return trimmed;
  }

  const start = trimmed.indexOf("{");

  if (start < 0) {
    return trimmed;
  }

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < trimmed.length; index += 1) {
    const char = trimmed[index];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (char === "\\") {
      escaped = inString;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) {
      continue;
    }

    if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;

      if (depth === 0) {
        return trimmed.slice(start, index + 1);
      }
    }
  }

  return trimmed;
}

function parseProbabilities(value: unknown): FanLiveTurn["probabilities"] {
  if (!isRecord(value)) {
    throw new Error("Fan live turn probabilities must be an object");
  }

  const homeWin = requireFiniteNumber(value.homeWin, "probabilities.homeWin");
  const draw = requireFiniteNumber(value.draw, "probabilities.draw");
  const awayWin = requireFiniteNumber(value.awayWin, "probabilities.awayWin");
  const total = homeWin + draw + awayWin;

  if (
    homeWin < 0 ||
    homeWin > 100 ||
    draw < 0 ||
    draw > 100 ||
    awayWin < 0 ||
    awayWin > 100 ||
    Math.abs(total - 100) > 0.0001
  ) {
    throw new Error("Fan live turn probabilities must be finite numbers that sum to 100");
  }

  return { awayWin, draw, homeWin };
}

function parseMerchantProposal(value: unknown, index: number): MerchantLiveProposal {
  if (!isRecord(value)) {
    throw new Error(`Merchant live proposal ${index + 1} must be an object`);
  }

  return {
    audienceSegment: requireNonEmptyString(value.audienceSegment, "audienceSegment"),
    autoPublish: false,
    discountPercent: requireBoundedNumber(
      value.discountPercent,
      "discountPercent",
      1,
      maxDiscountPercent,
    ),
    durationMinutes: requireBoundedNumber(
      value.durationMinutes,
      "durationMinutes",
      1,
      maxDurationMinutes,
    ),
    featuredProduct: requireNonEmptyString(value.featuredProduct, "featuredProduct"),
    ...(value.id === undefined
      ? {}
      : { id: requireNonEmptyString(value.id, "id") }),
    minimumBasketValueMinor: requireMinorUnits(
      value.minimumBasketValueMinor,
      "minimumBasketValueMinor",
    ),
    previewText: requireNonEmptyString(value.previewText, "previewText"),
    rationale: requireNonEmptyString(value.rationale, "rationale"),
    status: "proposed",
    ...(value.targetMatchId === undefined
      ? {}
      : { targetMatchId: requireNonEmptyString(value.targetMatchId, "targetMatchId") }),
    ...(value.targetTeamCode === undefined
      ? {}
      : { targetTeamCode: parseNullableString(value.targetTeamCode, "targetTeamCode") }),
    title: requireNonEmptyString(value.title, "title"),
    trigger: requireNonEmptyString(value.trigger, "trigger"),
  };
}

function requireStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(`Fan live turn ${field} must be an array of strings`);
  }

  return value;
}

function requireNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string`);
  }

  return value;
}

function parseNullableString(value: unknown, field: string): string | null {
  if (value === null) {
    return null;
  }

  return requireNonEmptyString(value, field);
}

function requireFiniteNumber(value: unknown, field: string): number {
  const numberValue =
    typeof value === "string" && /^-?\d+(?:\.\d+)?$/.test(value.trim())
      ? Number(value)
      : value;

  if (typeof numberValue !== "number" || !Number.isFinite(numberValue)) {
    throw new Error(`${field} must be a finite number`);
  }

  return numberValue;
}

function requireBoundedNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number {
  const numberValue = requireFiniteNumber(value, field);

  if (numberValue < min || numberValue > max) {
    throw new Error(`${field} must be between ${min} and ${max}`);
  }

  return numberValue;
}

function requireMinorUnits(value: unknown, field: string): number {
  const numberValue = requireFiniteNumber(value, field);

  if (!Number.isInteger(numberValue) || numberValue < 0) {
    throw new Error(`${field} must be a non-negative integer in minor units`);
  }

  return numberValue;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timeout = setTimeout(() => {
          reject(new Error("Codex live turn timed out"));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }
}
