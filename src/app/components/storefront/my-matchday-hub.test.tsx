import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MyMatchdayHub } from "./my-matchday-hub";
import { listTeams } from "@/lib/tournament";

const teams = listTeams();

const user = {
  email: "fan@example.com",
  id: "fan-1",
  name: "Chris Fan",
  role: "fan" as const,
  tenantId: null,
};

describe("MyMatchdayHub", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("lets a signed-in fan update profile and favorite team", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({
        preferences: { favoriteTeamCode: "MAR", followedMatchIds: [] },
        user: { ...user, name: "Chris Supporter" },
      }),
      ok: true,
    });
    vi.stubGlobal("fetch", fetchMock);
    const event = userEvent.setup();

    render(
      <MyMatchdayHub
        favoriteFixtures={[]}
        followedMatches={[]}
        insights={[]}
        preferences={{ favoriteTeamCode: "ENG", followedMatchIds: [] }}
        teams={teams}
        user={user}
      />,
    );

    await event.clear(screen.getByLabelText("Display name"));
    await event.type(screen.getByLabelText("Display name"), "Chris Supporter");
    await event.selectOptions(screen.getByLabelText("Favorite team"), "MAR");
    await event.click(screen.getByRole("button", { name: "Save matchday profile" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/fan/account",
      expect.objectContaining({
        body: JSON.stringify({
          favoriteTeamCode: "MAR",
          followedMatchIds: [],
          name: "Chris Supporter",
        }),
        method: "PATCH",
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Matchday profile saved.",
    );
  });

  it("submits password changes separately from profile fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ message: "Password updated." }),
      ok: true,
    });
    vi.stubGlobal("fetch", fetchMock);
    const event = userEvent.setup();

    render(
      <MyMatchdayHub
        favoriteFixtures={[]}
        followedMatches={[]}
        insights={[]}
        preferences={{ favoriteTeamCode: null, followedMatchIds: [] }}
        teams={teams}
        user={user}
      />,
    );

    await event.type(screen.getByLabelText("Current password"), "matchday-demo");
    await event.type(screen.getByLabelText("New password"), "new-matchday-password");
    await event.click(screen.getByRole("button", { name: "Update password" }));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/fan/account",
      expect.objectContaining({
        body: JSON.stringify({
          currentPassword: "matchday-demo",
          newPassword: "new-matchday-password",
        }),
        method: "PATCH",
      }),
    );
  });

  it("surfaces followed matches and merchant fan updates", () => {
    render(
      <MyMatchdayHub
        favoriteFixtures={[
          {
            id: "400021507",
            kickoffUtc: "2026-06-17T20:00:00.000Z",
            matchNumber: 22,
            stage: "Group stage",
            title: "England v Croatia",
            venueLabel: "Dallas Stadium · Dallas",
          },
        ]}
        followedMatches={[
          {
            id: "400021507",
            kickoffUtc: "2026-06-17T20:00:00.000Z",
            matchNumber: 22,
            stage: "Group stage",
            title: "England v Croatia",
            venueLabel: "Dallas Stadium · Dallas",
          },
        ]}
        insights={[
          {
            id: "insight-1",
            summary: "Layer up early for a late kickoff.",
            title: "Merchant matchday update",
          },
        ]}
        preferences={{ favoriteTeamCode: "ENG", followedMatchIds: ["400021507"] }}
        teams={teams}
        user={user}
      />,
    );

    expect(screen.getByText("England v Croatia")).toBeInTheDocument();
    expect(screen.getByText("Merchant matchday update")).toBeInTheDocument();
    expect(screen.getByText("Layer up early for a late kickoff.")).toBeInTheDocument();
  });
});
