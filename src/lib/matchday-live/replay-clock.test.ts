import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useReplayClock } from "@/app/components/live/use-replay-clock";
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

  it("clamps before the first event", () => {
    expect(
      deriveReplayTick({
        compressionRate: 30,
        events,
        nowMs: 29_000,
        replayStartedAtMs: 30_000,
      }),
    ).toMatchObject({ eventIndex: 0, matchSeconds: 0 });
  });

  it("loops from a future fixture anchor for synchronized demo replay", () => {
    const first = deriveReplayTick({
      compressionRate: 30,
      events,
      nowMs: 1_000,
      replayMode: "loop",
      replayStartedAtMs: 90_000,
    });
    const second = deriveReplayTick({
      compressionRate: 30,
      events,
      nowMs: 2_000,
      replayMode: "loop",
      replayStartedAtMs: 90_000,
    });

    expect(first).toMatchObject({ eventIndex: 1, matchSeconds: 30 });
    expect(second).toMatchObject({ eventIndex: 2, matchSeconds: 60 });
  });

  it("clamps match seconds and event index after the final event", () => {
    expect(
      deriveReplayTick({
        compressionRate: 30,
        events,
        nowMs: 300_000,
        replayStartedAtMs: 30_000,
      }),
    ).toMatchObject({ eventIndex: events.length - 1, matchSeconds: 2_700 });
  });

  it("returns a deterministic empty state when there are no events", () => {
    expect(
      deriveReplayTick({
        compressionRate: 30,
        events: [],
        nowMs: 31_000,
        replayStartedAtMs: 30_000,
      }),
    ).toEqual({ eventIndex: -1, matchSeconds: 0 });
  });

  it("returns a deterministic safe state for invalid wall-clock inputs", () => {
    expect(
      deriveReplayTick({
        compressionRate: 30,
        events,
        nowMs: Number.NaN,
        replayStartedAtMs: 30_000,
      }),
    ).toEqual({ eventIndex: 0, matchSeconds: 0 });

    expect(
      deriveReplayTick({
        compressionRate: 30,
        events,
        nowMs: 31_000,
        replayStartedAtMs: Number.NaN,
      }),
    ).toEqual({ eventIndex: 0, matchSeconds: 0 });

    expect(
      deriveReplayTick({
        compressionRate: 30,
        events: [],
        nowMs: Number.NaN,
        replayStartedAtMs: Number.NaN,
      }),
    ).toEqual({ eventIndex: -1, matchSeconds: 0 });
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

describe("useReplayClock", () => {
  it("uses the replay anchor for the first render instead of reading Date.now during render", () => {
    const originalDateNow = Date.now;
    Date.now = () => 300_000;

    try {
      const { result } = renderHook(() =>
        useReplayClock({
          events,
          replayStartedAt: "1970-01-01T00:00:30.000Z",
        }),
      );

      expect(result.current).toEqual({ eventIndex: 0, matchSeconds: 0 });
    } finally {
      Date.now = originalDateNow;
    }
  });

  it("uses a calm default replay cadence for visible HUD updates", () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);

    try {
      const { result, unmount } = renderHook(() =>
        useReplayClock({
          events,
          replayStartedAt: "1970-01-01T00:00:00.000Z",
        }),
      );

      expect(result.current).toEqual({ eventIndex: 0, matchSeconds: 0 });

      act(() => {
        vi.advanceTimersByTime(1_000);
      });

      expect(result.current).toEqual({ eventIndex: 0, matchSeconds: 5 });

      act(() => {
        vi.advanceTimersByTime(5_000);
      });

      expect(result.current).toEqual({ eventIndex: 1, matchSeconds: 30 });
      unmount();
    } finally {
      vi.useRealTimers();
    }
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
