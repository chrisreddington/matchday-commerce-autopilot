"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { getAppDatabase } from "@/lib/db";
import {
  createFanUser,
  findUserByEmail,
} from "@/lib/users";
import type { AuthFormState } from "../components/auth/auth-form-types";

export async function loginAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const fields = readCredentials(formData);

  if (fields.errors) {
    return { errors: fields.errors };
  }

  try {
    await signIn("credentials", {
      email: fields.email,
      password: fields.password,
      redirectTo: "/matchday",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { message: "Invalid email or password." };
    }

    throw error;
  }

  return {};
}

export async function registerAction(
  _state: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const fields = readRegistration(formData);

  if (fields.errors) {
    return { errors: fields.errors };
  }

  const db = getAppDatabase();

  if (findUserByEmail(db, fields.email)) {
    return { errors: { email: ["An account already exists for this email."] } };
  }

  await createFanUser(db, {
    name: fields.name,
    email: fields.email,
    password: fields.password,
  });

  try {
    await signIn("credentials", {
      email: fields.email,
      password: fields.password,
      redirectTo: "/matchday",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { message: "Account created, but login failed. Please log in." };
    }

    throw error;
  }

  return {};
}

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const errors: NonNullable<AuthFormState["errors"]> = {};

  if (!email.includes("@")) {
    errors.email = ["Enter a valid email address."];
  }

  if (password.length < 8) {
    errors.password = ["Password must be at least 8 characters."];
  }

  if (Object.keys(errors).length) {
    return { errors };
  }

  return { email, password };
}

function readRegistration(formData: FormData) {
  const credentials = readCredentials(formData);
  const name = String(formData.get("name") ?? "").trim();

  if (credentials.errors) {
    return {
      errors: {
        ...credentials.errors,
        ...(name.length < 2
          ? { name: ["Name must be at least 2 characters."] }
          : {}),
      },
    };
  }

  if (name.length < 2) {
    return { errors: { name: ["Name must be at least 2 characters."] } };
  }

  return {
    email: credentials.email,
    name,
    password: credentials.password,
  };
}
