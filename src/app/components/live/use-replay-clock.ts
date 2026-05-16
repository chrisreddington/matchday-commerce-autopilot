"use client";

import { useEffect, useMemo, useState } from "react";
import { deriveReplayTick } from "@/lib/matchday-live/replay-clock";
import type { ReplayTick } from "@/lib/matchday-live/replay-clock";
import type { LiveMatchEvent } from "@/lib/matchday-live/schema";

export function useReplayClock({
  compressionRate = 30,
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
    const interval = window.setInterval(() => setNowMs(Date.now()), 500);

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
