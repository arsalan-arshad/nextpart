import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MS,
  createAdminToken,
  safeEqual,
  verifyAdminPassword,
  verifyAdminToken,
} from "@/src/modules/moderation";
import { getEnv } from "@/src/server/env";

function config() {
  const env = getEnv();
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD_HASH || !env.AUTH_SECRET) return null;
  return {
    email: env.ADMIN_EMAIL,
    hash: env.ADMIN_PASSWORD_HASH,
    key: `${env.AUTH_SECRET}|${env.ADMIN_PASSWORD_HASH}`,
  };
}

export function adminConfigured(): boolean {
  return config() !== null;
}

export async function isAdmin(): Promise<boolean> {
  const c = config();
  if (!c) return false;
  return verifyAdminToken((await cookies()).get(ADMIN_COOKIE)?.value, c.key);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** Checks both factors every time (no early exit) and sets the session cookie on success. */
export async function adminLogin(email: string, password: string): Promise<boolean> {
  const c = config();
  if (!c) return false;
  const emailOk = safeEqual(email, c.email);
  const passwordOk = verifyAdminPassword(password, c.hash);
  if (!emailOk || !passwordOk) return false;
  (await cookies()).set(ADMIN_COOKIE, createAdminToken(c.key), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: Math.floor(ADMIN_SESSION_MS / 1000),
  });
  return true;
}

export async function adminLogout(): Promise<void> {
  (await cookies()).delete({ name: ADMIN_COOKIE, path: "/admin" });
}
