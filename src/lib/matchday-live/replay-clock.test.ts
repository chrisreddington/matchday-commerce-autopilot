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

  it("surfaces future replay anchors in clamp mode", () => {
    const onFutureReplayAnchor = vi.fn();

    expect(
      deriveReplayTick({
        compressionRate: 30,
        events,
        nowMs: 29_000,
        onFutureReplayAnchor,
        replayStartedAtMs: 30_000,
      }),
    ).toMatchObject({ eventIndex: 0, matchSeconds: 0 });
    expect(onFutureReplayAnchor).toHaveBeenCalledWith({
      nowMs: 29_000,
      replayStartedAtMs: 30_000,
    });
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
  it("starts demo replay from page load instead of the fixture kickoff timestamp", () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);

    try {
      const { result, unmount } = renderHook(() =>
        useReplayClock({
          events,
          kickoffAt: "2026-06-17T20:00:00.000Z",
        }),
      );

      expect(result.current).toEqual({ eventIndex: 0, matchSeconds: 0 });

      act(() => {
        vi.advanceTimersByTime(1_000);
      });

      expect(result.current).toEqual({ eventIndex: 0, matchSeconds: 2 });
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("uses a watchable two-times default replay cadence for visible HUD updates", () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);

    try {
      const { result, unmount } = renderHook(() =>
        useReplayClock({
          events,
          kickoffAt: "1970-01-01T00:00:00.000Z",
        }),
      );

      expect(result.current).toEqual({ eventIndex: 0, matchSeconds: 0 });

      act(() => {
        vi.advanceTimersByTime(1_000);
      });

      expect(result.current).toEqual({ eventIndex: 0, matchSeconds: 2 });

      act(() => {
        vi.advanceTimersByTime(14_000);
      });

      expect(result.current).toEqual({ eventIndex: 1, matchSeconds: 30 });
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops at full-time instead of looping back to kickoff", () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);

    try {
      const { result, unmount } = renderHook(() =>
        useReplayClock({
          events,
          kickoffAt: "1970-01-01T00:00:00.000Z",
        }),
      );

      act(() => {
        vi.advanceTimersByTime(2_000_000);
      });

      expect(result.current).toEqual({ eventIndex: events.length - 1, matchSeconds: 2_700 });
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
