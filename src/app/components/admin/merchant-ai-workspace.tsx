"use client";

import { Badge } from "@openai/apps-sdk-ui/components/Badge";
import { Button } from "@openai/apps-sdk-ui/components/Button";
import { Checkbox } from "@openai/apps-sdk-ui/components/Checkbox";
import {
  Assistant,
  Bolt,
  CheckCircle,
  ChevronRight,
} from "@openai/apps-sdk-ui/components/Icon";
import { useMemo, useState, type FormEvent } from "react";

export type MerchantInventoryAction = {
  id: string;
  intent: "create" | "update" | "delete";
  label: string;
  sku: string;
  summary: string;
};

export type MerchantAiEnrichmentAction = {
  id: string;
  label: string;
  status: "ready" | "running" | "applied";
  summary: string;
};

export type MerchantFanMomentApproval = {
  id: string;
  approved: boolean;
  channel: string;
  copy: string;
  title: string;
};

export type MerchantEventSuggestion = {
  id: string;
  actionLabel: string;
  confidence: "Low" | "Medium" | "High";
  impact: string;
  moment: string;
  title: string;
};

export type MerchantTechnicalProof = {
  events: string[];
  transport: string;
};

export type MerchantTurnStatus = {
  label: string;
  state: "idle" | "running" | "applying" | "published" | "error";
  turnId?: string;
};

export type MerchantAiWorkspaceProps = {
  aiEnrichmentActions: MerchantAiEnrichmentAction[];
  eventSuggestions: MerchantEventSuggestion[];
  fanMomentApprovals: MerchantFanMomentApproval[];
  inventoryActions: MerchantInventoryAction[];
  merchantName: string;
  technicalProof: MerchantTechnicalProof;
  turnStatus: MerchantTurnStatus;
  onApplyEventSuggestion: (suggestionId: string) => void;
  onApplyInventoryAction: (actionId: string) => void;
  onApprovalChange: (approvalId: string, approved: boolean) => void;
  onPublishApprovals: (approvalIds: string[]) => void;
  onRunAiEnrichment: (actionId: string) => void;
  onSubmitTurn: (prompt: string) => void;
};

const intentTone = {
  create: "success",
  delete: "danger",
  update: "info",
} as const;

const statusTone = {
  applying: "warning",
  error: "danger",
  idle: "secondary",
  published: "success",
  running: "info",
} as const;

