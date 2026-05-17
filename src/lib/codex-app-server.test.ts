import { describe, expect, it } from "vitest";
import { tmpdir } from "node:os";
import {
  createStdioCodexTransport,
  runCodexAppServerTurn,
  runCodexAppServerTurns,
} from "./codex-app-server";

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

  it("defaults app-server threads outside the repository unless cwd is supplied", async () => {
    const sentMessages: unknown[] = [];
    const transport = {
      async close() {},
      async send(message: unknown) {
        sentMessages.push(message);
      },
      async *read() {
        yield { id: 0, result: {} };
        yield { id: 1, result: { thread: { id: "thread-isolated" } } };
        yield { id: 2, result: { turn: { id: "turn-isolated" } } };
        yield {
          method: "turn/completed",
          params: { turn: { id: "turn-isolated", status: "completed" } },
        };
      },
    };

    await runCodexAppServerTurn({
      input: "Plan England v Croatia",
      transport,
    });

    expect(sentMessages).toContainEqual(
      expect.objectContaining({
        id: 1,
        method: "thread/start",
        params: expect.objectContaining({
          cwd: tmpdir(),
        }),
      }),
    );
    expect(sentMessages).not.toContainEqual(
      expect.objectContaining({
        id: 1,
        method: "thread/start",
        params: expect.objectContaining({
          cwd: process.cwd(),
        }),
      }),
    );
  });

  it("honors an explicit app-server cwd from callers that opt into project context", async () => {
    const sentMessages: unknown[] = [];
    const transport = {
      async close() {},
      async send(message: unknown) {
        sentMessages.push(message);
      },
      async *read() {
        yield { id: 0, result: {} };
        yield { id: 1, result: { thread: { id: "thread-project" } } };
        yield { id: 2, result: { turn: { id: "turn-project" } } };
        yield {
          method: "turn/completed",
          params: { turn: { id: "turn-project", status: "completed" } },
        };
      },
    };

    await runCodexAppServerTurn({
      cwd: process.cwd(),
      input: "Plan England v Croatia",
      transport,
    });

    expect(sentMessages).toContainEqual(
      expect.objectContaining({
        id: 1,
        method: "thread/start",
        params: expect.objectContaining({
          cwd: process.cwd(),
        }),
      }),
    );
  });

  it("can run multiple turns through one app-server thread", async () => {
    const sentMessages: unknown[] = [];
    const transport = {
      closeCalls: 0,
      async send(message: unknown) {
        sentMessages.push(message);
      },
      async *read() {
        yield { id: 0, result: {} };
        yield { id: 1, result: { thread: { id: "thread-live" } } };
        yield { id: 2, result: { turn: { id: "turn-fan" } } };
        yield {
          method: "item/agentMessage/delta",
          params: { delta: "{\"predictedScore\":\"England 1-0 Croatia\"}" },
        };
        yield {
          method: "turn/completed",
          params: { turn: { id: "turn-fan", status: "completed" } },
        };
        yield { id: 3, result: { turn: { id: "turn-merchant" } } };
        yield {
          method: "item/agentMessage/delta",
          params: { delta: "{\"proposals\":[]}" },
        };
        yield {
          method: "turn/completed",
          params: { turn: { id: "turn-merchant", status: "completed" } },
        };
      },
      async close() {
        this.closeCalls += 1;
      },
    };

    const results = await runCodexAppServerTurns({
      transport,
      turns: [{ input: "Fan turn" }, { input: "Merchant turn" }],
    });

    expect(results).toHaveLength(2);
    expect(results.map((result) => result.threadId)).toEqual(["thread-live", "thread-live"]);
    expect(results.map((result) => result.turnId)).toEqual(["turn-fan", "turn-merchant"]);
    expect(results.map((result) => result.text)).toEqual([
      "{\"predictedScore\":\"England 1-0 Croatia\"}",
      "{\"proposals\":[]}",
    ]);
    expect(
      sentMessages.filter(
        (message) =>
          typeof message === "object" &&
          message !== null &&
          "method" in message &&
          message.method === "thread/start",
      ),
    ).toHaveLength(1);
    expect(sentMessages).toContainEqual(
      expect.objectContaining({
        id: 1,
        method: "thread/start",
        params: expect.objectContaining({
          cwd: tmpdir(),
          model: "gpt-5.4",
        }),
      }),
    );
    expect(sentMessages).toContainEqual(
      expect.objectContaining({
        id: 2,
        method: "turn/start",
        params: expect.objectContaining({ input: [{ text: "Fan turn", type: "text" }] }),
      }),
    );
    expect(sentMessages).toContainEqual(
      expect.objectContaining({
        id: 3,
        method: "turn/start",
        params: expect.objectContaining({ input: [{ text: "Merchant turn", type: "text" }] }),
      }),
    );
    expect(transport.closeCalls).toBe(1);
  });

  it("surfaces a missing codex binary as a spawn error", async () => {
    const transport = createStdioCodexTransport({
      command: "codex-definitely-missing-for-test",
    });

    await expect(
      runCodexAppServerTurn({
        input: "Plan England v Croatia",
        transport,
      }),
    ).rejects.toThrow("codex binary missing");
  });

  it("surfaces failed app-server turns instead of parsing empty text", async () => {
    const transport = {
      async send() {},
      async *read() {
        yield { id: 0, result: {} };
        yield { id: 1, result: { thread: { id: "thread-live" } } };
        yield { id: 2, result: { turn: { id: "turn-live" } } };
        yield {
          method: "turn/completed",
          params: {
            turn: {
              error: { message: "invalid_json_schema" },
              id: "turn-live",
              status: "failed",
            },
          },
        };
      },
      async close() {},
    };

    await expect(
      runCodexAppServerTurn({
        input: "Generate live proposal candidates",
        transport,
      }),
    ).rejects.toThrow("invalid_json_schema");
  });
});
