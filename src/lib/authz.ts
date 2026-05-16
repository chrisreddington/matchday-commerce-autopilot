import { redirect } from "next/navigation";
import type { UserRole } from "./users";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenantId: string | null;
};

export function canAccessAdmin(user: { role: UserRole } | null) {
  return user?.role === "merchandiser";
}

export function toPublicSessionUser(user: SessionUser): SessionUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
  };
}

export async function requireUser() {
  const { auth } = await import("@/auth");
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return session.user as SessionUser;
}

export async function requireAdmin() {
  const user = await requireUser();

  if (!canAccessAdmin(user)) {
    redirect("/");
  }

  return user;
}
