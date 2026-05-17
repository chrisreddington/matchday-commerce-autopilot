import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TopNavigation from "./top-navigation";

vi.mock("./user-menu", () => ({
  default: ({ user }: { user?: { name: string } | null }) => (
    <span>{user?.name ?? "Guest"}</span>
  ),
}));

describe("TopNavigation", () => {
  it("shows fan navigation and basket controls on the storefront", () => {
    render(<TopNavigation basketCount={2} basketTotalLabel="£44.00" />);

    expect(screen.getByRole("link", { name: /Matchday Commerce/i })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "My Matchday" })).toHaveAttribute(
      "href",
      "/matchday",
    );
    expect(screen.getByRole("link", { name: "Live" })).toHaveAttribute(
      "href",
      "/matchday/live/400021507",
    );
    expect(screen.getByRole("link", { name: "Groups" })).toHaveAttribute(
      "href",
      "/#groups",
    );
    expect(screen.getByRole("link", { name: "Shop" })).toHaveAttribute(
      "href",
      "/#shop",
    );
    expect(
      screen.getByRole("button", { name: "Open bag with 2 items" }),
    ).toBeInTheDocument();
  });

  it("uses focused admin navigation without fan links or bag controls", () => {
    render(
      <TopNavigation
        user={{
          name: "Marta",
          role: "merchandiser",
        }}
        variant="admin"
      />,
    );

    expect(screen.getByRole("link", { name: /Matchday Admin/i })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByRole("link", { name: "Storefront" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Live" })).toHaveAttribute(
      "href",
      "/admin/live/400021507",
    );
    expect(screen.queryByRole("link", { name: "Admin" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "My Matchday" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Shop" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Open bag/i })).not.toBeInTheDocument();
  });

  it("can render public navigation without a basket on account pages", () => {
    render(<TopNavigation showBasket={false} />);

    expect(screen.getByRole("link", { name: "My Matchday" })).toHaveAttribute(
      "href",
      "/matchday",
    );
    expect(screen.queryByRole("button", { name: /Open bag/i })).not.toBeInTheDocument();
  });
});
