import NextAuth from "next-auth";
import { getEnv } from "@/src/server/env";

/**
 * Auth.js v5 (next-auth) mount point.
 *
 * M0 stub: no providers are enabled yet. The email magic-link provider needs the
 * Drizzle adapter and the users/accounts/verification_tokens tables, which arrive
 * with prompt 02 (data model) and are wired in prompt 03. Sessions use JWT until
 * then. Configuration is created lazily so importing this file never needs secrets.
 */
export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const env = getEnv();
  return {
    secret: env.AUTH_SECRET,
    trustHost: true,
    session: { strategy: "jwt" },
    pages: { signIn: "/login" },
    providers: [],
  };
});
