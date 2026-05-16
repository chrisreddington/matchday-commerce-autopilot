import { describe, expect, it } from "vitest";
import { migrateDatabase, openDatabase } from "./db";
import {
  authenticateStoredUser,
  changeStoredUserPassword,
  createFanUser,
  ensureDemoMerchandiser,
  findUserByEmail,
  findUserById,
  getFanPreferences,
  setFanPreferences,
  updateStoredUserProfile,
} from "./users";

describe("user and fan preference store", () => {
  it("creates fan users by default and stores profile preferences", async () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const user = await createFanUser(db, {
      name: "Fan One",
      email: "fan@example.com",
      password: "matchday-demo",
    });

    expect(user.role).toBe("fan");
    expect(user.passwordHash).not.toBe("matchday-demo");
    expect(findUserByEmail(db, "FAN@example.com")).toMatchObject({
      email: "fan@example.com",
      role: "fan",
    });

    setFanPreferences(db, user.id, {
      favoriteTeamCode: "ENG",
      followedMatchIds: ["23", "24"],
    });

    expect(getFanPreferences(db, user.id)).toEqual({
      favoriteTeamCode: "ENG",
      followedMatchIds: ["23", "24"],
    });
  });

  it("authenticates stored users with hashed passwords", async () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    await createFanUser(db, {
      name: "Fan Two",
      email: "fan-two@example.com",
      password: "matchday-demo",
    });

    await expect(
      authenticateStoredUser(db, "FAN-TWO@example.com", "matchday-demo"),
    ).resolves.toMatchObject({
      email: "fan-two@example.com",
      role: "fan",
    });
    await expect(
      authenticateStoredUser(db, "fan-two@example.com", "wrong-password"),
    ).resolves.toBeNull();
  });

  it("updates profile details and changes passwords without exposing plaintext", async () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const user = await createFanUser(db, {
      name: "Fan Three",
      email: "fan-three@example.com",
      password: "matchday-demo",
    });

    updateStoredUserProfile(db, user.id, { name: "Chris Supporter" });
    const updatedUser = findUserById(db, user.id);

    expect(updatedUser).toMatchObject({
      id: user.id,
      name: "Chris Supporter",
    });
    expect(
      await changeStoredUserPassword(db, user.id, {
        currentPassword: "wrong-password",
        newPassword: "new-matchday-password",
      }),
    ).toBe(false);
    expect(
      await changeStoredUserPassword(db, user.id, {
        currentPassword: "matchday-demo",
        newPassword: "new-matchday-password",
      }),
    ).toBe(true);
    await expect(
      authenticateStoredUser(db, "fan-three@example.com", "matchday-demo"),
    ).resolves.toBeNull();
    await expect(
      authenticateStoredUser(db, "fan-three@example.com", "new-matchday-password"),
    ).resolves.toMatchObject({
      name: "Chris Supporter",
    });
    expect(findUserById(db, user.id)?.passwordHash).not.toBe("new-matchday-password");
  });

  it("bootstraps a local demo merchandiser without public role signup", async () => {
    const db = openDatabase(":memory:");
    migrateDatabase(db);

    const user = await ensureDemoMerchandiser(db);
    const secondCall = await ensureDemoMerchandiser(db);

    expect(user).toMatchObject({
      email: "marta@example.com",
      role: "merchandiser",
      tenantId: "england-retail",
    });
    expect(secondCall.id).toBe(user.id);
    await expect(
      authenticateStoredUser(db, "marta@example.com", "matchday-demo"),
    ).resolves.toMatchObject({
      role: "merchandiser",
      tenantId: "england-retail",
    });
  });
});
