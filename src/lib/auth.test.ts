import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  hashPassword,
  safeCompare,
  verifyPassword,
} from "./auth";

describe("auth helpers", () => {
  it("hashes passwords without storing plaintext and verifies them", () => {
    const passwordHash = hashPassword("matchday-demo");

    expect(passwordHash).not.toBe("matchday-demo");
    expect(passwordHash).toContain(":");
    expect(verifyPassword("matchday-demo", passwordHash)).toBe(true);
    expect(verifyPassword("wrong-password", passwordHash)).toBe(false);
  });

  it("creates opaque session tokens", () => {
    const firstToken = createSessionToken();
    const secondToken = createSessionToken();

    expect(firstToken).toHaveLength(64);
    expect(secondToken).toHaveLength(64);
    expect(firstToken).not.toBe(secondToken);
  });

  it("compares strings safely without throwing on different lengths", () => {
    expect(safeCompare("same", "same")).toBe(true);
    expect(safeCompare("same", "different")).toBe(false);
  });
});
