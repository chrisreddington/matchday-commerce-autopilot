import { runCodexAppServerTurn } from "./codex-app-server";
import {
  buildCodexStudioPrompt,
  buildFallbackStudioResult,
  parseCodexStudioArtifacts,
  type CodexStudioContext,
  type CodexStudioResult,
} from "./codex-studio";
import type { CodexAppServerEvent } from "./codex-app-server";

export type CodexStudioRunResult = CodexStudioResult & {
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

export async function runCodexStudio(
  context: CodexStudioContext,
): Promise<CodexStudioRunResult> {
  const fallback = buildFallbackStudioResult(context);

  try {
    const turn = await withTimeout(
      runCodexAppServerTurn({ input: buildCodexStudioPrompt(context) }),
      20000,
    );
    const artifacts = parseCodexStudioArtifacts({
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
              ? "Codex returned structured drafts for merchant approval."
              : "Merchant drafts prepared for approval.",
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
          "Codex completed the turn; deterministic merchant drafts were prepared from local fixture data.",
        threadId: turn.threadId,
        transport: "stdio",
      },
      source: "app-server",
      threadId: turn.threadId,
    };
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Codex Studio could not complete: ${error.message}`
        : "Codex Studio could not complete.",
    );
  }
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

function buildContextSummary(context: CodexStudioContext) {
  const basket = new Intl.NumberFormat("en-GB", {
    currency: "GBP",
    style: "currency",
  }).format(context.basketValueMinor / 100);

  return [
    `Mode ${context.mode}`,
    context.teamCode ? `Team ${context.teamCode}` : "All teams",
    context.matchId ? `Match ${context.matchId}` : "All matches",
    context.featuredProduct,
    `${basket} basket`,
    `Final whistle ${context.finalWhistleAt}`,
  ].join(" · ");
}
