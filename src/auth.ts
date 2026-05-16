import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

export type AppRole = "fan" | "merchandiser" | "viewer";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      async authorize() {
        return null;
      },
    }),
  ],
});
