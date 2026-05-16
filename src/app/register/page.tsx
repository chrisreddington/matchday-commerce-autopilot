import { registerAction } from "../auth/auth-actions";
import RegisterForm from "../components/auth/register-form";

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-[#fffaf0] px-6 py-12">
      <div className="mx-auto max-w-md">
        <RegisterForm action={registerAction} />
      </div>
    </main>
  );
}
