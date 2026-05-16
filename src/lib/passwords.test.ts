import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./passwords";

describe("password helpers", () => {
  it("stores a hash instead of plaintext and verifies the correct password", async () => {
    const hash = await hashPassword("matchday-demo");

    expect(hash).not.toBe("matchday-demo");
    expect(hash.length).toBeGreaterThan(20);
    await expect(verifyPassword("matchday-demo", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });
});
