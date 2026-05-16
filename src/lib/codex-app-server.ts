import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import readline from "node:readline";

type JsonRpcMessage = {
  error?: { code: number; message: string };
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
};

export type CodexAppServerEvent = {
  label: string;
  tone: "active" | "success" | "warning";
};

export type CodexAppServerTurnResult = {
  events: CodexAppServerEvent[];
  text: string;
  threadId: string;
  turnId: string;
};

export type CodexAppServerOutputSchema = object;

export type CodexAppServerTransport = {
  close: () => Promise<void>;
  read: () => AsyncIterable<JsonRpcMessage>;
  send: (message: unknown) => Promise<void>;
};

export async function runCodexAppServerTurn({
  input,
  model = "gpt-5.4",
  outputSchema = studioOutputSchema,
  transport = createStdioCodexTransport(),
}: {
  input: string;
  model?: string;
  outputSchema?: CodexAppServerOutputSchema;
  transport?: CodexAppServerTransport;
}): Promise<CodexAppServerTurnResult> {
  const reader = transport.read()[Symbol.asyncIterator]();
  const events: CodexAppServerEvent[] = [];
  const textParts: string[] = [];

  try {
    await transport.send({
      id: 0,
      method: "initialize",
      params: {
        capabilities: {},
        clientInfo: {
          name: "matchday-commerce-autopilot",
          title: "Matchday Commerce Autopilot",
          version: "0.1.0",
        },
      },
    });
    await waitForResponse(reader, 0, events, textParts);
    await transport.send({ method: "initialized", params: {} });
    await transport.send({
      id: 1,
      method: "thread/start",
      params: {
        approvalPolicy: "never",
        cwd: tmpdir(),
        developerInstructions:
          "You are embedded in Matchday Commerce Autopilot as a concise merchant strategy peer. Use only the user-provided context. Do not inspect files, run commands, or call tools. Return the requested final answer directly.",
        model,
        serviceName: "matchday-studio",
      },
    });

    const threadResponse = await waitForResponse(reader, 1, events, textParts);
    const thread = threadResponse.result?.thread as { id?: string } | undefined;
    const threadId = thread?.id ?? "thread-matchday-app";

    await transport.send({
      id: 2,
      method: "turn/start",
      params: {
        effort: "low",
        input: [{ text: input, type: "text" }],
        outputSchema,
        threadId,
      },
    });
    const turnResponse = await waitForResponse(reader, 2, events, textParts);
    const turn = turnResponse.result?.turn as { id?: string } | undefined;
    const turnId = turn?.id ?? "turn-matchday-app";
    await waitForTurnCompleted(reader, events, textParts, turnId);

    return {
      events,
      text: textParts.join(""),
      threadId,
      turnId,
    };
  } finally {
    await transport.close();
  }
}

const studioOutputSchema = {
  additionalProperties: false,
  properties: {
    campaignSuggestion: {
      additionalProperties: false,
      properties: {
        discountPercent: { maximum: 50, minimum: 1, type: "number" },
        featuredProduct: { type: "string" },
        minimumBasketValueMinor: { minimum: 0, type: "number" },
        name: { type: "string" },
      },
      required: [
        "name",
        "discountPercent",
        "featuredProduct",
        "minimumBasketValueMinor",
      ],
      type: "object",
    },
    insights: {
      items: {
        additionalProperties: false,
        properties: {
          body: { type: "string" },
          citations: { items: { type: "string" }, type: "array" },
          summary: { type: "string" },
          title: { type: "string" },
        },
        required: ["title", "summary", "body", "citations"],
        type: "object",
      },
      maxItems: 2,
      minItems: 1,
      type: "array",
    },
    merchantNote: { type: "string" },
  },
  required: ["merchantNote", "campaignSuggestion", "insights"],
  type: "object",
} as const;

