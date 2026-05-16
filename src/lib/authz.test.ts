import { describe, expect, it } from "vitest";
import { canAccessAdmin, toPublicSessionUser } from "./authz";

describe("authz helpers", () => {
  it("allows merchandisers to access admin and denies fans", () => {
    expect(canAccessAdmin({ role: "merchandiser" })).toBe(true);
    expect(canAccessAdmin({ role: "viewer" })).toBe(false);
    expect(canAccessAdmin({ role: "fan" })).toBe(false);
    expect(canAccessAdmin(null)).toBe(false);
  });

  it("projects only safe public user fields", () => {
    expect(
      toPublicSessionUser({
        id: "user_1",
        name: "Fan",
        email: "fan@example.com",
        role: "fan",
        tenantId: null,
      }),
    ).toEqual({
      id: "user_1",
      name: "Fan",
      email: "fan@example.com",
      role: "fan",
      tenantId: null,
    });
  });
});
