"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  AuthMessage,
  Field,
} from "./login-form";
import type { AuthFormAction, AuthFormState } from "./auth-form-types";

const initialState: AuthFormState = {};

export default function RegisterForm({ action }: { action: AuthFormAction }) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form
      action={formAction}
      className="matchday-panel-light p-6"
    >
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#0f4a37]">
          Join matchday
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-normal text-slate-950">
          Create a fan account
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          New accounts start as fan profiles.
        </p>
      </div>

      <AuthMessage state={state} />

      <Field errors={state.errors?.name} label="Name" name="name" />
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
        {pending ? "Creating account..." : "Create fan account"}
      </button>

      <p className="mt-5 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link className="font-bold text-[#0f4a37] underline" href="/login">
          Log in
        </Link>
      </p>
    </form>
  );
}
