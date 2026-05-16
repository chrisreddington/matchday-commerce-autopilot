import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { migrateDatabase } from "./db";
import {
  authenticateStoredUser,
  createFanUser,
  findUserByEmail,
  getFanPreferences,
  setFanPreferences,
} from "./users";

describe("user and fan preference store", () => {
  it("creates fan users by default and stores profile preferences", async () => {
    const db = new DatabaseSync(":memory:");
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
    const db = new DatabaseSync(":memory:");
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
});
