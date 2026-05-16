import type { TeamCode } from "./tournament";

export type Currency = "GBP";

export type ProductCategory = "kit" | "training" | "accessory";

export type ProductCollection =
  | "Host City Layers"
  | "Matchday Carry"
  | "Stadium Warmups"
  | "Terrace Essentials";

export type ProductImageKind = "abstract-shirt" | "scarf" | "cap" | "training";

export type Product = {
  id: string;
  name: string;
  category: ProductCategory;
  priceMinor: number;
  currency: Currency;
  imageSrc: string;
  imageAlt: string;
  teamCode: TeamCode;
  collection: ProductCollection;
  story: string;
  accentColor: `#${string}`;
  imageKind: ProductImageKind;
};

export type TenantProduct = Product & {
  tenantId: string | null;
  createdByUserId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export const productCatalog = [
  {
    id: "home-shirt",
    name: "Home shirt",
    category: "kit",
    priceMinor: 8500,
    currency: "GBP",
    imageSrc: "/products/generated/england-terrace-scarf.png",
    imageAlt: "Minimal red and white supporter shirt inspired by England matchdays",
    teamCode: "ENG",
    collection: "Host City Layers",
    story: "A clean supporter layer for England watch parties, with no crests or official marks.",
    accentColor: "#C8102E",
    imageKind: "abstract-shirt",
  },
  {
    id: "training-top",
    name: "Training top",
    category: "training",
    priceMinor: 5200,
    currency: "GBP",
    imageSrc: "/products/generated/usa-watch-party-cap.png",
    imageAlt: "Navy supporter training top for USA matchdays",
    teamCode: "USA",
    collection: "Stadium Warmups",
    story: "Lightweight training wear for USA fans heading from commute to kickoff.",
    accentColor: "#1F4E79",
    imageKind: "training",
  },
  {
    id: "matchday-scarf",
    name: "Matchday scarf",
    category: "accessory",
    priceMinor: 2400,
    currency: "GBP",
    imageSrc: "/products/generated/brazil-warmup-jacket.png",
    imageAlt: "Green and gold supporter scarf for Brazil matchdays",
    teamCode: "BRA",
    collection: "Terrace Essentials",
    story: "A bright, unofficial scarf for Brazil fixtures and group-stage gatherings.",
    accentColor: "#1B8F3A",
    imageKind: "scarf",
  },
  {
    id: "england-travel-scarf",
    name: "Travel scarf",
    category: "accessory",
    priceMinor: 2800,
    currency: "GBP",
    imageSrc: "/products/generated/england-terrace-scarf.png",
    imageAlt: "Red and white travel scarf for England supporters",
    teamCode: "ENG",
    collection: "Matchday Carry",
    story: "Soft neutral supporter stripes made for airport queues, train platforms, and late kickoffs.",
    accentColor: "#7A1D2B",
    imageKind: "scarf",
  },
  {
    id: "usa-stadium-cap",
    name: "Stadium cap",
    category: "accessory",
    priceMinor: 3200,
    currency: "GBP",
    imageSrc: "/products/generated/usa-watch-party-cap.png",
    imageAlt: "Deep blue stadium cap for USA supporters",
    teamCode: "USA",
    collection: "Matchday Carry",
    story: "A cap with bold blocks of color, built for sunny host-city afternoons.",
    accentColor: "#2D5AA7",
    imageKind: "cap",
  },
  {
    id: "japan-warmup-jacket",
    name: "Warmup jacket",
    category: "training",
    priceMinor: 6900,
    currency: "GBP",
    imageSrc: "/next.svg",
    imageAlt: "Blue warmup jacket for Japan supporters",
    teamCode: "JPN",
    collection: "Stadium Warmups",
    story: "An abstract blue layer for Japan matchdays, designed without official kit details.",
    accentColor: "#2457C5",
    imageKind: "training",
  },
  {
    id: "japan-pocket-tee",
    name: "Pocket tee",
    category: "kit",
    priceMinor: 3800,
    currency: "GBP",
    imageSrc: "/next.svg",
    imageAlt: "Blue pocket tee for Japan supporters",
    teamCode: "JPN",
    collection: "Host City Layers",
    story: "A simple supporter tee for fan zones, with tonal panels instead of badges.",
    accentColor: "#1E4A9D",
    imageKind: "abstract-shirt",
  },
  {
    id: "mexico-canvas-tote",
    name: "Canvas tote",
    category: "accessory",
    priceMinor: 2200,
    currency: "GBP",
    imageSrc: "/globe.svg",
    imageAlt: "Green canvas tote for Mexico matchday essentials",
    teamCode: "MEX",
    collection: "Matchday Carry",
    story: "A roomy tote for Mexico supporter essentials, using only abstract color blocking.",
    accentColor: "#006341",
    imageKind: "cap",
  },
  {
    id: "canada-rain-shell",
    name: "Rain shell",
    category: "training",
    priceMinor: 7600,
    currency: "GBP",
    imageSrc: "/window.svg",
    imageAlt: "Red lightweight rain shell for Canada supporters",
    teamCode: "CAN",
    collection: "Stadium Warmups",
    story: "A packable red shell for Canada matchdays across changing host-city weather.",
    accentColor: "#D52B1E",
    imageKind: "training",
  },
  {
    id: "france-layer-tee",
    name: "Layer tee",
    category: "kit",
    priceMinor: 4200,
    currency: "GBP",
    imageSrc: "/products/generated/france-layer-tee.png",
    imageAlt: "Blue layer tee for France supporters",
    teamCode: "FRA",
    collection: "Host City Layers",
    story: "A crisp everyday tee for France fans, styled with abstract panels and no official symbols.",
    accentColor: "#21468B",
    imageKind: "abstract-shirt",
  },
  {
    id: "germany-weekender",
    name: "Weekender bag",
    category: "accessory",
    priceMinor: 6400,
    currency: "GBP",
    imageSrc: "/products/generated/germany-weekender.png",
    imageAlt: "Black weekender bag for Germany supporter travel",
    teamCode: "GER",
    collection: "Matchday Carry",
    story: "A structured carry bag for Germany match weekends, finished with plain tonal trims.",
    accentColor: "#1D1D1B",
    imageKind: "cap",
  },
  {
    id: "spain-matchday-snood",
    name: "Matchday snood",
    category: "accessory",
    priceMinor: 2600,
    currency: "GBP",
    imageSrc: "/products/generated/spain-matchday-snood.png",
    imageAlt: "Red and yellow snood for Spain supporters",
    teamCode: "ESP",
    collection: "Terrace Essentials",
    story: "A compact cold-weather layer for Spain night matches and early fan-zone arrivals.",
    accentColor: "#AA151B",
    imageKind: "scarf",
  },
  {
    id: "argentina-travel-hoodie",
    name: "Travel hoodie",
    category: "training",
    priceMinor: 7200,
    currency: "GBP",
    imageSrc: "/window.svg",
    imageAlt: "Sky blue travel hoodie for Argentina supporters",
    teamCode: "ARG",
    collection: "Stadium Warmups",
    story: "A soft travel hoodie for Argentina fans following the fixtures, with abstract stripes only.",
    accentColor: "#6CACE4",
    imageKind: "training",
  },
  {
    id: "netherlands-orange-gilet",
    name: "Orange travel gilet",
    category: "training",
    priceMinor: 6800,
    currency: "GBP",
    imageSrc: "/window.svg",
    imageAlt: "Orange travel gilet for Netherlands supporters",
    teamCode: "NED",
    collection: "Stadium Warmups",
    story: "A lightweight orange layer for Netherlands fans moving from fan zone to late kickoff.",
    accentColor: "#F36C21",
    imageKind: "training",
  },
  {
    id: "morocco-fan-overshirt",
    name: "Fan overshirt",
    category: "kit",
    priceMinor: 5800,
    currency: "GBP",
    imageSrc: "/next.svg",
    imageAlt: "Deep red overshirt for Morocco supporters",
    teamCode: "MAR",
    collection: "Host City Layers",
    story: "A relaxed overshirt for Morocco matchdays, using plain color fields instead of licensed art.",
    accentColor: "#C1272D",
    imageKind: "abstract-shirt",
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

export function listProductsForTeam(teamCode: TeamCode): readonly Product[] {
  return productCatalog.filter((product) => product.teamCode === teamCode);
}

export function listProductsForTeams(
  teamCodes: readonly TeamCode[],
): readonly Product[] {
  const selectedTeamCodes = new Set(teamCodes);

  return productCatalog.filter((product) =>
    selectedTeamCodes.has(product.teamCode),
  );
}

export type ProductPriorityInput = {
  favoriteTeamCode?: TeamCode | null;
  selectedOpponentTeamCode?: TeamCode | null;
  followedTeamCodes?: readonly TeamCode[];
  products?: readonly Product[];
};

export function listProductsByFanPriority({
  favoriteTeamCode = null,
  selectedOpponentTeamCode = null,
  followedTeamCodes = [],
  products = productCatalog,
}: ProductPriorityInput = {}): readonly Product[] {
  const followedTeamRank = new Map(
    followedTeamCodes
      .filter(
        (teamCode) =>
          teamCode !== favoriteTeamCode && teamCode !== selectedOpponentTeamCode,
      )
      .map((teamCode, index) => [teamCode, index] as const),
  );

  return products
    .map((product, index) => ({
      product,
      index,
      priority: getProductFanPriority(
        product,
        favoriteTeamCode,
        selectedOpponentTeamCode,
        followedTeamRank,
      ),
    }))
    .toSorted((first, second) => {
      if (first.priority !== second.priority) {
        return first.priority - second.priority;
      }

      return first.index - second.index;
    })
    .map(({ product }) => product);
}

function getProductFanPriority(
  product: Product,
  favoriteTeamCode: TeamCode | null,
  selectedOpponentTeamCode: TeamCode | null,
  followedTeamRank: ReadonlyMap<TeamCode, number>,
) {
  if (favoriteTeamCode && product.teamCode === favoriteTeamCode) {
    return 0;
  }

  if (
    selectedOpponentTeamCode &&
    product.teamCode === selectedOpponentTeamCode
  ) {
    return 1;
  }

  const followedRank = followedTeamRank.get(product.teamCode);

  if (followedRank !== undefined) {
    return 2 + followedRank;
  }

  return 100;
}

export function isKnownProductId(value: unknown): value is Product["id"] {
  return typeof value === "string" && getProductById(value) !== null;
}

export function poundsToMinor(amountPounds: number) {
  return Math.round(amountPounds * 100);
}
