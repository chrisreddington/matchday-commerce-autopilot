import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/lib/authz";
import { getLiveCoverageForMatch } from "@/lib/matchday-live/coverage";
import type { LiveMatchPackage } from "@/lib/matchday-live/schema";
import liveMatchPackageJson from "@/lib/match-events/400021507.json";
import type { TenantProduct } from "@/lib/products";
import { MatchdayLiveHud } from "./matchday-live-hud";
import { useReplayClock } from "./use-replay-clock";

vi.mock("./use-replay-clock", () => ({
  useReplayClock: vi.fn(),
}));

const mockedUseReplayClock = vi.mocked(useReplayClock);

describe("MatchdayLiveHud", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseReplayClock.mockReturnValue({ eventIndex: 11, matchSeconds: 139 });
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders one shared broadcast HUD for fans without merchant workflow panels", () => {
    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    expect(mockedUseReplayClock).toHaveBeenCalledWith({
      events: liveMatchPackage.events,
      kickoffAt: coverage.kickoffAt,
    });
    expect(screen.getByRole("banner", { name: /England v Croatia live score/i })).toHaveTextContent(
      "England",
    );
    expect(screen.getByRole("banner", { name: /England v Croatia live score/i })).toHaveTextContent(
      "Croatia",
    );
    expect(screen.getByRole("img", { name: /live pressure map/i })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: /Pressure map legend/i })).toHaveTextContent(
      /Current action/i,
    );
    expect(screen.getByRole("list", { name: /Pressure map legend/i })).toHaveTextContent(
      /Shots · last 10 min/i,
    );
    expect(screen.getByRole("list", { name: /Pressure map legend/i })).toHaveTextContent(
      /Heat · last 10 min/i,
    );
    expect(screen.getByRole("region", { name: /match timeline/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Fan prediction/i })).toBeInTheDocument();
    expect(screen.getByLabelText("Prediction rationale")).toHaveTextContent(
      /are shading|first clear opening/i,
    );
    expect(screen.getByText(/England xG/i)).toBeInTheDocument();

    expect(screen.queryByRole("region", { name: /Merchant proposal queue/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Transparency ticker/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Prepare draft/i })).not.toBeInTheDocument();
  });

  it("does not expose replay seeds or implementation fallback copy in user-facing HUD text", async () => {
    const fetchMock = vi.fn().mockResolvedValue(createFallbackAgentResponse());
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    expect(container).not.toHaveTextContent(
      /synthetic|demo context|fallback|deterministic|local model|replay seed|[a-f0-9]{32,}/i,
    );
  });

  it("renders the visible match clock from the replay tick rather than the latest event", () => {
    mockedUseReplayClock.mockReturnValue({ eventIndex: 0, matchSeconds: 23 });

    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    expect(screen.getByText(/0:23 · First Half/i)).toBeInTheDocument();
    expect(screen.getByText("0:23")).toHaveClass("matchday-live-clock");
  });

  it("requests a Codex fan turn for the fan route and streams it into the shared HUD", async () => {
    const fetchMock = vi.fn().mockResolvedValue(createFanAgentResponse());
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/matchday-live/400021507/agents/tick",
      expect.objectContaining({
        body: JSON.stringify({ eventIndex: 11, includeMerchant: false }),
        method: "POST",
      }),
    );
    await waitFor(() => {
      expect(screen.getByLabelText("Prediction rationale")).toHaveTextContent(
        /Codex spots England pressing/i,
      );
    });
    expect(screen.getByRole("status", { name: /Fan agent status/i })).toHaveTextContent(
      /Live commentary updated/i,
    );
  });

  it("keeps the latest fan prediction in the headline area and older samples in the log", async () => {
    mockedUseReplayClock.mockReturnValue({ eventIndex: 12, matchSeconds: 152 });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        createFanAgentResponse({
          eventIndex: 12,
          predictedScore: "England 1-0 Croatia",
          rationaleTokens: ["Codex", "sees", "early", "England", "pressure."],
          timestampLabel: "2:32",
        }),
      )
      .mockResolvedValueOnce(
        createFanAgentResponse({
          eventIndex: 24,
          predictedScore: "England 2-1 Croatia",
          rationaleTokens: ["Codex", "now", "expects", "a", "more", "open", "match."],
          timestampLabel: "5:04",
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    await screen.findByRole("region", { name: /Latest fan prediction/i });
    expect(screen.getByRole("log", { name: /Fan prediction log/i })).toBeEmptyDOMElement();

    mockedUseReplayClock.mockReturnValue({ eventIndex: 24, matchSeconds: 304 });
    rerender(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("region", { name: /Latest fan prediction/i })).toHaveTextContent(
        "Match outlook",
      );
    });
    const log = screen.getByRole("log", { name: /Fan prediction log/i });
    const entries = within(log).getAllByRole("article");

    expect(screen.getByRole("region", { name: /Latest fan prediction/i })).toHaveTextContent(
      "Projected score 2-1",
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]).toHaveTextContent("2:32");
    expect(entries[0]).toHaveTextContent("0-0");
    expect(entries[0]).not.toHaveTextContent("Score then");
    expect(entries[0]).not.toHaveTextContent("England 1-0 Croatia");
    expect(log).not.toHaveTextContent("England 2-1 Croatia");
  });

  it("renders projected score only in the current match outlook", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      createFanAgentResponse({
        predictedScore: "England 2-1 Croatia",
        rationaleTokens: ["Both", "teams", "are", "still", "settling."],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    expect(await screen.findByRole("region", { name: /Latest fan prediction/i })).toHaveTextContent(
      "Match outlook",
    );
    expect(screen.getByRole("region", { name: /Latest fan prediction/i })).not.toHaveTextContent(
      "Projected full time",
    );
    expect(screen.getByRole("region", { name: /Latest fan prediction/i })).toHaveTextContent(
      "Projected score 2-1",
    );
    expect(screen.getByRole("log", { name: /Fan prediction log/i })).not.toHaveTextContent("2-1");
  });

  it("requests a fresh agent tick on each one-minute replay heartbeat", async () => {
    mockedUseReplayClock.mockReturnValue({ eventIndex: 1, matchSeconds: 0 });
    const fetchMock = vi.fn().mockResolvedValue(createFanAgentResponse({ eventIndex: 1 }));
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    mockedUseReplayClock.mockReturnValue({ eventIndex: 1, matchSeconds: 59 });
    rerender(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);

    mockedUseReplayClock.mockReturnValue({ eventIndex: 1, matchSeconds: 60 });
    rerender(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
      eventIndex: 1,
      includeMerchant: false,
    });
  });

  it("requests a fresh agent tick when a notable timeline event lands inside the same heartbeat", async () => {
    mockedUseReplayClock.mockReturnValue({ eventIndex: 10, matchSeconds: 126 });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(createFanAgentResponse({ eventIndex: 10 }))
      .mockResolvedValueOnce(createFanAgentResponse({ eventIndex: 11 }));
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    mockedUseReplayClock.mockReturnValue({ eventIndex: 11, matchSeconds: 139 });
    rerender(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
      eventIndex: 11,
      includeMerchant: false,
    });
  });

  it("coalesces agent ticks that arrive while another agent request is in flight", async () => {
    mockedUseReplayClock.mockReturnValue({ eventIndex: 1, matchSeconds: 0 });
    const firstAgentResponse = createDeferred<Response>();
    const fetchMock = vi
      .fn()
      .mockReturnValueOnce(firstAgentResponse.promise)
      .mockResolvedValueOnce(createFanAgentResponse({ eventIndex: 11 }));
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);

    mockedUseReplayClock.mockReturnValue({ eventIndex: 11, matchSeconds: 139 });
    rerender(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      firstAgentResponse.resolve(createFanAgentResponse({ eventIndex: 1 }));
      await firstAgentResponse.promise;
    });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
      eventIndex: 11,
      includeMerchant: false,
    });
  });

  it("does not request agent output after full-time and renders the frozen full-time state", async () => {
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    mockedUseReplayClock.mockReturnValue({
      eventIndex: liveMatchPackage.events.length - 1,
      matchSeconds: 5_700,
    });

    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    await act(async () => {});

    expect(screen.getByRole("banner", { name: /England v Croatia live score/i })).toHaveTextContent(
      /Full time/i,
    );
    expect(screen.getByRole("region", { name: /Match timeline/i })).toHaveTextContent(
      /Full time/i,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("explains xG with a compact inline help affordance", () => {
    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        role="fan"
        user={fanUser}
      />,
    );

    expect(screen.getByLabelText("What is xG?")).toHaveAttribute(
      "title",
      "Expected goals - the model's estimate of how many goals each team's chances should have produced.",
    );
  });

  it("adds merchant proposals and transparency ticker to the same HUD", () => {
    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    const queue = screen.getByRole("region", { name: /Merchant proposal queue/i });
    expect(queue).toHaveTextContent("England live kit bundle");
    expect(queue).toHaveTextContent("Home shirt");
    expect(queue).toHaveTextContent("£75.00 basket");
    expect(queue).toHaveTextContent("Preview");
    expect(queue).toHaveTextContent(/England supporters/i);
    expect(queue).toHaveTextContent(/momentum|pressure|goal|shot/i);
    expect(
      within(queue).getByRole("button", { name: /Prepare draft for England live kit bundle/i }),
    ).toHaveAttribute("data-draft-endpoint", "/api/matchday-live/400021507/proposals/400021507-12-proposal-1/draft");
    expect(within(queue).getByRole("button", { name: /Dismiss England live kit bundle/i })).toBeEnabled();

    const ticker = screen.getByRole("status", { name: /Transparency ticker/i });
    expect(ticker).toHaveTextContent("Fan model refreshed");
    expect(ticker).toHaveTextContent("Merchant proposals refreshed");
    expect(ticker).toHaveTextContent("2:19");
  });

  it("requests fan and merchant Codex turns for the admin route", async () => {
    const fetchMock = vi.fn().mockResolvedValue(createMerchantAgentResponse());
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/matchday-live/400021507/agents/tick",
      expect.objectContaining({
        body: JSON.stringify({ eventIndex: 11, includeMerchant: true }),
        method: "POST",
      }),
    );
    expect(await screen.findByText("Codex pressure bundle")).toBeInTheDocument();
    expect(screen.getByText(/Codex sees England pressure building/i)).toBeInTheDocument();
    expect(screen.getByRole("status", { name: /Fan agent status/i })).toHaveTextContent(
      /Live commentary updated/i,
    );
    expect(screen.getByRole("status", { name: /Merchant agent status/i })).toHaveTextContent(
      /Promo ideas updated/i,
    );
    expect(screen.getByRole("status", { name: /Transparency ticker/i })).toHaveTextContent(
      /Merchant proposals refreshed/i,
    );
  });

  it("retries the current live agent sample once when the first response falls back", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(createFallbackAgentResponse())
      .mockResolvedValueOnce(createMerchantAgentResponse());
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText("Codex pressure bundle")).toBeInTheDocument();
    expect(screen.getByRole("status", { name: /Merchant agent status/i })).toHaveTextContent(
      /Promo ideas updated/i,
    );
  });

  it("keeps an in-flight agent request stable as replay events advance inside one sample", () => {
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    mockedUseReplayClock.mockReturnValue({ eventIndex: 12, matchSeconds: 152 });

    const { rerender } = render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    mockedUseReplayClock.mockReturnValue({ eventIndex: 13, matchSeconds: 164 });
    rerender(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("lets merchants prepare a draft through the proposal draft endpoint", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((url: string | URL | Request) =>
      isAgentTickRequest(url)
        ? new Promise<Response>(() => {})
        : Promise.resolve(createDraftResponse("campaign-1")),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: /Prepare draft for England live kit bundle/i }),
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/matchday-live/400021507/proposals/400021507-12-proposal-1/draft",
      { method: "POST" },
    );
    expect(await screen.findByRole("status", { name: /Proposal status/i })).toHaveTextContent(
      "Draft campaign campaign-1 is ready for review.",
    );

  });

  it("disables a proposal prepare action while its draft request is pending", async () => {
    const user = userEvent.setup();
    const pendingDraft = createDeferred<Response>();
    const fetchMock = vi.fn((url: string | URL | Request) =>
      isAgentTickRequest(url)
        ? new Promise<Response>(() => {})
        : pendingDraft.promise,
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    const prepareButton = screen.getByRole("button", {
      name: /Prepare draft for England live kit bundle/i,
    });

    await user.click(prepareButton);

    expect(prepareButton).toBeDisabled();

    await user.click(prepareButton);

    expect(fetchMock.mock.calls.filter(([url]) => !isAgentTickRequest(url)).length).toBe(1);

    await act(async () => {
      pendingDraft.resolve(createDraftResponse("campaign-1"));
      await pendingDraft.promise;
    });
  });

  it("ignores stale draft responses after a newer request starts", async () => {
    const user = userEvent.setup();
    const firstDraft = createDeferred<Response>();
    const secondDraft = createDeferred<Response>();
    const fetchMock = vi
      .fn((url: string | URL | Request) => {
        if (isAgentTickRequest(url)) {
          return new Promise<Response>(() => {});
        }

        return fetchMock.mock.calls.filter(([calledUrl]) => !isAgentTickRequest(calledUrl))
          .length === 1
          ? firstDraft.promise
          : secondDraft.promise;
      });
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: /Prepare draft for England live kit bundle/i }),
    );

    mockedUseReplayClock.mockReturnValue({ eventIndex: 12, matchSeconds: 152 });
    rerender(
      <MatchdayLiveHud
        coverage={coverage}
        liveMatch={liveMatchPackage}
        products={products}
        role="merchant"
        user={merchantUser}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: /Prepare draft for England live kit bundle/i }),
    );
    secondDraft.resolve(createDraftResponse("campaign-latest"));

    expect(await screen.findByRole("status", { name: /Proposal status/i })).toHaveTextContent(
      "Draft campaign campaign-latest is ready for review.",
    );

    await act(async () => {
      firstDraft.resolve({
        json: async () => ({ message: "Older draft failed." }),
        ok: false,
        status: 500,
      } as Response);
      await firstDraft.promise;
    });

    await waitFor(() => {
      expect(screen.getByRole("status", { name: /Proposal status/i })).toHaveTextContent(
        "Draft campaign campaign-latest is ready for review.",
      );
    });
  });
});

function createDeferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });

  return { promise, reject, resolve };
}

function createDraftResponse(campaignId: string) {
  return {
    json: async () => ({
      proposal: { campaignId, id: "400021507-12-proposal-1", status: "drafted" },
    }),
    ok: true,
    status: 201,
  } as Response;
}

function createFanAgentResponse({
  eventIndex = 11,
  predictedScore = "England 2-1 Croatia",
  rationaleTokens = ["Codex", "spots", "England", "pressing."],
  timestampLabel = "2:19",
}: {
  eventIndex?: number;
  predictedScore?: string;
  rationaleTokens?: string[];
  timestampLabel?: string;
} = {}) {
  return {
    json: async () => ({
      eventIndex,
      fan: {
        insight: {
          predictedScore,
          probabilities: { awayWin: 22, draw: 18, homeWin: 60 },
          rationaleTokens,
          tournamentImpact: ["Codex says England can control Group L."],
        },
        source: "codex",
      },
      transparency: [
        {
          eventIndex,
          id: `fan-agent-${eventIndex}`,
          message: "codex fan insight from England v Croatia",
          source: "fan-agent",
          status: "success",
          tick: eventIndex,
          timestampLabel,
        },
      ],
    }),
    ok: true,
    status: 200,
  } as Response;
}

function createMerchantAgentResponse() {
  return {
    json: async () => ({
      eventIndex: 11,
      fan: {
        insight: {
          predictedScore: "England 2-1 Croatia",
          probabilities: { awayWin: 22, draw: 18, homeWin: 60 },
          rationaleTokens: ["Codex", "spots", "England", "pressing."],
          tournamentImpact: ["Codex says England can control Group L."],
        },
        source: "codex",
      },
      merchant: {
        proposals: [
          {
            audienceSegment: "England favourite-team segment",
            autoPublish: false,
            discountPercent: 12,
            durationMinutes: 10,
            featuredProduct: "Home shirt",
            id: "400021507-12-codex-proposal-1",
            minimumBasketValueMinor: 7500,
            previewText: "England supporters get 12% off Home shirt after the pressure spike.",
            rationale: "Codex sees England pressure building.",
            status: "proposed",
            targetMatchId: "400021507",
            targetTeamCode: "ENG",
            title: "Codex pressure bundle",
            trigger: "Codex turn",
          },
        ],
        source: "codex",
      },
      transparency: [
        {
          eventIndex: 11,
          id: "fan-agent-11",
          message: "codex fan insight from England v Croatia",
          source: "fan-agent",
          status: "success",
          tick: 11,
          timestampLabel: "2:19",
        },
        {
          eventIndex: 11,
          id: "merchant-agent-11",
          message: "codex merchant proposals from England v Croatia",
          source: "merchant-agent",
          status: "success",
          tick: 11,
          timestampLabel: "2:19",
        },
      ],
    }),
    ok: true,
    status: 200,
  } as Response;
}

