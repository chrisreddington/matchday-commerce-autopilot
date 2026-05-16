import { describe, expect, it } from "vitest";
import {
  getDefaultProduct,
  getProductById,
  listProductsForTeam,
  listProductsForTeams,
  isKnownProductId,
  listProducts,
  listProductsByFanPriority,
  poundsToMinor,
} from "./products";
import { getTeamByCode } from "./tournament";

describe("product catalog", () => {
  it("lists an expanded demo catalog with storefront metadata", () => {
    const products = listProducts();

    expect(products.length).toBeGreaterThanOrEqual(12);
    expect(products.length).toBeLessThanOrEqual(18);
    expect(products[0]).toMatchObject({
      accentColor: expect.stringMatching(/^#[0-9A-F]{6}$/i),
      collection: expect.any(String),
      currency: "GBP",
      id: expect.any(String),
      imageKind: expect.any(String),
      imageAlt: expect.any(String),
      imageSrc: expect.any(String),
      name: expect.any(String),
      priceMinor: expect.any(Number),
      story: expect.any(String),
      teamCode: expect.any(String),
    });
    expect(products.every((product) => Number.isInteger(product.priceMinor))).toBe(true);
    expect(products.every((product) => product.currency === "GBP")).toBe(true);
  });

  it("maps every product to a real local tournament team code", () => {
    const teamCodes = listProducts().map((product) => product.teamCode);

    expect(teamCodes).toEqual(expect.arrayContaining(["ENG", "USA", "JPN"]));
    expect(teamCodes.every((teamCode) => getTeamByCode(teamCode) !== null)).toBe(
      true,
    );
  });

  it("finds products by id and rejects unknown ids", () => {
    expect(getProductById("home-shirt")).toMatchObject({
      id: "home-shirt",
      name: "Home shirt",
    });
    expect(getProductById("unknown")).toBeNull();
    expect(isKnownProductId("home-shirt")).toBe(true);
    expect(isKnownProductId("unknown")).toBe(false);
  });

  it("returns a default product from the catalog", () => {
    const defaultProduct = getDefaultProduct();

    expect(listProducts()).toContain(defaultProduct);
  });

  it("filters products by one or more teams", () => {
    expect(listProductsForTeam("ENG").map((product) => product.id)).toEqual([
      "home-shirt",
      "england-travel-scarf",
    ]);
    expect(listProductsForTeam("XXX")).toEqual([]);
    expect(
      listProductsForTeams(["USA", "JPN"]).map((product) => product.teamCode),
    ).toEqual(["USA", "USA", "JPN", "JPN"]);
  });

  it("converts pounds to integer minor units", () => {
    expect(poundsToMinor(75)).toBe(7500);
    expect(poundsToMinor(9.99)).toBe(999);
  });

  it("prioritizes favorite team, selected opponent, followed teams, then general products", () => {
    const prioritizedProducts = listProductsByFanPriority({
      favoriteTeamCode: "USA",
      selectedOpponentTeamCode: "ENG",
      followedTeamCodes: ["BRA", "FRA"],
    });

    expect(
      prioritizedProducts.slice(0, 6).map((product) => product.teamCode),
    ).toEqual(["USA", "USA", "ENG", "ENG", "BRA", "FRA"]);
    expect(prioritizedProducts.at(-1)?.teamCode).not.toBe("USA");
  });
});
