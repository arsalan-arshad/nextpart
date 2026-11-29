import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MS,
  createAdminToken,
  hashAdminPassword,
  safeEqual,
  verifyAdminPassword,
  verifyAdminToken,
} from "@/src/modules/moderation";
import { adminSettings } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import { getEnv } from "@/src/server/env";
import { eq } from "drizzle-orm";

function envConfig() {
  const env = getEnv();
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD_HASH || !env.AUTH_SECRET) return null;
  return {
    email: env.ADMIN_EMAIL,
    envHash: env.ADMIN_PASSWORD_HASH,
    secret: env.AUTH_SECRET,
  };
}

/** The password hash in force: one set from the panel, unless the env hash was changed since. */
async function config() {
  const c = envConfig();
  if (!c) return null;
  let hash = c.envHash;
  try {
    const [row] = await getDb()
      .select()
      .from(adminSettings)
      .where(eq(adminSettings.id, "admin"))
      .limit(1);
    if (row && row.envHashAtChange === c.envHash) hash = row.passwordHash;
  } catch {
    // table missing or database down: fall back to the env hash
  }
  return { email: c.email, hash, envHash: c.envHash, key: `${c.secret}|${hash}` };
}

export function adminConfigured(): boolean {
  return envConfig() !== null;
}

async function setSession(key: string): Promise<void> {
  (await cookies()).set(ADMIN_COOKIE, createAdminToken(key), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: Math.floor(ADMIN_SESSION_MS / 1000),
  });
}

export const MIN_ADMIN_PASSWORD = 12;

/** Change the password from the panel. Signs every other session out and keeps this one. */
export async function changeAdminPassword(
  current: string,
  next: string,
): Promise<"ok" | "wrong_current" | "too_short" | "same"> {
  const c = await config();
  if (!c) return "wrong_current";
  if (!verifyAdminPassword(current, c.hash)) return "wrong_current";
  if (next.length < MIN_ADMIN_PASSWORD) return "too_short";
  if (next === current) return "same";
  const hash = hashAdminPassword(next);
  await getDb()
    .insert(adminSettings)
    .values({ id: "admin", passwordHash: hash, envHashAtChange: c.envHash })
    .onConflictDoUpdate({
      target: adminSettings.id,
      set: { passwordHash: hash, envHashAtChange: c.envHash, updatedAt: new Date() },
    });
  await setSession(`${envConfig()!.secret}|${hash}`);
  return "ok";
}

export async function isAdmin(): Promise<boolean> {
  const c = await config();
  if (!c) return false;
  return verifyAdminToken((await cookies()).get(ADMIN_COOKIE)?.value, c.key);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** Checks both factors every time (no early exit) and sets the session cookie on success. */
export async function adminLogin(email: string, password: string): Promise<boolean> {
  const c = await config();
  if (!c) return false;
  const emailOk = safeEqual(email, c.email);
  const passwordOk = verifyAdminPassword(password, c.hash);
  if (!emailOk || !passwordOk) return false;
  await setSession(c.key);
  return true;
}

export async function adminLogout(): Promise<void> {
  (await cookies()).delete({ name: ADMIN_COOKIE, path: "/admin" });
}