function createStdioCodexTransport(): CodexAppServerTransport {
  const proc = spawn("codex", ["app-server"], {
    stdio: ["pipe", "pipe", "ignore"],
  });
  const rl = readline.createInterface({ input: proc.stdout });
  const messages: JsonRpcMessage[] = [];
  const waiters: Array<() => void> = [];
  let closed = false;

  rl.on("line", (line) => {
    try {
      messages.push(JSON.parse(line) as JsonRpcMessage);
      waiters.shift()?.();
    } catch {
      // Ignore malformed diagnostic output; app-server protocol messages are JSON.
    }
  });
  proc.on("close", () => {
    closed = true;
    waiters.splice(0).forEach((resolve) => resolve());
  });

  return {
    async close() {
      rl.close();
      proc.kill();
    },
    async *read() {
      while (!closed || messages.length > 0) {
        const message = messages.shift();
        if (message) {
          yield message;
          continue;
        }

        await new Promise<void>((resolve) => waiters.push(resolve));
      }
    },
    async send(message: unknown) {
      proc.stdin.write(`${JSON.stringify(message)}\n`);
    },
  };
}

async function waitForResponse(
  reader: AsyncIterator<JsonRpcMessage>,
  id: number,
  events: CodexAppServerEvent[],
  textParts: string[],
): Promise<JsonRpcMessage> {
  for (;;) {
    const { done, value } = await reader.next();

    if (done) {
      throw new Error("Codex App Server closed before completing the turn");
    }

    if (value.id === id) {
      if (value.error) {
        throw new Error(value.error.message);
      }

      return value;
    }

    collectNotification(value, events, textParts);
  }
}

function collectNotification(
  message: JsonRpcMessage,
  events: CodexAppServerEvent[],
  textParts: string[],
) {
  if (message.method === "turn/started") {
    pushEvent(events, {
      label: "Codex started the turn.",
      tone: "active",
    });
    return;
  }

  if (message.method === "turn/completed") {
    pushEvent(events, {
      label: "Codex completed the turn.",
      tone: "success",
    });
    return;
  }

  if (message.method === "item/started") {
    const item = message.params?.item as { type?: string } | undefined;
    pushEvent(events, {
      label:
        item?.type === "agentMessage"
          ? "Codex began drafting a merchant response."
          : `Codex started ${item?.type ?? "a work item"}.`,
      tone: "active",
    });
    return;
  }

  if (message.method === "item/completed") {
    const item = message.params?.item as { text?: unknown; type?: string } | undefined;

    if (
      item?.type === "agentMessage" &&
      typeof item.text === "string" &&
      textParts.join("") !== item.text
    ) {
      textParts.splice(0, textParts.length, item.text);
    }

    pushEvent(events, {
      label:
        item?.type === "agentMessage"
          ? "Codex finalized the merchant response."
          : `Codex completed ${item?.type ?? "a work item"}.`,
      tone: "success",
    });
    return;
  }

  if (message.method === "item/agentMessage/delta") {
    const delta = message.params?.delta;

    if (typeof delta === "string") {
      textParts.push(delta);
    }

    pushEvent(events, {
      label: "Codex streamed response text.",
      tone: "active",
    });
    return;
  }

  if (message.method === "session_configured") {
    pushEvent(events, {
      label: "Codex transport initialized.",
      tone: "active",
    });
  }
}

function pushEvent(
  events: CodexAppServerEvent[],
  event: CodexAppServerEvent,
) {
  if (!events.some((existing) => existing.label === event.label)) {
    events.push(event);
  }
}

async function waitForTurnCompleted(
  reader: AsyncIterator<JsonRpcMessage>,
  events: CodexAppServerEvent[],
  textParts: string[],
  turnId: string,
) {
  for (;;) {
    const { done, value } = await reader.next();

    if (done) {
      throw new Error("Codex App Server closed before completing the turn");
    }

    collectNotification(value, events, textParts);

    if (value.method === "turn/completed") {
      const completedTurn = value.params?.turn as { id?: string } | undefined;

      if (!completedTurn?.id || completedTurn.id === turnId) {
        return;
      }
    }
  }
}
