import { runCodexAppServerTurn } from "./codex-app-server";
import type {
  CodexAppServerEvent,
  CodexAppServerTurnResult,
} from "./codex-app-server";
import { formatMinorUnits, normalizeMatchResult, type MatchResult } from "./campaigns";
import type { Product } from "./products";
import { listMatches, type TeamCode, type TournamentMatch } from "./tournament";

export type MerchantWorkflowMode =
  | "product-metadata"
  | "fan-moments"
  | "live-match-events";

export type CodexMerchantWorkflowContext = {
  eventMinute?: number;
  merchantBrief?: string;
  mode: MerchantWorkflowMode;
  product: Product;
  scoreSummary?: string;
};

export type SuggestedProductUpdate = {
  headline: string;
  imageAlt: string;
  merchantApproved: false;
  priceMinor: number;
  productId: string;
  reason: string;
  searchKeywords: string[];
  shortDescription: string;
  sourceProductName: string;
  storefrontCopy: string;
};

export type FanMomentCard = {
  body: string;
  ctaLabel: string;
  merchantApproved: false;
  mood: "anticipation" | "confident" | "composed" | "urgent";
  targetMatchId: string;
  targetTeamCode: TeamCode;
  title: string;
};

export type MatchEventPromotionSuggestion = {
  eventType: "lead-protect" | "late-push" | "level-score" | "halftime-reset";
  minute: number;
  merchantApproved: false;
  rationale: string;
  scoreSummary: string;
  suggestedCampaign: {
    discountPercent: number;
    featuredProduct: string;
    minimumBasketValueMinor: number;
    requiredResult: MatchResult;
  };
  targetMatchId: string;
  targetTeamCode: TeamCode;
};

export type CodexMerchantWorkflowDrafts = {
  fanMoments: FanMomentCard[];
  matchEventSuggestions: MatchEventPromotionSuggestion[];
  productUpdates: SuggestedProductUpdate[];
};

export type CodexMerchantWorkflowArtifactParseResult = {
  merchantNote: string;
  result: CodexMerchantWorkflowDrafts;
  source: "codex-json" | "deterministic-fallback";
};

export type CodexMerchantWorkflowRunResult = CodexMerchantWorkflowDrafts & {
  events: CodexAppServerEvent[];
  proof: {
    artifactSource: "codex-json" | "deterministic-fallback";
    contextSummary: string;
    fallbackReason?: string;
    merchantNote: string;
    protocolSteps: string[];
    responseExcerpt: string;
    threadId: string;
    transport: "stdio";
  };
  source: "app-server" | "fallback";
  threadId: string;
};

type CodexMerchantRunner = (args: {
  input: string;
}) => Promise<CodexAppServerTurnResult>;

const englandCroatiaMatch = getEnglandCroatiaMatch();

export function buildMerchantWorkflowPrompt(
  context: CodexMerchantWorkflowContext,
) {
  const fixture = getFixtureLabel(englandCroatiaMatch);
  const product = context.product;

  return [
    "You are Codex inside Matchday Commerce Autopilot for merchant workflow drafting.",
    `Mode: ${context.mode}`,
    `Fixture: ${fixture}`,
    `Target team: England (ENG)`,
    `Product: ${product.name}`,
    `Product id: ${product.id}`,
    `Collection: ${product.collection}`,
    `Category: ${product.category}`,
    `Price: ${formatMinorUnits(product.priceMinor)}`,
    `Current story: ${product.story}`,
    `Score summary: ${context.scoreSummary?.trim() || "Not supplied"}`,
    `Event minute: ${typeof context.eventMinute === "number" ? context.eventMinute : "Not supplied"}`,
    `Merchant brief: ${context.merchantBrief?.trim() || "Prepare merchant-reviewable drafts for the England v Croatia demo."}`,
    "Return only JSON. No markdown, no prose outside the JSON object.",
    "Schema: {\"merchantNote\":\"short peer-style note\",\"productUpdates\":[{\"productId\":\"string\",\"headline\":\"string\",\"shortDescription\":\"string\",\"storefrontCopy\":\"string\",\"imageAlt\":\"string\",\"searchKeywords\":[\"string\"],\"reason\":\"string\",\"merchantApproved\":false}],\"fanMoments\":[{\"title\":\"string\",\"body\":\"string\",\"ctaLabel\":\"string\",\"mood\":\"anticipation|confident|composed|urgent\",\"merchantApproved\":false}],\"matchEventSuggestions\":[{\"eventType\":\"lead-protect|late-push|level-score|halftime-reset\",\"minute\":number,\"scoreSummary\":\"string\",\"rationale\":\"string\",\"merchantApproved\":false,\"suggestedCampaign\":{\"discountPercent\":number,\"featuredProduct\":\"string\",\"minimumBasketValueMinor\":number,\"requiredResult\":\"win|loss|draw\"}}]}",
    "Keep every output as a merchant-approved draft with merchantApproved:false.",
    "Do not publish or mutate storefront data.",
    "Use only local England v Croatia fixture context and the supplied product. Do not invent teams, kickoff times, results, or official affiliations.",
  ].join("\n");
}

