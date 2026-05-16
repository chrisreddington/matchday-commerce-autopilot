import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LoginForm from "./login-form";
import RegisterForm from "./register-form";

const noopAction = async () => ({});

describe("auth forms", () => {
  it("renders an accessible login form with a registration link", () => {
    render(<LoginForm action={noopAction} />);

    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log in" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create a fan account" })).toHaveAttribute(
      "href",
      "/register",
    );
  });

  it("renders an accessible registration form with fan-first copy", () => {
    render(<RegisterForm action={noopAction} />);

    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByText("New accounts start as fan profiles.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create fan account" })).toBeInTheDocument();
  });
});
