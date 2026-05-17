import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MatchdayDashboard from "./matchday-dashboard";

const merchandiser = {
  id: "marta",
  name: "Marta",
  email: "marta@example.com",
  role: "merchandiser",
  tenantId: "england-retail",
  tenantName: "England Retail",
} as const;

const viewer = {
  id: "oliver",
  name: "Oliver",
  email: "oliver@example.com",
  role: "viewer",
  tenantId: "england-retail",
  tenantName: "England Retail",
} as const;

const campaign = {
  id: "campaign-1",
  name: "England opener",
  match: "England v Croatia",
  featuredProduct: "Home shirt",
  discountPercent: 20,
  minimumBasketValueMinor: 7500,
  currency: "GBP",
  requiredResult: "win",
  finalWhistleAt: "2026-06-17T21:50",
  tenantId: "england-retail",
  createdByUserId: "marta",
  status: "draft",
  createdAt: "2026-05-16T10:00:00.000Z",
} as const;

const tenantProduct = {
  id: "tenant-opener-tote",
  name: "England opener tote",
  category: "accessory",
  priceMinor: 2900,
  currency: "GBP",
  imageSrc: "/globe.svg",
  imageAlt: "Red tote for England supporters",
  teamCode: "ENG",
  collection: "Matchday Carry",
  story: "A persisted merchant product.",
  accentColor: "#C8102E",
  imageKind: "cap",
  tenantId: "england-retail",
  createdByUserId: "marta",
  createdAt: "2026-05-16T10:00:00.000Z",
  updatedAt: "2026-05-16T10:00:00.000Z",
} as const;

