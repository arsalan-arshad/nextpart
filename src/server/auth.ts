import { DrizzleAdapter } from "@auth/drizzle-adapter";
import NextAuth from "next-auth";
import type { EmailConfig } from "next-auth/providers";
import { accounts, sessions, users, verificationTokens } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import { getEnv } from "@/src/server/env";
import { getMailer } from "@/src/server/mailer";
import { rateLimit } from "@/src/server/rate-limit";
import { recordLogin } from "@/src/server/login-log";
import { headers } from "next/headers";
import { brand } from "@/src/config/brand";

declare module "next-auth" {
  interface Session {
    user: { id: string; email: string; name?: string | null; image?: string | null };
  }
}

const MAGIC_LINK_MAX_AGE_SECONDS = 15 * 60;

/**
 * Magic-link provider that sends through the Mailer port: Resend when configured,
 * otherwise the link is logged to the server console (development only).
 */
function magicLinkProvider(): EmailConfig {
  return {
    id: "email",
    type: "email",
    name: "Email",
    from: getEnv().EMAIL_FROM,
    maxAge: MAGIC_LINK_MAX_AGE_SECONDS,
    options: {},
    async sendVerificationRequest({ identifier, url }) {
      // Bound sign-in mail per address (covers both the form and direct calls to the Auth.js endpoint).
      // Over the limit we send nothing and show the same "check your email" page.
      if (!rateLimit(`magic:${identifier}`, 5, 3_600_000)) return;
      const minutes = MAGIC_LINK_MAX_AGE_SECONDS / 60;
      await getMailer().send({
        to: identifier,
        subject: `Sign in to ${brand.name}`,
        text: `Sign in to ${brand.name}:\n\n${url}\n\nThis link works once and expires in ${minutes} minutes. If you didn't ask for it, ignore this email.`,
        html: `<p>Sign in to ${brand.name}:</p><p><a href="${url}">Sign in</a></p><p>This link works once and expires in ${minutes} minutes. If you didn't ask for it, ignore this email.</p>`,
      });
    },
  };
}

/** Auth.js v5. Configuration is created lazily so importing this file never needs secrets. */
export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const env = getEnv();
  return {
    secret: env.AUTH_SECRET,
    trustHost: true,
    adapter: DrizzleAdapter(getDb(), {
      usersTable: users,
      accountsTable: accounts,
      sessionsTable: sessions,
      verificationTokensTable: verificationTokens,
    }),
    session: { strategy: "jwt" },
    pages: { signIn: "/login", verifyRequest: "/login?check=1" },
    providers: [magicLinkProvider()],
    events: {
      // Admin-only sign-in log: time and approximate place, never the IP address.
      async signIn({ user }) {
        if (!user?.id) return;
        try {
          await recordLogin(user.id, await headers());
        } catch (error) {
          console.error("login log failed", error);
        }
      },
    },
    callbacks: {
      jwt({ token, user }) {
        if (user?.id) token.sub = user.id;
        return token;
      },
      session({ session, token }) {
        if (token.sub) session.user.id = token.sub;
        return session;
      },
    },
  };
});
