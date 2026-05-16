"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { AuthFormAction, AuthFormState } from "./auth-form-types";

const initialState: AuthFormState = {};

export default function LoginForm({ action }: { action: AuthFormAction }) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form
      action={formAction}
      className="matchday-panel-light p-6"
    >
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#0f4a37]">
          Fan profile
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-normal text-slate-950">
          Log in
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Save your teams, followed matches, and matchday recommendations in
          My Matchday.
        </p>
      </div>

      <AuthMessage state={state} />

      <Field
        errors={state.errors?.email}
        label="Email"
        name="email"
        type="email"
      />
      <Field
        errors={state.errors?.password}
        label="Password"
        name="password"
        type="password"
      />

      <button
        className="matchday-button-primary mt-5 w-full px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#e9be48] focus:ring-offset-2 disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Logging in..." : "Log in"}
      </button>

      <p className="mt-5 text-center text-sm text-slate-600">
        New here?{" "}
        <Link className="font-bold text-[#0f4a37] underline" href="/register">
          Create a fan account
        </Link>
      </p>
    </form>
  );
}

export function AuthMessage({ state }: { state: AuthFormState }) {
  return state.message ? (
    <p
      className="mt-5 rounded-md border border-[#d71920]/30 bg-[#d71920]/10 p-3 text-sm font-semibold text-[#9f1116]"
      role="alert"
    >
      {state.message}
    </p>
  ) : null;
}

export function Field({
  errors,
  label,
  name,
  type = "text",
}: {
  errors?: string[];
  label: string;
  name: string;
  type?: string;
}) {
  const errorId = `${name}-error`;
  const autoComplete =
    name === "email"
      ? "email"
      : name === "password"
        ? "current-password"
        : "name";

  return (
    <div className="mt-5">
      <label className="text-sm font-bold text-slate-800" htmlFor={name}>
        {label}
      </label>
      <input
        aria-describedby={errors?.length ? errorId : undefined}
        aria-invalid={errors?.length ? true : undefined}
        className="matchday-input mt-2 w-full text-sm"
        autoComplete={autoComplete}
        id={name}
        name={name}
        spellCheck={name === "email" ? false : undefined}
        type={type}
      />
      {errors?.length ? (
        <p className="mt-2 text-sm font-semibold text-[#9f1116]" id={errorId}>
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}