describe("MatchdayDashboard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows Auth.js admin guidance when signed out", async () => {
    render(<MatchdayDashboard />);

    expect(await screen.findByText("Admin access required")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.getByRole("link", { name: "Create fan account" })).toHaveAttribute(
      "href",
      "/register",
    );
    expect(screen.queryByRole("link", { name: "View storefront" })).not.toBeInTheDocument();
  });

  it("renders signed-in admin state from the initial session", async () => {
    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [] }} />,
    );

    expect(await screen.findByText("Campaign builder")).toBeInTheDocument();
    expect(screen.queryByText("Matchday Commerce Admin")).not.toBeInTheDocument();
    expect(screen.queryByText("Auth.js")).not.toBeInTheDocument();
    expect(screen.queryByText("SQLite campaigns")).not.toBeInTheDocument();
    expect(screen.queryByText("Local fixture data")).not.toBeInTheDocument();
    expect(screen.queryByText("Signed in")).not.toBeInTheDocument();
    expect(screen.queryByText("Marta · England Retail")).not.toBeInTheDocument();
    expect(screen.queryByText("Access")).not.toBeInTheDocument();
    expect(screen.queryByText("Can create")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "View storefront" })).not.toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Campaigns" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByText("Promotion simulator")).not.toBeInTheDocument();
    expect(screen.queryByText("Matchday Studio")).not.toBeInTheDocument();
    expect(screen.getByText("Saved campaigns")).toBeInTheDocument();
  });

  it("breaks the admin control room into focused subtabs", async () => {
    const user = userEvent.setup();

    render(
      <MatchdayDashboard
        initialSession={{ user: merchandiser, campaigns: [campaign] }}
      />,
    );

    await user.click(screen.getByRole("tab", { name: "Matchday Preview" }));
    expect(screen.getByText("Promotion simulator")).toBeInTheDocument();
    expect(
      screen.getByText("Storefront preview: England v Croatia"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Campaign builder")).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Studio" }));
    expect(
      screen.getByText(/England Retail: England v Croatia plan/i),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Powered by Codex/i).length).toBeGreaterThan(0);

    expect(
      screen.queryByRole("tab", { name: "Demo Proof" }),
    ).not.toBeInTheDocument();
  });

  it("lets merchandisers create a tenant-scoped campaign targeted to a real team and match", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (url === "/api/campaigns" && method === "POST") {
        return responseJson({ campaigns: [campaign] });
      }

      throw new Error(`Unexpected request: ${method} ${url}`);
    });

    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [] }} />,
    );

    await user.clear(screen.getByLabelText("Campaign name"));
    await user.type(screen.getByLabelText("Campaign name"), "England opener");
    await user.selectOptions(screen.getByLabelText("Target team"), "ENG");
    await user.selectOptions(screen.getByLabelText("Target match"), "400021507");
    await user.selectOptions(screen.getByLabelText("Featured product"), "Home shirt");
    await user.clear(screen.getByLabelText("Final whistle time"));
    await user.type(screen.getByLabelText("Final whistle time"), "2026-06-17T21:50");
    await user.click(screen.getByRole("button", { name: "Save campaign to storefront rules" }));

    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
      featuredProduct: "Home shirt",
      minimumBasketValueMinor: 7500,
      finalWhistleAt: "2026-06-17T21:50",
      targetTeamCode: "ENG",
      targetMatchId: "400021507",
    });
    expect(screen.getAllByText("England opener")).toHaveLength(1);
    await user.click(screen.getByRole("tab", { name: "Matchday Preview" }));
    expect(
      screen.getByText("Storefront preview: England v Croatia"),
    ).toBeInTheDocument();
    expect(screen.getByText("Eligible for 20% off Home shirt.")).toBeInTheDocument();
  });

  it("links covered selected campaign fixtures to admin live intelligence", async () => {
    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [] }} />,
    );

    expect(
      await screen.findByRole("link", {
        name: "Open England v Croatia live intelligence",
      }),
    ).toHaveAttribute("href", "/admin/live/400021507");
  });

  it("loads and updates an existing campaign instead of duplicating it", async () => {
    const user = userEvent.setup();
    const updatedCampaign = {
      ...campaign,
      discountPercent: 15,
      featuredProduct: "Matchday scarf",
      name: "Updated scarf push",
    };
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        const method = init?.method ?? "GET";

        if (url === "/api/campaigns" && method === "PUT") {
          return responseJson({ campaigns: [updatedCampaign] });
        }

        throw new Error(`Unexpected request: ${method} ${url}`);
      });

    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [campaign] }} />,
    );

    await user.click(screen.getByRole("button", { name: "Edit campaign" }));
    expect(screen.getByText("Editing England opener")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Campaign name"));
    await user.type(screen.getByLabelText("Campaign name"), "Updated scarf push");
    await user.selectOptions(screen.getByLabelText("Featured product"), "Matchday scarf");
    await user.clear(screen.getByLabelText("Discount %"));
    await user.type(screen.getByLabelText("Discount %"), "15");
    await user.click(screen.getByRole("button", { name: "Update storefront rule" }));

    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
      id: campaign.id,
      discountPercent: 15,
      featuredProduct: "Matchday scarf",
      name: "Updated scarf push",
    });
    expect(fetchMock.mock.calls[0][1]?.method).toBe("PUT");
    expect(await screen.findByText("Campaign updated.")).toBeInTheDocument();
    expect(screen.getByText("Updated scarf push")).toBeInTheDocument();
    expect(screen.queryByText("England opener · Home shirt")).not.toBeInTheDocument();
  });

  it("renders existing campaigns without fixture target fields", async () => {
    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [campaign] }} />,
    );

    expect(await screen.findAllByText("England opener")).toHaveLength(1);
    await userEvent.click(screen.getByRole("tab", { name: "Matchday Preview" }));
    expect(screen.getByText("Storefront preview: England v Croatia")).toBeInTheDocument();
  });

  it("shows a polished inline error when campaign creation fails", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      responseJson({ message: "Forbidden" }, false),
    );

    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [] }} />,
    );

    await user.click(await screen.findByRole("button", { name: "Save campaign to storefront rules" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Forbidden");
  });

  it("keeps viewers in read-only mode", async () => {
    render(
      <MatchdayDashboard initialSession={{ user: viewer, campaigns: [] }} />,
    );

    expect(await screen.findByText("Campaign builder")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Save campaign to storefront rules" }),
    ).not.toBeInTheDocument();
  });

  it("runs Matchday Studio, applies a campaign suggestion, and publishes multiple insights", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        const method = init?.method ?? "GET";

        if (url === "/api/codex/studio/run" && method === "POST") {
          return responseJson({
            result: {
              campaignSuggestion: {
                discountPercent: 18,
                featuredProduct: "Home shirt",
                finalWhistleAt: "2026-06-17T21:50",
                match: "England v Croatia",
                minimumBasketValueMinor: 8200,
                name: "England-Croatia pulse boost",
                requiredResult: "win",
                targetMatchId: "400021507",
                targetTeamCode: "ENG",
              },
              events: [
                { label: "Codex transport initialized.", tone: "active" },
                { label: "Merchant drafts prepared for approval.", tone: "success" },
              ],
              insights: [
                {
                  body: "England-Croatia brings opening-match tension.",
                  category: "rivalry",
                  citations: ["Merchant-approved Codex research"],
                  summary: "Rivalry-led storefront copy.",
                  targetMatchId: "400021507",
                  targetTeamCode: "ENG",
                  title: "Rivalry receipts",
                },
                {
                  body: "Fans want useful matchday essentials after final whistle.",
                  category: "fan-pulse",
                  citations: ["Local fixture data"],
                  summary: "Fan pulse storefront copy.",
                  targetMatchId: "400021507",
                  targetTeamCode: "ENG",
                  title: "Fan pulse",
                },
              ],
              proof: {
                artifactSource: "codex-json",
                contextSummary:
                  "Mode rivalry · England v Croatia · Home shirt · £82.00 basket",
                protocolSteps: [
                  "initialize",
                  "initialized",
                  "thread/start",
                  "turn/start",
                ],
                responseExcerpt: "Codex suggested a rivalry-led offer.",
                threadId: "thread-streamed",
                transport: "stdio",
              },
              source: "app-server",
              threadId: "thread-streamed",
            },
          });
        }

        if (url === "/api/codex/insights" && method === "POST") {
          return responseJson({
            insights: [
              {
                id: "insight-1",
                status: "published",
                title: "Rivalry receipts",
              },
              { id: "insight-2", status: "published", title: "Fan pulse" },
            ],
          });
        }

        throw new Error(`Unexpected request: ${method} ${url}`);
      });

    render(
      <MatchdayDashboard initialSession={{ user: merchandiser, campaigns: [] }} />,
    );

    await user.click(screen.getByRole("tab", { name: "Studio" }));
    await user.click(screen.getByRole("button", { name: "Select Rivalry Receipts" }));
    await user.clear(screen.getByLabelText("What should Codex pressure-test?"));
    await user.type(
      screen.getByLabelText("What should Codex pressure-test?"),
      "Challenge the rivalry angle and give me cards I can approve.",
    );
    await user.click(
      await screen.findByRole("button", { name: "Ask Codex for a merchant plan" }),
    );
    expect((await screen.findAllByText("Rivalry receipts")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Powered by Codex").length).toBeGreaterThan(0);
    expect(screen.getByText("0/2 approved")).toBeInTheDocument();
    expect(screen.getByText("Ready for merchant action")).toBeInTheDocument();
    expect(screen.getByText("Campaign draft")).toBeInTheDocument();
    expect(screen.getByText("Publish approved cards")).toBeInTheDocument();
    expect(screen.getByText(/ENG · England v Croatia/i)).toBeInTheDocument();
    expect(screen.getByText("Technical proof")).toBeInTheDocument();
    expect(screen.getByText("stdio")).not.toBeVisible();
    expect(screen.getByText("thread-streamed")).not.toBeVisible();
    expect(screen.getByText(/initialize -> initialized/i)).not.toBeVisible();
    expect(screen.queryByText("Response excerpt")).not.toBeInTheDocument();
    expect(
      screen.getAllByText("Storefront Matchday Intel"),
    ).toHaveLength(2);
    expect(screen.getByText("England-Croatia brings opening-match tension.")).toBeInTheDocument();
    expect(screen.getAllByText("Storefront preview")).toHaveLength(2);
    expect(screen.getAllByText("Why Codex recommends it")).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Approve this card" })).toHaveLength(2);
    expect(screen.queryByText(/home win/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/fallback/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Approve a card to publish" }),
    ).toBeDisabled();
    await user.click(screen.getAllByRole("button", { name: "Approve this card" })[0]);
    expect(screen.getByText("1/2 approved")).toBeInTheDocument();
    await user.click(screen.getByText("Technical proof"));
    expect(screen.getByText("thread-streamed")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit this campaign in Campaigns" }));

    await user.click(screen.getByRole("tab", { name: "Campaigns" }));
    expect(screen.getByLabelText("Campaign name")).toHaveValue(
      "England-Croatia pulse boost",
    );

    await user.click(screen.getByRole("tab", { name: "Studio" }));
    await user.click(screen.getByRole("button", { name: "Publish 1 approved card to storefront" }));

    expect(
      await screen.findByText("Published 1 storefront card for England v Croatia."),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Published 1 storefront card to Matchday Intel."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Published to storefront" }),
    ).toBeDisabled();
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
      merchantBrief: "Challenge the rivalry angle and give me cards I can approve.",
      mode: "rivalry",
      targetMatchId: "400021507",
      targetTeamCode: "ENG",
    });
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toMatchObject({
      insights: [
        {
          targetMatchId: "400021507",
          targetTeamCode: "ENG",
          title: "Rivalry receipts",
        },
      ],
    });
  });

  it("lets merchants manage shop items and delegate product/fan/live work to AI", async () => {
    const user = userEvent.setup();
    const updatedProducts = [
      tenantProduct,
      {
        ...tenantProduct,
        id: "tenant-scarf-bundle",
        name: "England scarf bundle",
        story: "AI-positioned scarf bundle for the opener.",
      },
    ];
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input, init) => {
        const url = String(input);
        const method = init?.method ?? "GET";

        if (url === "/api/products" && method === "POST") {
          return responseJson({ products: updatedProducts });
        }

        if (url === "/api/products" && method === "PUT") {
          return responseJson({
            products: [{ ...tenantProduct, story: "Updated by merchant." }],
          });
        }

        if (url === "/api/products" && method === "DELETE") {
          return responseJson({ products: [] });
        }

        if (url === "/api/codex/merchant/run" && method === "POST") {
          return responseJson({
            result: {
              events: [
                { label: "Codex opened product metadata turn.", tone: "active" },
                { label: "Codex returned merchant workflow drafts.", tone: "success" },
              ],
              fanMoments: [
                {
                  body: "England supporters need useful opener essentials.",
                  ctaLabel: "Shop opener picks",
                  merchantApproved: false,
                  mood: "anticipation",
                  targetMatchId: "400021507",
                  targetTeamCode: "ENG",
                  title: "Opener essentials",
                },
              ],
              matchEventSuggestions: [
                {
                  eventType: "late-push",
                  merchantApproved: false,
                  minute: 78,
                  rationale: "A late level score makes basket bundles useful.",
                  scoreSummary: "78' England 1-1 Croatia",
                  suggestedCampaign: {
                    discountPercent: 14,
                    featuredProduct: "England opener tote",
                    minimumBasketValueMinor: 7000,
                    requiredResult: "draw",
                  },
                  targetMatchId: "400021507",
                  targetTeamCode: "ENG",
                },
              ],
              productUpdates: [
                {
                  headline: "England opener tote",
                  imageAlt: "Red tote prepared for England v Croatia",
                  merchantApproved: false,
                  priceMinor: 2900,
                  productId: "tenant-opener-tote",
                  reason: "Better explains the product's matchday role.",
                  searchKeywords: ["England", "Croatia", "tote"],
                  shortDescription: "Packable opener tote for England supporters.",
                  sourceProductName: "England opener tote",
                  storefrontCopy:
                    "A practical carry piece for England v Croatia travel and fan zones.",
                },
              ],
              proof: {
                artifactSource: "codex-json",
                contextSummary: "Mode product-metadata · England v Croatia",
                merchantNote: "Codex drafted product and fan updates.",
                protocolSteps: ["initialize", "initialized", "thread/start", "turn/start"],
                responseExcerpt: "{}",
                threadId: "merchant-thread-1",
                transport: "stdio",
              },
              source: "app-server",
              threadId: "merchant-thread-1",
            },
          });
        }

        if (url === "/api/codex/insights" && method === "POST") {
          return responseJson({
            insights: [{ id: "fan-1", status: "published", title: "Opener essentials" }],
          });
        }

        throw new Error(`Unexpected request: ${method} ${url}`);
      });

    render(
      <MatchdayDashboard
        initialSession={{
          user: merchandiser,
          campaigns: [],
          products: [tenantProduct],
        }}
      />,
    );

    await user.click(screen.getByRole("tab", { name: "Products" }));
    expect(screen.getByText("Shop command centre")).toBeInTheDocument();
    expect(screen.getAllByText("England opener tote").length).toBeGreaterThan(0);

    await user.clear(screen.getByLabelText("Product name"));
    await user.type(screen.getByLabelText("Product name"), "England scarf bundle");
    await user.click(screen.getByRole("button", { name: "Create shop item" }));
    expect((await screen.findAllByText("England scarf bundle")).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Delegate metadata to Codex" }));
    expect(await screen.findByText("Opener essentials")).toBeInTheDocument();
    expect(screen.getByText("A practical carry piece for England v Croatia travel and fan zones.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Apply product copy to form" }));
    expect(screen.getByLabelText("Product story")).toHaveValue(
      "A practical carry piece for England v Croatia travel and fan zones.",
    );

    await user.click(screen.getByRole("checkbox", { name: "Approve Opener essentials" }));
    await user.click(screen.getByRole("button", { name: "Publish 1 approved moment" }));
    expect(await screen.findByText("Published 1 fan moment to Matchday Intel.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Apply 78' promotion draft" }));
    await user.click(screen.getByRole("tab", { name: "Campaigns" }));
    expect(screen.getByLabelText("Discount %")).toHaveValue(14);

    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
      name: "England scarf bundle",
      priceMinor: 2900,
    });
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toMatchObject({
      mode: "product-metadata",
      productId: "tenant-scarf-bundle",
    });
  });
});

function responseJson(body: unknown, ok = true) {
  return {
    ok,
    json: async () => body,
  } as Response;
}
