import LoginForm from "../components/auth/login-form";
import { loginAction } from "../auth/auth-actions";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[#fffaf0] px-6 py-12">
      <div className="mx-auto max-w-md">
        <LoginForm action={loginAction} />
      </div>
    </main>
  );
}
