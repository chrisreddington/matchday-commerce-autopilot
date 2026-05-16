import { describe, expect, it } from "vitest";

import { loadLiveMatchPackage } from "./loader";

describe("live match loader", () => {
  it("returns null for uncovered matches", async () => {
    await expect(loadLiveMatchPackage("400021510")).resolves.toBeNull();
  });
});
