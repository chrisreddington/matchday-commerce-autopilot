export type Currency = "GBP";

export type ProductCategory = "kit" | "training" | "accessory";

export type Product = {
  id: string;
  name: string;
  category: ProductCategory;
  priceMinor: number;
  currency: Currency;
  imageSrc: string;
  imageAlt: string;
};

export const productCatalog = [
  {
    id: "home-shirt",
    name: "Home shirt",
    category: "kit",
    priceMinor: 8500,
    currency: "GBP",
    imageSrc: "/next.svg",
    imageAlt: "England home shirt",
  },
  {
    id: "training-top",
    name: "Training top",
    category: "training",
    priceMinor: 5200,
    currency: "GBP",
    imageSrc: "/window.svg",
    imageAlt: "World Cup training top",
  },
  {
    id: "matchday-scarf",
    name: "Matchday scarf",
    category: "accessory",
    priceMinor: 2400,
    currency: "GBP",
    imageSrc: "/globe.svg",
    imageAlt: "Matchday supporter scarf",
  },
] as const satisfies readonly Product[];

export function listProducts(): readonly Product[] {
  return productCatalog;
}

export function getProductById(productId: string) {
  return productCatalog.find((product) => product.id === productId) ?? null;
}

export function getDefaultProduct() {
  return productCatalog[0];
}

export function isKnownProductId(value: unknown): value is Product["id"] {
  return typeof value === "string" && getProductById(value) !== null;
}

export function poundsToMinor(amountPounds: number) {
  return Math.round(amountPounds * 100);
}
