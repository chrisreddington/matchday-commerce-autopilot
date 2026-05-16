"use client";

import { useEffect, useMemo, useState } from "react";
import { deriveReplayTick } from "@/lib/matchday-live/replay-clock";
import type { ReplayTick } from "@/lib/matchday-live/replay-clock";
import type { LiveMatchEvent } from "@/lib/matchday-live/schema";

const DEFAULT_REPLAY_COMPRESSION_RATE = 5;
const REPLAY_TIMER_INTERVAL_MS = 1_000;

export function useReplayClock({
  compressionRate = DEFAULT_REPLAY_COMPRESSION_RATE,
  events,
  replayStartedAt,
}: {
  compressionRate?: number;
  events: readonly LiveMatchEvent[];
  replayStartedAt: string;
}): ReplayTick {
  const replayStartedAtMs = useMemo(() => Date.parse(replayStartedAt), [replayStartedAt]);
  const [nowMs, setNowMs] = useState(replayStartedAtMs);

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), REPLAY_TIMER_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, []);

  return deriveReplayTick({
    compressionRate,
    events,
    nowMs,
    replayMode: "loop",
    replayStartedAtMs,
  });
}
