import { describe, expect, it } from "vitest";
import { deriveReplayTick } from "./replay-clock";
import type { LiveMatchEvent } from "./schema";

const events = [eventAt(0, 0, 1), eventAt(0, 30, 2), eventAt(1, 0, 3), eventAt(45, 0, 4)];

describe("replay clock", () => {
  it("maps one real second to thirty match seconds", () => {
    expect(
      deriveReplayTick({
        compressionRate: 30,
        events,
        nowMs: 31_000,
        replayStartedAtMs: 30_000,
      }),
    ).toMatchObject({ eventIndex: 1, matchSeconds: 30 });
  });

  it("is deterministic for tabs opened at the same wall-clock time", () => {
    const first = deriveReplayTick({
      compressionRate: 30,
      events,
      nowMs: 61_000,
      replayStartedAtMs: 30_000,
    });
    const second = deriveReplayTick({
      compressionRate: 30,
      events,
      nowMs: 61_000,
      replayStartedAtMs: 30_000,
    });

    expect(second).toEqual(first);
  });

  it("clamps before the first event and after the final event", () => {
    expect(
      deriveReplayTick({
        compressionRate: 30,
        events,
        nowMs: 29_000,
        replayStartedAtMs: 30_000,
      }),
    ).toMatchObject({ eventIndex: 0, matchSeconds: 0 });

    expect(
      deriveReplayTick({
        compressionRate: 30,
        events,
        nowMs: 300_000,
        replayStartedAtMs: 30_000,
      }),
    ).toMatchObject({ eventIndex: events.length - 1, matchSeconds: 8_100 });
  });

  it("chooses the latest event index when generated events share a match second", () => {
    const generatedStyleEvents = [
      eventAt(0, 0, 1),
      eventAt(0, 30, 2),
      eventAt(0, 30, 3),
      eventAt(0, 30, 4),
      eventAt(1, 0, 5),
    ];

    expect(
      deriveReplayTick({
        compressionRate: 30,
        events: generatedStyleEvents,
        nowMs: 31_000,
        replayStartedAtMs: 30_000,
      }),
    ).toMatchObject({ eventIndex: 3, matchSeconds: 30 });
  });
});

function eventAt(minute: number, second: number, index: number): LiveMatchEvent {
  return {
    id: `event-${index}`,
    index,
    minute,
    period: 1,
    second,
    team: { id: 1, name: "England" },
    timestamp: `00:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}.000`,
    type: { id: 30, name: "Pass" },
  };
}
