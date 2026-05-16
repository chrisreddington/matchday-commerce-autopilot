import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { canAccessAdmin } from "@/lib/authz";
import {
  createProductRecord,
  deleteProductRecord,
  getAppDatabase,
  listProductsForTenant,
  updateProductRecord,
} from "@/lib/db";
import {
  type Currency,
  type ProductCategory,
  type ProductCollection,
  type ProductImageKind,
} from "@/lib/products";
import { getTeamByCode } from "@/lib/tournament";

export const runtime = "nodejs";

export async function GET() {
  const user = await getProductUser();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!user.tenantId) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({
    products: listProductsForTenant(getAppDatabase(), user.tenantId),
  });
}

export async function POST(request: NextRequest) {
  return mutateProducts(async (db, user) => {
    createProductRecord(db, user, parseProductInput(await request.json()));

    return listProductsForTenant(db, user.tenantId);
  });
}

export async function PUT(request: NextRequest) {
  return mutateProducts(async (db, user) => {
    const body = await request.json();
    updateProductRecord(
      db,
      user,
      requiredString(body.id, "Product id"),
      parseProductUpdate(body),
    );

    return listProductsForTenant(db, user.tenantId);
  });
}

export async function DELETE(request: NextRequest) {
  return mutateProducts(async (db, user) => {
    const body = await request.json();
    deleteProductRecord(db, user, requiredString(body.id, "Product id"));

    return listProductsForTenant(db, user.tenantId);
  });
}

async function mutateProducts(
  handler: (
    db: ReturnType<typeof getAppDatabase>,
    user: { id: string; role: "fan" | "merchandiser" | "viewer"; tenantId: string },
  ) => Promise<unknown>,
) {
  const user = await getProductUser();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!canAccessAdmin(user) || !user.tenantId) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  try {
    const db = getAppDatabase();
    const products = await handler(db, {
      id: user.id,
      role: user.role,
      tenantId: user.tenantId,
    });

    return NextResponse.json({ products });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Product mutation failed";
    const status = message === "Forbidden" ? 403 : 400;

    return NextResponse.json({ message }, { status });
  }
}

async function getProductUser() {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    role: user.role,
    tenantId: user.tenantId,
  };
}

function parseProductInput(body: Record<string, unknown>) {
  return {
    accentColor: parseAccentColor(body.accentColor),
    category: parseCategory(body.category),
    collection: parseCollection(body.collection),
    currency: parseCurrency(body.currency),
    imageAlt: requiredString(body.imageAlt, "Image alt text"),
    imageKind: parseImageKind(body.imageKind),
    imageSrc: requiredString(body.imageSrc, "Image source"),
    name: requiredString(body.name, "Product name"),
    priceMinor: parsePriceMinor(body.priceMinor),
    story: requiredString(body.story, "Product story"),
    teamCode: parseTeamCode(body.teamCode),
  };
}

function parseProductUpdate(body: Record<string, unknown>) {
  return {
    accentColor:
      body.accentColor === undefined ? undefined : parseAccentColor(body.accentColor),
    category: body.category === undefined ? undefined : parseCategory(body.category),
    collection:
      body.collection === undefined ? undefined : parseCollection(body.collection),
    currency: body.currency === undefined ? undefined : parseCurrency(body.currency),
    imageAlt:
      body.imageAlt === undefined
        ? undefined
        : requiredString(body.imageAlt, "Image alt text"),
    imageKind:
      body.imageKind === undefined ? undefined : parseImageKind(body.imageKind),
    imageSrc:
      body.imageSrc === undefined
        ? undefined
        : requiredString(body.imageSrc, "Image source"),
    name:
      body.name === undefined
        ? undefined
        : requiredString(body.name, "Product name"),
    priceMinor:
      body.priceMinor === undefined ? undefined : parsePriceMinor(body.priceMinor),
    story:
      body.story === undefined
        ? undefined
        : requiredString(body.story, "Product story"),
    teamCode: body.teamCode === undefined ? undefined : parseTeamCode(body.teamCode),
  };
}

function requiredString(value: unknown, label: string) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label} is required`);
  }

  return value.trim();
}

function parsePriceMinor(value: unknown) {
  const priceMinor = Number(value);

  if (!Number.isInteger(priceMinor) || priceMinor < 0) {
    throw new Error("Product price must be stored in minor units");
  }

  return priceMinor;
}

function parseAccentColor(value: unknown) {
  const accentColor = requiredString(value, "Accent color");

  if (!/^#[0-9A-F]{6}$/i.test(accentColor)) {
    throw new Error("Accent color is invalid");
  }

  return accentColor as `#${string}`;
}

function parseCurrency(value: unknown): Currency {
  if (value !== "GBP") {
    throw new Error("Product currency must be GBP");
  }

  return value;
}

function parseCategory(value: unknown): ProductCategory {
  if (value === "kit" || value === "training" || value === "accessory") {
    return value;
  }

  throw new Error("Product category is invalid");
}

function parseCollection(value: unknown): ProductCollection {
  if (
    value === "Host City Layers" ||
    value === "Matchday Carry" ||
    value === "Stadium Warmups" ||
    value === "Terrace Essentials"
  ) {
    return value;
  }

  throw new Error("Product collection is invalid");
}

function parseImageKind(value: unknown): ProductImageKind {
  if (
    value === "abstract-shirt" ||
    value === "scarf" ||
    value === "cap" ||
    value === "training"
  ) {
    return value;
  }

  throw new Error("Product image kind is invalid");
}

function parseTeamCode(value: unknown) {
  const teamCode = requiredString(value, "Team code");

  if (!getTeamByCode(teamCode)) {
    throw new Error("Product team is not in the local tournament data");
  }

  return teamCode;
}