function createFallbackAgentResponse() {
  return {
    json: async () => ({
      eventIndex: 11,
      fan: {
        insight: {
          predictedScore: "England 1-0 Croatia",
          probabilities: { awayWin: 33, draw: 27, homeWin: 40 },
          rationaleTokens: ["England", "are", "starting", "to", "tilt", "the", "territory."],
          tournamentImpact: ["Group L remains finely balanced at this stage."],
        },
        source: "fallback",
      },
      merchant: {
        proposals: [
          {
            audienceSegment: "England favourite-team segment",
            autoPublish: false,
            discountPercent: 10,
            durationMinutes: 10,
            featuredProduct: "Home shirt",
            id: "400021507-12-proposal-1",
            minimumBasketValueMinor: 7500,
            previewText: "Back England while momentum starts to tilt toward the shirt rail.",
            rationale: "Momentum is nudging toward England; prepare a short supporter offer.",
            status: "proposed",
            targetMatchId: "400021507",
            targetTeamCode: "ENG",
            title: "England live kit bundle",
            trigger: "Momentum swing",
          },
        ],
        source: "fallback",
      },
      transparency: [
        {
          eventIndex: 11,
          id: "fan-fallback-11",
          message: "fallback fan insight from England v Croatia",
          source: "fan-agent",
          status: "fallback",
          tick: 11,
          timestampLabel: "2:19",
        },
        {
          eventIndex: 11,
          id: "merchant-fallback-11",
          message: "fallback merchant proposals from England v Croatia",
          source: "merchant-agent",
          status: "fallback",
          tick: 11,
          timestampLabel: "2:19",
        },
      ],
    }),
    ok: true,
    status: 200,
  } as Response;
}

function isAgentTickRequest(url: string | URL | Request) {
  const value = typeof url === "string" ? url : url instanceof URL ? url.href : url.url;

  return value.includes("/agents/tick");
}

const coverage = getLiveCoverageForMatch("400021507")!;
const liveMatchPackage = liveMatchPackageJson as LiveMatchPackage;

const fanUser = {
  email: "fan@example.com",
  id: "fan-1",
  name: "Fan",
  role: "fan",
  tenantId: null,
} satisfies SessionUser;

const merchantUser = {
  email: "merchant@example.com",
  id: "merchant-1",
  name: "Merchant",
  role: "merchandiser",
  tenantId: "england-retail",
} satisfies SessionUser;

const products = [
  {
    accentColor: "#C8102E",
    category: "kit",
    collection: "Host City Layers",
    createdAt: null,
    createdByUserId: null,
    currency: "GBP",
    id: "home-shirt",
    imageAlt: "England home shirt",
    imageKind: "abstract-shirt",
    imageSrc: "/products/home-shirt.png",
    name: "Home shirt",
    priceMinor: 7500,
    story: "Matchday-ready home shirt.",
    teamCode: "ENG",
    tenantId: "england-retail",
    updatedAt: null,
  },
] satisfies TenantProduct[];
