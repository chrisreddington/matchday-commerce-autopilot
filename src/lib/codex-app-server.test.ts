import { describe, expect, it } from "vitest";
import { runCodexAppServerTurn } from "./codex-app-server";

describe("Codex App Server adapter", () => {
  it("initializes app-server and starts a thread turn over the transport", async () => {
    const sentMessages: unknown[] = [];
    const transport = {
      async send(message: unknown) {
        sentMessages.push(message);
      },
      async *read() {
        yield { id: 0, result: {} };
        yield { method: "session_configured", params: {} };
        yield { id: 1, result: { thread: { id: "thread-matchday" } } };
        yield {
          method: "item/agentMessage/delta",
          params: { delta: "Draft the opener story." },
        };
        yield { id: 2, result: { turn: { id: "turn-matchday" } } };
        yield {
          method: "turn/completed",
          params: { turn: { id: "turn-matchday", status: "completed" } },
        };
      },
      async close() {},
    };

    const result = await runCodexAppServerTurn({
      input: "Plan England v Croatia",
      transport,
    });

    expect(sentMessages).toMatchObject([
      {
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
      },
      { method: "initialized", params: {} },
      {
        id: 1,
        method: "thread/start",
        params: {
          approvalPolicy: "never",
          model: "gpt-5.4",
          serviceName: "matchday-studio",
        },
      },
      {
        id: 2,
        method: "turn/start",
        params: {
          effort: "low",
          input: [{ text: "Plan England v Croatia", type: "text" }],
          threadId: "thread-matchday",
        },
      },
    ]);
    expect(result.threadId).toBe("thread-matchday");
    expect(result.text).toContain("Draft the opener story.");
    expect(result.events).toContainEqual({
      label: "Codex streamed response text.",
      tone: "active",
    });
  });

  it("continues streaming after turn/start acknowledges the turn", async () => {
    const transport = {
      async send() {},
      async *read() {
        yield { id: 0, result: {} };
        yield { id: 1, result: { thread: { id: "thread-streamed" } } };
        yield { id: 2, result: { turn: { id: "turn-streamed" } } };
        yield {
          method: "turn/started",
          params: { turn: { id: "turn-streamed" } },
        };
        yield {
          method: "item/started",
          params: { item: { id: "item-1", type: "agentMessage" } },
        };
        yield {
          method: "item/agentMessage/delta",
          params: { delta: "Generated rivalry receipt." },
        };
        yield {
          method: "item/completed",
          params: {
            item: {
              id: "item-1",
              text: "Generated rivalry receipt.",
              type: "agentMessage",
            },
          },
        };
        yield {
          method: "turn/completed",
          params: { turn: { id: "turn-streamed", status: "completed" } },
        };
      },
      async close() {},
    };

    const result = await runCodexAppServerTurn({
      input: "Generate merchant-ready cards",
      transport,
    });

    expect(result.text).toBe("Generated rivalry receipt.");
    expect(result.events).toContainEqual({
      label: "Codex completed the turn.",
      tone: "success",
    });
  });

  it("uses a caller-supplied output schema for the app-server turn", async () => {
    const sentMessages: unknown[] = [];
    const outputSchema = {
      additionalProperties: false,
      properties: {
        proposals: { type: "array" },
      },
      required: ["proposals"],
      type: "object",
    } as const;
    const transport = {
      async send(message: unknown) {
        sentMessages.push(message);
      },
      async *read() {
        yield { id: 0, result: {} };
        yield { id: 1, result: { thread: { id: "thread-live" } } };
        yield { id: 2, result: { turn: { id: "turn-live" } } };
        yield {
          method: "turn/completed",
          params: { turn: { id: "turn-live", status: "completed" } },
        };
      },
      async close() {},
    };

    await runCodexAppServerTurn({
      input: "Generate live proposal candidates",
      outputSchema,
      transport,
    });

    expect(sentMessages).toContainEqual(
      expect.objectContaining({
        id: 2,
        method: "turn/start",
        params: expect.objectContaining({
          outputSchema,
          threadId: "thread-live",
        }),
      }),
    );
  });
});
