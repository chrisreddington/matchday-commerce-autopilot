import type { LiveMatchEvent } from "./schema";

export type ReplayTickInput = {
  compressionRate: number;
  events: readonly LiveMatchEvent[];
  nowMs: number;
  replayMode?: "clamp" | "loop";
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
  replayMode = "clamp",
  replayStartedAtMs,
}: ReplayTickInput): ReplayTick {
  if (events.length === 0) {
    return { eventIndex: -1, matchSeconds: 0 };
  }

  if (!Number.isFinite(nowMs) || !Number.isFinite(replayStartedAtMs)) {
    return { eventIndex: 0, matchSeconds: 0 };
  }

  const finalMatchSeconds = toMatchSeconds(events[events.length - 1]);
  const elapsedRealSeconds =
    replayMode === "loop"
      ? getLoopedElapsedRealSeconds({
          compressionRate,
          finalMatchSeconds,
          nowMs,
          replayStartedAtMs,
        })
      : Math.max(0, (nowMs - replayStartedAtMs) / 1000);
  const matchSeconds = Math.min(Math.floor(elapsedRealSeconds * compressionRate), finalMatchSeconds);
  const eventIndex = Math.max(
    0,
    events.findLastIndex((event) => toMatchSeconds(event) <= matchSeconds),
  );

  return { eventIndex, matchSeconds };
}

function toMatchSeconds(event: LiveMatchEvent) {
  return event.minute * 60 + event.second;
}

function getLoopedElapsedRealSeconds({
  compressionRate,
  finalMatchSeconds,
  nowMs,
  replayStartedAtMs,
}: {
  compressionRate: number;
  finalMatchSeconds: number;
  nowMs: number;
  replayStartedAtMs: number;
}) {
  if (compressionRate <= 0 || finalMatchSeconds <= 0) {
    return 0;
  }

  const replayDurationMs = (finalMatchSeconds / compressionRate) * 1000;
  const elapsedMs = nowMs - replayStartedAtMs;

  return positiveModulo(elapsedMs, replayDurationMs) / 1000;
}

function positiveModulo(value: number, modulus: number) {
  return ((value % modulus) + modulus) % modulus;
}
