import type { LiveMatchEvent } from "./schema";

export type ReplayTickInput = {
  compressionRate: number;
  events: readonly LiveMatchEvent[];
  nowMs: number;
  replayStartedAtMs: number;
};

export type ReplayTick = {
  eventIndex: number;
  matchSeconds: number;
};

export function deriveReplayTick({
  compressionRate,
  events,
  nowMs,
  replayStartedAtMs,
}: ReplayTickInput): ReplayTick {
  const elapsedRealSeconds = Math.max(0, (nowMs - replayStartedAtMs) / 1000);
  const matchSeconds = Math.floor(elapsedRealSeconds * compressionRate);
  const eventIndex = Math.max(
    0,
    events.findLastIndex((event) => toMatchSeconds(event) <= matchSeconds),
  );

  return { eventIndex, matchSeconds };
}

function toMatchSeconds(event: LiveMatchEvent) {
  return event.minute * 60 + event.second;
}
