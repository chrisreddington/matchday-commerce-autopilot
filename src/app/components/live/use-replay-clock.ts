"use client";

import { useEffect, useMemo, useState } from "react";
import { deriveReplayTick } from "@/lib/matchday-live/replay-clock";
import type { ReplayTick } from "@/lib/matchday-live/replay-clock";
import type { LiveMatchEvent } from "@/lib/matchday-live/schema";

const DEFAULT_REPLAY_COMPRESSION_RATE = 2;
const REPLAY_TIMER_INTERVAL_MS = 1_000;

export function useReplayClock({
  compressionRate = DEFAULT_REPLAY_COMPRESSION_RATE,
  events,
  kickoffAt,
}: {
  compressionRate?: number;
  events: readonly LiveMatchEvent[];
  kickoffAt: string;
}): ReplayTick {
  const fixtureKickoffAtMs = useMemo(() => Date.parse(kickoffAt), [kickoffAt]);
  const [replayAnchorMs] = useState(() => Date.now());
  const [nowMs, setNowMs] = useState(replayAnchorMs);

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), REPLAY_TIMER_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" &&
      Number.isFinite(fixtureKickoffAtMs) &&
      fixtureKickoffAtMs > replayAnchorMs
    ) {
      console.warn(
        "[matchday-live] Fixture kickoff is in the future; demo replay uses the page-load timestamp as its clock anchor.",
      );
    }
  }, [fixtureKickoffAtMs, replayAnchorMs]);

  return deriveReplayTick({
    compressionRate,
    events,
    nowMs,
    replayMode: "clamp",
    replayStartedAtMs: replayAnchorMs,
  });
}
