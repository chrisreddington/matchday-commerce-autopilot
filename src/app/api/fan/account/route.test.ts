import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  changeStoredUserPassword: vi.fn(),
  findUserById: vi.fn(),
  getAppDatabase: vi.fn(),
  getFanPreferences: vi.fn(),
  setFanPreferences: vi.fn(),
  updateStoredUserProfile: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/lib/db", () => ({
  getAppDatabase: mocks.getAppDatabase,
}));

vi.mock("@/lib/users", () => ({
  changeStoredUserPassword: mocks.changeStoredUserPassword,
  findUserById: mocks.findUserById,
  getFanPreferences: mocks.getFanPreferences,
  setFanPreferences: mocks.setFanPreferences,
  updateStoredUserProfile: mocks.updateStoredUserProfile,
}));

describe("fan account API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mocks.getAppDatabase.mockReturnValue({ id: "db" });
    mocks.findUserById.mockReturnValue({
      email: "fan@example.com",
      id: "fan-1",
      name: "Chris Fan",
      role: "fan",
      tenantId: null,
    });
    mocks.getFanPreferences.mockReturnValue({
      favoriteTeamCode: "ENG",
      followedMatchIds: ["400021507"],
    });
    mocks.updateStoredUserProfile.mockReturnValue({
      email: "fan@example.com",
      id: "fan-1",
      name: "Chris Supporter",
      role: "fan",
      tenantId: null,
    });
    mocks.changeStoredUserPassword.mockResolvedValue(true);
  });

  it("rejects anonymous account reads", async () => {
    mocks.auth.mockResolvedValue(null);
    const { GET } = await import("./route");

    const response = await GET();

    expect(response.status).toBe(401);
  });

  it("returns the current account and fan preferences", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "fan-1", role: "fan", tenantId: null },
    });
    const { GET } = await import("./route");

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      preferences: {
        favoriteTeamCode: "ENG",
        followedMatchIds: ["400021507"],
      },
      user: {
        email: "fan@example.com",
        id: "fan-1",
        name: "Chris Fan",
        role: "fan",
        tenantId: null,
      },
    });
  });

  it("updates profile, password, and matchday preferences for signed-in users", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "fan-1", role: "fan", tenantId: null },
    });
    const { PATCH } = await import("./route");

    const response = await PATCH(
      jsonRequest("http://localhost/api/fan/account", {
        currentPassword: "matchday-demo",
        favoriteTeamCode: "MAR",
        followedMatchIds: ["400021507", "missing-match"],
        name: "Chris Supporter",
        newPassword: "new-matchday-password",
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.updateStoredUserProfile).toHaveBeenCalledWith(
      { id: "db" },
      "fan-1",
      { name: "Chris Supporter" },
    );
    expect(mocks.changeStoredUserPassword).toHaveBeenCalledWith(
      { id: "db" },
      "fan-1",
      {
        currentPassword: "matchday-demo",
        newPassword: "new-matchday-password",
      },
    );
    expect(mocks.setFanPreferences).toHaveBeenCalledWith(
      { id: "db" },
      "fan-1",
      {
        favoriteTeamCode: "MAR",
        followedMatchIds: ["400021507"],
      },
    );
  });

  it("rejects incorrect current passwords", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "fan-1", role: "fan", tenantId: null },
    });
    mocks.changeStoredUserPassword.mockResolvedValue(false);
    const { PATCH } = await import("./route");

    const response = await PATCH(
      jsonRequest("http://localhost/api/fan/account", {
        currentPassword: "wrong-password",
        newPassword: "new-matchday-password",
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      message: "Current password is incorrect.",
    });
  });
});

function jsonRequest(url: string, body: unknown) {
  return new NextRequest(url, {
    body: JSON.stringify(body),
    method: "PATCH",
  });
}