export function buildFallbackMerchantWorkflowDrafts(
  context: CodexMerchantWorkflowContext,
): CodexMerchantWorkflowDrafts {
  const product = context.product;
  const matchId = englandCroatiaMatch.id;
  const scoreSummary = context.scoreSummary?.trim() || "England v Croatia";
  const minute = normalizeMinute(context.eventMinute);

  return {
    fanMoments: [
      {
        body: `England supporters can use ${product.name} as a practical, unofficial matchday layer for the Croatia fixture. Keep the copy review-led and grounded in local fixture data.`,
        ctaLabel: "Review fan moment",
        merchantApproved: false,
        mood: "composed",
        targetMatchId: matchId,
        targetTeamCode: "ENG",
        title: "England v Croatia supporter moment",
      },
    ],
    matchEventSuggestions: [
      {
        eventType: inferEventType(scoreSummary, minute),
        merchantApproved: false,
        minute,
        rationale: `Use ${scoreSummary} as an internal trigger for a merchant-approved draft only; no live data or automatic publishing is assumed.`,
        scoreSummary,
        suggestedCampaign: {
          discountPercent: 12,
          featuredProduct: product.name,
          minimumBasketValueMinor: product.priceMinor,
          requiredResult: inferRequiredResult(scoreSummary),
        },
        targetMatchId: matchId,
        targetTeamCode: "ENG",
      },
    ],
    productUpdates: [
      {
        headline: `${product.name} for England v Croatia`,
        imageAlt: product.imageAlt,
        merchantApproved: false,
        priceMinor: product.priceMinor,
        productId: product.id,
        reason:
          "Keeps the product metadata tied to local fixture context without changing price, inventory, or approval state.",
        searchKeywords: ["England", "Croatia", product.name],
        shortDescription: `Unofficial ${product.name.toLowerCase()} positioned for England's Croatia matchday.`,
        sourceProductName: product.name,
        storefrontCopy: `${product.story} Framed for England v Croatia as a merchant-reviewable draft.`,
      },
    ],
  };
}

export function parseMerchantWorkflowArtifacts({
  context,
  fallback,
  text,
}: {
  context: CodexMerchantWorkflowContext;
  fallback: CodexMerchantWorkflowDrafts;
  text: string;
}): CodexMerchantWorkflowArtifactParseResult {
  const parsed = parseJsonObject(text);

  if (!isRecord(parsed)) {
    return {
      merchantNote:
        "Codex returned unstructured guidance, so deterministic merchant drafts were prepared from the same England v Croatia context.",
      result: fallback,
      source: "deterministic-fallback",
    };
  }

  const result = {
    fanMoments: parseFanMoments(parsed.fanMoments),
    matchEventSuggestions: parseMatchEventSuggestions(
      parsed.matchEventSuggestions,
      context,
    ),
    productUpdates: parseProductUpdates(parsed.productUpdates, context.product),
  };

  if (
    result.fanMoments.length === 0 &&
    result.matchEventSuggestions.length === 0 &&
    result.productUpdates.length === 0
  ) {
    return {
      merchantNote:
        "Codex did not return usable merchant workflow drafts, so deterministic drafts were prepared from the same England v Croatia context.",
      result: fallback,
      source: "deterministic-fallback",
    };
  }

  return {
    merchantNote:
      cleanString(parsed.merchantNote) ||
      "Codex generated merchant-reviewable workflow drafts.",
    result,
    source: "codex-json",
  };
}

