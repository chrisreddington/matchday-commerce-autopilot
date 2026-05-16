import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  MerchantAiWorkspace,
  type MerchantAiWorkspaceProps,
} from "./merchant-ai-workspace";

const baseProps: MerchantAiWorkspaceProps = {
  aiEnrichmentActions: [
    {
      id: "enrich-home-shirt",
      label: "Enrich Home shirt",
      status: "ready",
      summary: "Generate fixture-aware copy and sizing notes.",
    },
  ],
  eventSuggestions: [
    {
      id: "eng-cro-live-window",
      actionLabel: "Apply 68-minute urgency banner",
      confidence: "High",
      impact: "Protect margin while England pressure builds.",
      moment: "68' England 1-1 Croatia",
      title: "Live England v Croatia event suggestion",
    },
  ],
  fanMomentApprovals: [
    {
      id: "rivalry-receipts",
      approved: false,
      channel: "Storefront Matchday Intel",
      copy: "England-Croatia brings opening-match tension.",
      title: "Rivalry receipts",
    },
    {
      id: "late-scarf-lift",
      approved: true,
      channel: "Product rail",
      copy: "Scarves move fastest when late goals feel possible.",
      title: "Late scarf lift",
    },
  ],
  inventoryActions: [
    {
      id: "create-scarf-bundle",
      intent: "create",
      label: "Create scarf bundle",
      sku: "ENG-SCARF-BUNDLE",
      summary: "Bundle scarf and pin for late-match demand.",
    },
    {
      id: "update-home-shirt",
      intent: "update",
      label: "Update Home shirt stock",
      sku: "ENG-HOME-26",
      summary: "Move 120 units into the matchday allocation.",
    },
    {
      id: "delete-old-banner",
      intent: "delete",
      label: "Delete expired banner",
      sku: "ENG-BANNER-OLD",
      summary: "Remove stale qualifying banner from approvals.",
    },
  ],
  merchantName: "England Retail",
  technicalProof: {
    events: ["initialize -> initialized", "thread-streamed", "tool-call-created"],
    transport: "stdio",
  },
  turnStatus: {
    label: "Streaming merchandising plan",
    state: "running",
    turnId: "turn-eng-cro-42",
  },
  onApplyEventSuggestion: vi.fn(),
  onApplyInventoryAction: vi.fn(),
  onApprovalChange: vi.fn(),
  onPublishApprovals: vi.fn(),
  onRunAiEnrichment: vi.fn(),
  onSubmitTurn: vi.fn(),
};

function renderWorkspace(overrides: Partial<MerchantAiWorkspaceProps> = {}) {
  const props = {
    ...baseProps,
    ...overrides,
  };

  render(<MerchantAiWorkspace {...props} />);

  return props;
}

describe("MerchantAiWorkspace", () => {
  it("presents merchant actions, live status, event suggestions, and collapsed proof", () => {
    renderWorkspace();

    expect(
      screen.getByRole("heading", { name: "Merchant AI Workspace" }),
    ).toBeInTheDocument();
    expect(screen.getByText("England Retail")).toBeInTheDocument();
    expect(screen.getByText("turn-eng-cro-42")).toBeInTheDocument();
    expect(screen.getByText("Streaming merchandising plan")).toBeInTheDocument();

    expect(screen.getByText("Create scarf bundle")).toBeInTheDocument();
    expect(screen.getByText("Update Home shirt stock")).toBeInTheDocument();
    expect(screen.getByText("Delete expired banner")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enrich Home shirt" })).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Live England v Croatia" }),
    ).toBeInTheDocument();
    expect(screen.getByText("68' England 1-1 Croatia")).toBeInTheDocument();
    expect(screen.getByText("Approve fan moments")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publish 1 approved moment" })).toBeInTheDocument();

    expect(screen.getByText("Technical proof")).toBeInTheDocument();
    expect(screen.getByText("stdio")).not.toBeVisible();
    expect(screen.getByText("thread-streamed")).not.toBeVisible();
  });

  it("routes all merchant actions through callback props", async () => {
    const user = userEvent.setup();
    const props = renderWorkspace();

    await user.type(
      screen.getByLabelText("Ask AI for a merchant action"),
      "Draft Croatia counter-pressure offer",
    );
    await user.click(screen.getByRole("button", { name: "Send turn" }));

    expect(props.onSubmitTurn).toHaveBeenCalledWith(
      "Draft Croatia counter-pressure offer",
    );

    await user.click(screen.getByRole("button", { name: "Apply create scarf bundle" }));
    expect(props.onApplyInventoryAction).toHaveBeenCalledWith("create-scarf-bundle");

    await user.click(screen.getByRole("button", { name: "Enrich Home shirt" }));
    expect(props.onRunAiEnrichment).toHaveBeenCalledWith("enrich-home-shirt");

    await user.click(
      screen.getByRole("button", { name: "Apply 68-minute urgency banner" }),
    );
    expect(props.onApplyEventSuggestion).toHaveBeenCalledWith("eng-cro-live-window");

    await user.click(screen.getByRole("checkbox", { name: "Approve Rivalry receipts" }));
    expect(props.onApprovalChange).toHaveBeenCalledWith("rivalry-receipts", true);

    await user.click(screen.getByRole("button", { name: "Publish 1 approved moment" }));
    expect(props.onPublishApprovals).toHaveBeenCalledWith(["late-scarf-lift"]);
  });

  it("expands technical proof only when requested", async () => {
    const user = userEvent.setup();
    renderWorkspace();

    await user.click(screen.getByText("Technical proof"));

    const proof = screen.getByTestId("merchant-ai-technical-proof");
    expect(within(proof).getByText("stdio")).toBeVisible();
    expect(within(proof).getByText("initialize -> initialized")).toBeVisible();
    expect(within(proof).getByText("thread-streamed")).toBeVisible();
  });

  it("does not show empty approval panels before a merchant turn returns drafts", () => {
    renderWorkspace({
      eventSuggestions: [],
      fanMomentApprovals: [],
    });

    expect(
      screen.queryByRole("heading", { name: "Live England v Croatia" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Approve fan moments")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Publish 0 approved moments" }),
    ).not.toBeInTheDocument();
  });
});
