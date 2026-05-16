import type { TeamCode } from "./tournament";

export type CodexStudioMode =
  | "tactician"
  | "rivalry"
  | "final-whistle"
  | "fan-pulse";

export type MatchdayInsightStatus = "draft" | "published";

export type MatchdayInsight = {
  id: string;
  tenantId: string;
  category: CodexStudioMode;
  title: string;
  summary: string;
  body: string;
  citations: readonly string[];
  targetTeamCode: TeamCode | null;
  targetMatchId: string | null;
  status: MatchdayInsightStatus;
  createdByUserId: string;
  createdAt: string;
  publishedAt: string | null;
};

export type MatchdayInsightInput = {
  category: CodexStudioMode;
  title: string;
  summary: string;
  body: string;
  citations: readonly string[];
  targetTeamCode?: TeamCode | null;
  targetMatchId?: string | null;
  status: MatchdayInsightStatus;
};

export const codexStudioModes: Array<{
  description: string;
  label: string;
  mode: CodexStudioMode;
}> = [
  {
    description: "Turn the current offer into merchant actions.",
    label: "Matchday Tactician",
    mode: "tactician",
  },
  {
    description: "Source-safe story cards for fan interest.",
    label: "Rivalry Receipts",
    mode: "rivalry",
  },
  {
    description: "Post-match offers from the explicit result.",
    label: "Final-Whistle Offer Room",
    mode: "final-whistle",
  },
  {
    description: "Approval-ready copy and merch positioning.",
    label: "Fan Pulse Lab",
    mode: "fan-pulse",
  },
];