export async function runMerchantWorkflow(
  context: CodexMerchantWorkflowContext,
  {
    codexRunner = runCodexAppServerTurn,
    timeoutMs = 20000,
  }: {
    codexRunner?: CodexMerchantRunner;
    timeoutMs?: number;
  } = {},
): Promise<CodexMerchantWorkflowRunResult> {
  const fallback = buildFallbackMerchantWorkflowDrafts(context);
  const prompt = buildMerchantWorkflowPrompt(context);

  try {
    const turn = await withTimeout(codexRunner({ input: prompt }), timeoutMs);
    const artifacts = parseMerchantWorkflowArtifacts({
      context,
      fallback,
      text: turn.text,
    });

    return {
      ...artifacts.result,
      events: [
        ...turn.events,
        {
          label:
            artifacts.source === "codex-json"
              ? "Codex returned merchant workflow drafts for approval."
              : "Codex transport completed; deterministic merchant workflow drafts prepared.",
          tone: artifacts.source === "codex-json" ? "success" : "warning",
        },
      ],
      proof: {
        artifactSource: artifacts.source,
        contextSummary: buildContextSummary(context),
        merchantNote: artifacts.merchantNote,
        protocolSteps: ["initialize", "initialized", "thread/start", "turn/start"],
        responseExcerpt:
          turn.text.trim() ||
          "Codex completed the turn; deterministic merchant workflow drafts were prepared.",
        threadId: turn.threadId,
        transport: "stdio",
      },
      source: "app-server",
      threadId: turn.threadId,
    };
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Codex merchant workflow could not complete: ${error.message}`
        : "Codex merchant workflow could not complete.",
    );
  }
}

function parseProductUpdates(value: unknown, product: Product) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((update): SuggestedProductUpdate[] => {
    if (!isRecord(update)) {
      return [];
    }

    const headline = cleanString(update.headline);
    const shortDescription = cleanString(update.shortDescription);
    const storefrontCopy = cleanString(update.storefrontCopy);
    const reason = cleanString(update.reason);

    if (!headline || !shortDescription || !storefrontCopy || !reason) {
      return [];
    }

    return [
      {
        headline,
        imageAlt: cleanString(update.imageAlt) || product.imageAlt,
        merchantApproved: false,
        priceMinor: product.priceMinor,
        productId: product.id,
        reason,
        searchKeywords: parseStringArray(update.searchKeywords),
        shortDescription,
        sourceProductName: product.name,
        storefrontCopy,
      },
    ];
  });
}

function parseFanMoments(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((moment): FanMomentCard[] => {
    if (!isRecord(moment)) {
      return [];
    }

    const body = cleanString(moment.body);
    const ctaLabel = cleanString(moment.ctaLabel);
    const title = cleanString(moment.title);

    if (!body || !ctaLabel || !title) {
      return [];
    }

    return [
      {
        body,
        ctaLabel,
        merchantApproved: false,
        mood: parseMood(moment.mood),
        targetMatchId: englandCroatiaMatch.id,
        targetTeamCode: "ENG",
        title,
      },
    ];
  });
}

function parseMatchEventSuggestions(
  value: unknown,
  context: CodexMerchantWorkflowContext,
) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((suggestion): MatchEventPromotionSuggestion[] => {
    if (!isRecord(suggestion)) {
      return [];
    }

    const campaign = isRecord(suggestion.suggestedCampaign)
      ? suggestion.suggestedCampaign
      : {};
    const rationale = cleanString(suggestion.rationale);
    const scoreSummary =
      cleanString(suggestion.scoreSummary) ||
      context.scoreSummary?.trim() ||
      "England v Croatia";

    if (!rationale) {
      return [];
    }

    return [
      {
        eventType: parseEventType(suggestion.eventType, scoreSummary),
        merchantApproved: false,
        minute: normalizeMinute(suggestion.minute ?? context.eventMinute),
        rationale,
        scoreSummary,
        suggestedCampaign: {
          discountPercent: clampDiscount(campaign.discountPercent),
          featuredProduct:
            cleanString(campaign.featuredProduct) || context.product.name,
          minimumBasketValueMinor:
            cleanMinorUnits(campaign.minimumBasketValueMinor) ??
            context.product.priceMinor,
          requiredResult: parseResult(campaign.requiredResult, scoreSummary),
        },
        targetMatchId: englandCroatiaMatch.id,
        targetTeamCode: "ENG",
      },
    ];
  });
}

function getEnglandCroatiaMatch(): TournamentMatch {
  const match = listMatches().find(
    (candidate) =>
      candidate.homeTeamCode === "ENG" && candidate.awayTeamCode === "CRO",
  );

  if (!match) {
    throw new Error("England v Croatia fixture is missing from local data");
  }

  return match;
}

function getFixtureLabel(match: TournamentMatch) {
  return `${match.homeTeamName} v ${match.awayTeamName}`;
}

function buildContextSummary(context: CodexMerchantWorkflowContext) {
  return [
    `Mode ${context.mode}`,
    "England v Croatia",
    `Product ${context.product.name}`,
    context.scoreSummary ? `Score ${context.scoreSummary}` : "No score supplied",
    typeof context.eventMinute === "number"
      ? `Minute ${context.eventMinute}`
      : "No event minute supplied",
  ].join(" · ");
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number) {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error("Codex App Server timed out")),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }
}

function parseJsonObject(text: string) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1] ?? extractObjectText(trimmed);

  if (!candidate) {
    return null;
  }

  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

function extractObjectText(text: string) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    return null;
  }

  return text.slice(start, end + 1);
}

function cleanString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function parseStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    const cleaned = cleanString(item);
    return cleaned ? [cleaned] : [];
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeMinute(value: unknown) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 90;
  }

  return Math.min(120, Math.max(1, Math.round(number)));
}

function cleanMinorUnits(value: unknown) {
  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    return null;
  }

  return Math.round(number);
}

function clampDiscount(value: unknown) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 12;
  }

  return Math.min(35, Math.max(1, Math.round(number)));
}

function parseMood(value: unknown): FanMomentCard["mood"] {
  if (
    value === "anticipation" ||
    value === "confident" ||
    value === "composed" ||
    value === "urgent"
  ) {
    return value;
  }

  return "composed";
}

function parseEventType(
  value: unknown,
  scoreSummary: string,
): MatchEventPromotionSuggestion["eventType"] {
  if (
    value === "lead-protect" ||
    value === "late-push" ||
    value === "level-score" ||
    value === "halftime-reset"
  ) {
    return value;
  }

  return inferEventType(scoreSummary, 90);
}

function inferEventType(
  scoreSummary: string,
  minute: number,
): MatchEventPromotionSuggestion["eventType"] {
  if (/\b(?:1-1|2-2|0-0|3-3)\b/.test(scoreSummary)) {
    return "level-score";
  }

  if (minute <= 45) {
    return "halftime-reset";
  }

  if (/England\s+[1-9]\d*-[0-9]/i.test(scoreSummary)) {
    return "lead-protect";
  }

  return "late-push";
}

function parseResult(value: unknown, scoreSummary: string): MatchResult {
  const result = normalizeMatchResult(value);

  if (result) {
    return result;
  }

  return inferRequiredResult(scoreSummary);
}

function inferRequiredResult(scoreSummary: string): MatchResult {
  const match = scoreSummary.match(/England\s+(\d+)-(\d+)\s+Croatia/i);

  if (!match) {
    return "win";
  }

  const englandGoals = Number(match[1]);
  const croatiaGoals = Number(match[2]);

  if (englandGoals === croatiaGoals) {
    return "draw";
  }

  return englandGoals > croatiaGoals ? "win" : "loss";
}
