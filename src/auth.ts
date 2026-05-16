import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { getAppDatabase } from "@/lib/db";
import {
  authenticateStoredUser,
  ensureDemoMerchandiser,
  findUserById,
} from "@/lib/users";
import type { UserRole } from "@/lib/users";

export type AppRole = "fan" | "merchandiser" | "viewer";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: UserRole;
      tenantId: string | null;
    };
  }

  interface User {
    role: UserRole;
    tenantId: string | null;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: {
    signIn: "/login",
  },
  secret:
    process.env.AUTH_SECRET ??
    "matchday-commerce-autopilot-local-demo-secret-change-before-production",
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "");
        const password = String(credentials?.password ?? "");
        const db = getAppDatabase();

        if (email.trim().toLowerCase() === "marta@example.com") {
          await ensureDemoMerchandiser(db);
        }

        const user = await authenticateStoredUser(
          db,
          email,
          password,
        );

        if (!user) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        const appToken = token as typeof token & {
          role?: UserRole;
          tenantId?: string | null;
        };

        appToken.role = user.role;
        appToken.tenantId = user.tenantId;
      }

      return token;
    },
    session({ session, token }) {
      if (session.user) {
        const appToken = token as typeof token & {
          role?: UserRole;
          tenantId?: string | null;
        };
        const storedUser = token.sub
          ? findUserById(getAppDatabase(), token.sub)
          : null;

        session.user.id = token.sub ?? "";
        session.user.name = storedUser?.name ?? session.user.name;
        session.user.email = storedUser?.email ?? session.user.email;
        session.user.role = storedUser?.role ?? appToken.role ?? "fan";
        session.user.tenantId = storedUser?.tenantId ?? appToken.tenantId ?? null;
      }

      return session;
    },
  },
});