export function MerchantAiWorkspace({
  aiEnrichmentActions,
  eventSuggestions,
  fanMomentApprovals,
  inventoryActions,
  merchantName,
  technicalProof,
  turnStatus,
  onApplyEventSuggestion,
  onApplyInventoryAction,
  onApprovalChange,
  onPublishApprovals,
  onRunAiEnrichment,
  onSubmitTurn,
}: MerchantAiWorkspaceProps) {
  const [prompt, setPrompt] = useState("");

  const approvedIds = useMemo(
    () =>
      fanMomentApprovals
        .filter((moment) => moment.approved)
        .map((moment) => moment.id),
    [fanMomentApprovals],
  );
  const approvedCount = approvedIds.length;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      return;
    }

    onSubmitTurn(trimmedPrompt);
    setPrompt("");
  }

  return (
    <section className="merchant-ai-workspace matchday-panel-light">
      <div className="merchant-ai-workspace__header">
        <div>
          <p className="matchday-section-kicker">AI control room</p>
          <h2 className="mt-2 text-2xl font-black">Merchant AI Workspace</h2>
          <p className="mt-2 text-sm font-semibold text-slate-600">
            {merchantName}
          </p>
        </div>
        <div className="merchant-ai-workspace__status" aria-live="polite">
          <Badge color={statusTone[turnStatus.state]} pill>
            {turnStatus.label}
          </Badge>
          {turnStatus.turnId ? (
            <span className="merchant-ai-workspace__turn">{turnStatus.turnId}</span>
          ) : null}
        </div>
      </div>

      <form className="merchant-ai-workspace__turn-form" onSubmit={handleSubmit}>
        <label className="merchant-ai-workspace__prompt">
          <span>Ask AI for a merchant action</span>
          <textarea
            className="matchday-input merchant-ai-workspace__textarea"
            placeholder="Ask for a margin-safe bundle, stock move, or fan moment..."
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
          />
        </label>
        <Button
          color="primary"
          disabled={!prompt.trim()}
          size="lg"
          type="submit"
        >
          <Assistant />
          Send turn
        </Button>
      </form>

      <div className="merchant-ai-workspace__grid">
        {inventoryActions.length > 0 ? (
          <section className="merchant-ai-workspace__pane">
            <div className="merchant-ai-workspace__pane-heading">
              <div>
                <p className="matchday-section-kicker">Inventory</p>
                <h3>Action queue</h3>
              </div>
              <Badge color="secondary" pill>
                {inventoryActions.length} actions
              </Badge>
            </div>
            <div className="merchant-ai-workspace__stack">
              {inventoryActions.map((action) => (
                <article className="merchant-ai-workspace__action" key={action.id}>
                  <div>
                    <Badge color={intentTone[action.intent]} pill>
                      {action.intent}
                    </Badge>
                    <h4>{action.label}</h4>
                    <p>{action.summary}</p>
                    <span>{action.sku}</span>
                  </div>
                  <Button
                    color={action.intent === "delete" ? "danger" : "success"}
                    size="sm"
                    type="button"
                    variant="soft"
                    onClick={() => onApplyInventoryAction(action.id)}
                  >
                    <CheckCircle />
                    Apply {action.intent} {stripLeadingVerb(action.label)}
                  </Button>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section className="merchant-ai-workspace__pane">
          <div className="merchant-ai-workspace__pane-heading">
            <div>
              <p className="matchday-section-kicker">AI enrichment</p>
              <h3>Product boosts</h3>
            </div>
            <Badge color="discovery" pill>
              Codex-ready
            </Badge>
          </div>
          <div className="merchant-ai-workspace__stack">
            {aiEnrichmentActions.map((action) => (
              <article className="merchant-ai-workspace__action" key={action.id}>
                <div>
                  <Badge
                    color={action.status === "applied" ? "success" : "info"}
                    pill
                  >
                    {action.status}
                  </Badge>
                  <h4>{action.label}</h4>
                  <p>{action.summary}</p>
                </div>
                <Button
                  aria-label={action.label}
                  color="primary"
                  disabled={action.status === "running"}
                  loading={action.status === "running"}
                  size="sm"
                  type="button"
                  onClick={() => onRunAiEnrichment(action.id)}
                >
                  <Bolt />
                  Run
                </Button>
              </article>
            ))}
          </div>
        </section>
      </div>

      {eventSuggestions.length > 0 ? (
        <section className="merchant-ai-workspace__live">
          <div className="merchant-ai-workspace__pane-heading">
            <div>
              <p className="matchday-section-kicker">Fixture pulse</p>
              <h3>Live England v Croatia</h3>
            </div>
            <Badge color="warning" pill>
              Merchant decision
            </Badge>
          </div>
          <div className="merchant-ai-workspace__event-grid">
            {eventSuggestions.map((suggestion) => (
              <article className="merchant-ai-workspace__event" key={suggestion.id}>
                <p className="merchant-ai-workspace__moment">{suggestion.moment}</p>
                <h4>{suggestion.title}</h4>
                <p>{suggestion.impact}</p>
                <div className="merchant-ai-workspace__event-footer">
                  <span>{suggestion.confidence} confidence</span>
                  <Button
                    color="success"
                    size="sm"
                    type="button"
                    onClick={() => onApplyEventSuggestion(suggestion.id)}
                  >
                    <ChevronRight />
                    {suggestion.actionLabel}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {fanMomentApprovals.length > 0 ? (
        <section className="merchant-ai-workspace__approvals">
          <div className="merchant-ai-workspace__pane-heading">
            <div>
              <p className="matchday-section-kicker">Fan moments</p>
              <h3>Approve fan moments</h3>
            </div>
            <Button
              color="primary"
              disabled={approvedCount === 0}
              type="button"
              onClick={() => onPublishApprovals(approvedIds)}
            >
              Publish {approvedCount} approved {approvedCount === 1 ? "moment" : "moments"}
            </Button>
          </div>
          <div className="merchant-ai-workspace__approval-list">
            {fanMomentApprovals.map((moment) => (
              <article className="merchant-ai-workspace__approval" key={moment.id}>
                <Checkbox
                  checked={moment.approved}
                  label={`Approve ${moment.title}`}
                  onCheckedChange={(approved) => onApprovalChange(moment.id, approved)}
                />
                <div>
                  <h4>{moment.title}</h4>
                  <p>{moment.copy}</p>
                  <span>Where this appears: {moment.channel}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <details
        className="merchant-ai-workspace__proof"
        data-testid="merchant-ai-technical-proof"
      >
        <summary>Technical proof</summary>
        <dl>
          <div>
            <dt>Transport</dt>
            <dd>{technicalProof.transport}</dd>
          </div>
          <div>
            <dt>Events</dt>
            <dd>
              <ul>
                {technicalProof.events.map((event) => (
                  <li key={event}>{event}</li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>
      </details>
    </section>
  );
}

function stripLeadingVerb(label: string) {
  return label.replace(/^(create|update|delete)\s+/i, "");
}
