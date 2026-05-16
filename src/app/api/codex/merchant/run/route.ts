import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { canAccessAdmin } from "@/lib/authz";
import {
  runMerchantWorkflow,
  type MerchantWorkflowMode,
} from "@/lib/codex-merchant-workflows";
import { getAppDatabase, listProductsForTenant } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  if (!canAccessAdmin(user) || !user.tenantId) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const product = listProductsForTenant(getAppDatabase(), user.tenantId).find(
      (candidate) => candidate.id === requiredString(body.productId, "Product"),
    );

    if (!product) {
      throw new Error("Product was not found");
    }

    const result = await runMerchantWorkflow({
      eventMinute: optionalNumber(body.eventMinute),
      merchantBrief: optionalString(body.merchantBrief) ?? undefined,
      mode: parseMode(body.mode),
      product,
      scoreSummary: optionalString(body.scoreSummary) ?? undefined,
    });

    return NextResponse.json({ result });
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Merchant workflow run failed",
      },
      { status: 400 },
    );
  }
}

function parseMode(value: unknown): MerchantWorkflowMode {
  if (
    value === "product-metadata" ||
    value === "fan-moments" ||
    value === "live-match-events"
  ) {
    return value;
  }

  throw new Error("Merchant workflow mode is required");
}

function requiredString(value: unknown, label: string) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} is required`);
  }

  return value.trim();
}

function optionalString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function optionalNumber(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error("Event minute must be a number");
  }

  return number;
}
