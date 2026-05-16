import { formatMinorUnits, type MatchResult } from "./campaigns";
import {
  type CodexStudioMode,
  type MatchdayInsight,
  type MatchdayInsightInput,
} from "./matchday-insights";
import { getMatchById, getTeamByCode } from "./tournament";
import type { TeamCode } from "./tournament";

export type CodexStudioContext = {
  basketValueMinor: number;
  featuredProduct: string;
  finalWhistleAt: string;
  matchId: string | null;
  merchantBrief?: string;
  mode: CodexStudioMode;
  requiredResult: MatchResult;
  teamCode: TeamCode | null;
};

export type CodexStudioCampaignSuggestion = {
  discountPercent: number;
  featuredProduct: string;
  finalWhistleAt: string;
  match: string;
  minimumBasketValueMinor: number;
  name: string;
  requiredResult: MatchResult;
  targetMatchId: string | null;
  targetTeamCode: TeamCode | null;
};

export type CodexStudioResult = {
  campaignSuggestion: CodexStudioCampaignSuggestion;
  insights: MatchdayInsightInput[];
};

export type CodexStudioArtifactParseResult = {
  merchantNote: string;
  result: CodexStudioResult;
  source: "codex-json" | "deterministic-fallback";
};

export type FanPocPromptKey =
  | "why-this-fixture"
  | "fan-mood"
  | "promotion-angle";

export function buildCodexStudioPrompt(context: CodexStudioContext) {
  const fixture = getFixtureContext(context);

  return [
    "You are Codex inside Matchday Commerce Autopilot.",
    `Mode: ${context.mode}`,
    `Fixture: ${fixture.matchLabel}`,
    `Target team: ${fixture.teamLabel}`,
    `Featured product: ${context.featuredProduct}`,
    `Minimum basket: ${formatMinorUnits(context.basketValueMinor)}`,
    `Required result: ${getTournamentResultPhrase(context.requiredResult)}`,
    `Final whistle: ${context.finalWhistleAt}`,
    `Merchant brief: ${context.merchantBrief?.trim() || "Use the best merchant-facing angle for this fixture."}`,
    "Return only JSON. No markdown, no prose outside the JSON object.",
    "Schema: {\"merchantNote\":\"short peer-style note\",\"campaignSuggestion\":{\"name\":\"string\",\"discountPercent\":number,\"featuredProduct\":\"string\",\"minimumBasketValueMinor\":number},\"insights\":[{\"title\":\"fan-facing storefront card title\",\"summary\":\"merchant rationale for why to approve\",\"body\":\"exact fan-facing storefront card copy\",\"citations\":[\"string\"]}]}",
    "Draft one or two insight cards that a merchant can approve before storefront publishing.",
    "For every insight, body must be the exact end result fans would see on the storefront. Do not put internal rationale, protocol notes, local deterministic wording, or approval instructions in body.",
    "Put merchant-facing reasoning only in summary.",
    "Do not invent teams, fixtures, kickoff times, or results.",
    "Clearly separate research claims from local deterministic tournament data.",
  ].join("\n");
}

export function parseCodexStudioArtifacts({
  context,
  fallback,
  text,
}: {
  context: CodexStudioContext;
  fallback: CodexStudioResult;
  text: string;
}): CodexStudioArtifactParseResult {
  const parsed = parseJsonObject(text);

  if (!isRecord(parsed)) {
    return {
      merchantNote:
        "Codex returned unstructured guidance, so the Studio prepared deterministic review drafts from the same context packet.",
      result: fallback,
      source: "deterministic-fallback",
    };
  }

  const campaign = isRecord(parsed.campaignSuggestion)
    ? parsed.campaignSuggestion
    : {};
  const generatedInsights = Array.isArray(parsed.insights)
    ? parsed.insights.flatMap((insight) =>
        normalizeInsight(insight, context),
      )
    : [];

  if (generatedInsights.length === 0) {
    return {
      merchantNote:
        "Codex did not return reviewable insight cards, so the Studio prepared deterministic drafts from the same context packet.",
      result: fallback,
      source: "deterministic-fallback",
    };
  }

  return {
    merchantNote:
      typeof parsed.merchantNote === "string" && parsed.merchantNote.trim()
        ? parsed.merchantNote.trim()
        : "Codex generated merchant-reviewable drafts from the selected fixture context.",
    result: {
      campaignSuggestion: {
        ...fallback.campaignSuggestion,
        discountPercent: clampDiscount(campaign.discountPercent) ??
          fallback.campaignSuggestion.discountPercent,
        featuredProduct:
          cleanString(campaign.featuredProduct) || context.featuredProduct,
        match: fallback.campaignSuggestion.match,
        minimumBasketValueMinor:
          cleanMinorUnits(campaign.minimumBasketValueMinor) ??
          fallback.campaignSuggestion.minimumBasketValueMinor,
        name: cleanString(campaign.name) || fallback.campaignSuggestion.name,
        targetMatchId: context.matchId,
        targetTeamCode: context.teamCode,
      },
      insights: generatedInsights,
    },
    source: "codex-json",
  };
}

