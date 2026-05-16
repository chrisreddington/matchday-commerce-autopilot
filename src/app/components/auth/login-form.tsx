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
      className="rounded-lg border border-slate-950/10 bg-white p-6 shadow-sm"
    >
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#124734]">
          Fan profile
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-normal text-slate-950">
          Log in
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Save your teams, followed matches, and matchday recommendations.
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
        className="mt-5 w-full rounded-md bg-[#124734] px-4 py-3 text-sm font-black text-white transition hover:bg-[#0f3a2b] focus:outline-none focus:ring-2 focus:ring-[#124734] focus:ring-offset-2 disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Logging in..." : "Log in"}
      </button>

      <p className="mt-5 text-center text-sm text-slate-600">
        New here?{" "}
        <Link className="font-bold text-[#124734] underline" href="/register">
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

  return (
    <div className="mt-5">
      <label className="text-sm font-bold text-slate-800" htmlFor={name}>
        {label}
      </label>
      <input
        aria-describedby={errors?.length ? errorId : undefined}
        aria-invalid={errors?.length ? true : undefined}
        className="mt-2 w-full rounded-md border border-slate-300 px-3 py-3 text-sm text-slate-950 outline-none transition focus:border-[#124734] focus:ring-2 focus:ring-[#124734]/20"
        id={name}
        name={name}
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
