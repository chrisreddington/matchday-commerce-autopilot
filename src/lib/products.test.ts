import { describe, expect, it } from "vitest";
import {
  getDefaultProduct,
  getProductById,
  isKnownProductId,
  listProducts,
  poundsToMinor,
} from "./products";

describe("product catalog", () => {
  it("lists stable demo products with minor-unit prices", () => {
    const products = listProducts();

    expect(products.length).toBeGreaterThanOrEqual(3);
    expect(products[0]).toMatchObject({
      currency: "GBP",
      id: expect.any(String),
      imageAlt: expect.any(String),
      imageSrc: expect.any(String),
      name: expect.any(String),
      priceMinor: expect.any(Number),
    });
    expect(products.every((product) => Number.isInteger(product.priceMinor))).toBe(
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

  it("converts pounds to integer minor units", () => {
    expect(poundsToMinor(75)).toBe(7500);
    expect(poundsToMinor(9.99)).toBe(999);
  });
});
