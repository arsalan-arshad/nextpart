"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn } from "@/src/server/auth";
import { rateLimit } from "@/src/server/rate-limit";

/** Email a one-time sign-in link. `back` is where to return on an error. */
async function send(emailInput: unknown, back: string, resent = false) {
  const email = z.string().trim().email().safeParse(emailInput);
  if (!email.success) redirect(`${back}?error=email`);
  // The proxy appends the real client address last; the IP is an in-memory key only.
  const forwarded = (await headers()).get("x-forwarded-for") ?? "unknown";
  const ip = forwarded.split(",").at(-1)?.trim() ?? "unknown";
  if (!rateLimit(`magic-ip:${ip}`, 20, 3_600_000)) redirect(`${back}?error=limited`);
  // Remembered for 15 minutes so the "check your email" page can offer Resend.
  (await cookies()).set("np_login_email", email.data, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/login",
    maxAge: 15 * 60,
  });
  // Auth.js redirects to /login/check itself; a resend asks it to come back with ?sent=1.
  await signIn("email", {
    email: email.data,
    redirectTo: "/dashboard",
    ...(resent ? { redirect: false } : {}),
  });
  if (resent) redirect("/login/check?sent=1");
}

export async function requestLink(formData: FormData) {
  await send(formData.get("email"), "/login");
}

export async function resendLink() {
  const email = (await cookies()).get("np_login_email")?.value;
  if (!email) redirect("/login");
  await send(email, "/login/check", true);
}