export function buildFallbackStudioResult(
  context: CodexStudioContext,
): CodexStudioResult {
  const fixture = getFixtureContext(context);
  const modeLabel = getModeLabel(context.mode);
  const teamName = fixture.teamName ?? "matchday fans";
  const resultPhrase = getTournamentResultPhrase(context.requiredResult);
  const approvalAction = getApprovalAction(context.mode);

  return {
    campaignSuggestion: {
      discountPercent: context.mode === "final-whistle" ? 15 : 18,
      featuredProduct: context.featuredProduct,
      finalWhistleAt: context.finalWhistleAt,
      match: fixture.matchLabel,
      minimumBasketValueMinor: context.basketValueMinor,
      name: `${teamName} ${resultPhrase} ${context.featuredProduct} offer`,
      requiredResult: context.requiredResult,
      targetMatchId: context.matchId,
      targetTeamCode: context.teamCode,
    },
    insights: [
      {
        body: `${fixture.matchLabel} is set. If ${teamName} ${resultPhrase === "team win" ? "win" : resultPhrase === "team loss" ? "fall short" : "finish level"}, unlock a sharper matchday offer on ${context.featuredProduct} orders from ${formatMinorUnits(context.basketValueMinor)}.`,
        category: context.mode,
        citations: ["Local tournament data", "Merchant-approved Codex Studio draft"],
        status: "draft",
        summary: `${approvalAction} This is the final fan-facing card for the ${context.featuredProduct} angle.`,
        targetMatchId: context.matchId,
        targetTeamCode: context.teamCode,
        title: `${modeLabel}: publish the ${context.featuredProduct} angle`,
      },
      {
        body: `Keep your matchday basket simple: pick the ${context.featuredProduct}, hit the ${formatMinorUnits(context.basketValueMinor)} threshold, and check Matchday Intel after the final whistle.`,
        category: context.mode,
        citations: ["Local product catalogue", "Local promotion rules"],
        status: "draft",
        summary: `Action: approve this practical fan card if you want a safer alternative to story claims for ${teamName}.`,
        targetMatchId: context.matchId,
        targetTeamCode: context.teamCode,
        title: `${teamName} approval guardrail`,
      },
    ],
  };
}

export function getFanPocAnswer({
  insights,
  matchId,
  promptKey,
  teamCode,
}: {
  insights: readonly MatchdayInsight[];
  matchId: string | null;
  promptKey: FanPocPromptKey;
  teamCode: TeamCode | null;
}) {
  const fixture = getFixtureContext({
    basketValueMinor: 0,
    featuredProduct: "",
    finalWhistleAt: "",
    matchId,
    mode: "fan-pulse",
    requiredResult: "draw",
    teamCode,
  });
  const supportingInsight = insights[0];
  const sourceText =
    supportingInsight?.summary || supportingInsight?.body || "No merchant-approved insight is published for this fixture yet.";

  if (promptKey === "fan-mood") {
    return {
      body: `${sourceText} This is based on approved Matchday Intel and local fixture context only.`,
      title: `Fan mood for ${fixture.matchLabel}`,
    };
  }

  if (promptKey === "promotion-angle") {
    return {
      body: `${sourceText} Look for practical supporter essentials and final-whistle-ready bundles.`,
      title: `Promotion angle for ${fixture.matchLabel}`,
    };
  }

  return {
    body: `${sourceText} It matters because the storefront can connect fixture context to useful supporter products without claiming live or official tournament data.`,
    title: `Why ${fixture.matchLabel} matters`,
  };
}

function getFixtureContext(context: CodexStudioContext) {
  const team = context.teamCode ? getTeamByCode(context.teamCode) : null;
  const match = context.matchId ? getMatchById(context.matchId) : null;
  const matchLabel = match
    ? `${match.homeTeamName ?? match.homeTeamPlaceholder ?? "TBD"} v ${
        match.awayTeamName ?? match.awayTeamPlaceholder ?? "TBD"
      }`
    : "Selected matchday";

  return {
    matchLabel,
    teamLabel: team ? `${team.name} (${team.code})` : "All teams",
    teamName: team?.name ?? null,
  };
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
    return null;
  }

  return Math.min(50, Math.max(1, Math.round(number)));
}

function cleanString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeInsight(
  value: unknown,
  context: CodexStudioContext,
): MatchdayInsightInput[] {
  if (!isRecord(value)) {
    return [];
  }

  const title = cleanString(value.title);
  const summary = cleanString(value.summary);
  const body = cleanString(value.body);

  if (!title || !summary || !body) {
    return [];
  }

  return [
    {
      body,
      category: context.mode,
      citations: Array.isArray(value.citations)
        ? value.citations.flatMap((citation) => {
            const cleaned = cleanString(citation);
            return cleaned ? [cleaned] : [];
          })
        : ["Codex-generated merchant draft"],
      status: "draft",
      summary,
      targetMatchId: context.matchId,
      targetTeamCode: context.teamCode,
      title,
    },
  ];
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

function getModeLabel(mode: CodexStudioMode) {
  if (mode === "tactician") {
    return "Matchday Tactician";
  }

  if (mode === "rivalry") {
    return "Rivalry Receipts";
  }

  if (mode === "final-whistle") {
    return "Final-Whistle Offer Room";
  }

  return "Fan Pulse Lab";
}

function getTournamentResultPhrase(result: MatchResult) {
  if (result === "draw") {
    return "draw";
  }

  return result === "win" ? "team win" : "team loss";
}

function getApprovalAction(mode: CodexStudioMode) {
  if (mode === "rivalry") {
    return "Approve this only if the merchant wants a source-safe storyline card.";
  }

  if (mode === "final-whistle") {
    return "Apply this after the explicit final-whistle result is entered.";
  }

  if (mode === "fan-pulse") {
    return "Approve this if it matches the fan mood the merchant wants on the storefront.";
  }

  return "Apply this as the primary campaign angle.";
}
