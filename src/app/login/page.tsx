import LoginForm from "../components/auth/login-form";
import { loginAction } from "../auth/auth-actions";
import PublicPageShell from "../components/shell/public-page-shell";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function LoginPage() {
  const session = await auth();

  return (
    <PublicPageShell user={session?.user ?? null}>
    <main className="grid min-h-[calc(100vh-5rem)] place-items-center px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-5 text-center">
          <p className="matchday-eyebrow">Matchday profile</p>
          <div className="mx-auto mt-3 h-1 w-40 matchday-host-ribbon" />
        </div>
        <LoginForm action={loginAction} />
      </div>
    </main>
    </PublicPageShell>
  );
}
