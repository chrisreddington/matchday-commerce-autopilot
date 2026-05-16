import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ProductDetail } from "./product-detail";
import { listProducts } from "@/lib/products";

const products = listProducts();
const homeShirt = products.find((product) => product.id === "home-shirt")!;
const recommendations = products
  .filter((product) => product.id !== homeShirt.id)
  .slice(0, 3);

const activeCampaign = {
  id: "campaign-1",
  name: "England opener",
  match: "England v Croatia",
  featuredProduct: "Home shirt",
  discountPercent: 20,
  minimumBasketValueMinor: 7500,
  currency: "GBP",
  requiredResult: "win",
  finalWhistleAt: "2026-06-17T21:50",
  tenantId: "england-retail",
  createdByUserId: "marta",
  status: "draft",
  createdAt: "2026-05-16T10:00:00.000Z",
} as const;

describe("ProductDetail", () => {
  it("renders a shared nav, rich product metadata, recommendations, active promo, and bag state", async () => {
    const user = userEvent.setup();

    render(
      <ProductDetail
        activeCampaign={activeCampaign}
        product={homeShirt}
        recommendations={recommendations}
      />,
    );

    expect(screen.getByRole("navigation", { name: "Primary" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Home shirt" })).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: "Minimal red and white supporter shirt inspired by England matchdays",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Host City Layers")).toBeInTheDocument();
    expect(screen.getByText("Supporter layers")).toBeInTheDocument();
    expect(screen.getByText("£85.00")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Active matchday promo" })).toBeInTheDocument();
    expect(screen.getByText("20% off Home shirt")).toBeInTheDocument();
    expect(screen.getByText("Minimum basket £75.00")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Recommended for you" })).toBeInTheDocument();
    for (const recommendation of recommendations) {
      expect(
        screen.getByRole("img", { name: recommendation.imageAlt }),
      ).toBeInTheDocument();
    }

    await user.click(screen.getByRole("button", { name: "Add to bag" }));

    expect(screen.getByRole("button", { name: "Open bag with 1 item" })).toHaveTextContent(
      "Bag · 1 · £85.00",
    );

    await user.click(screen.getByRole("button", { name: "Open bag with 1 item" }));

    expect(screen.getByRole("heading", { name: "Your bag" })).toBeInTheDocument();
    expect(screen.getByText("Home shirt x 1")).toBeInTheDocument();
    expect(screen.getByText("Total £85.00")).toBeInTheDocument();
  });
});
