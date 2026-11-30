"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn } from "@/src/server/auth";
import { cooldownRemaining } from "@/src/lib/resend-cooldown";
import { rateLimit } from "@/src/server/rate-limit";

/** Email a one-time sign-in link. `back` is where to return on an error. */
async function send(emailInput: unknown, back: string, resent = false) {
  const email = z.string().trim().email().safeParse(emailInput);
  if (!email.success) redirect(`${back}?error=email`);
  // The proxy appends the real client address last; the IP is an in-memory key only.
  const forwarded = (await headers()).get("x-forwarded-for") ?? "unknown";
  const ip = forwarded.split(",").at(-1)?.trim() ?? "unknown";
  if (!rateLimit(`magic-ip:${ip}`, 20, 3_600_000)) redirect(`${back}?error=limited`);
  const jar = await cookies();
  // Same address asked again inside the cooldown: send nothing. A resend click says why;
  // a form re-submit just shows the check-your-email page again.
  const sentAt = Number(jar.get("np_login_sent_at")?.value);
  const lastEmail = jar.get("np_login_email")?.value;
  if (
    lastEmail?.toLowerCase() === email.data.toLowerCase() &&
    cooldownRemaining(Number.isFinite(sentAt) ? sentAt : null, Date.now()) > 0
  ) {
    redirect(resent ? "/login/check?error=wait" : "/login/check");
  }
  // Remembered for 15 minutes so the "check your email" page can offer Resend.
  const cookie = {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/login",
    maxAge: 15 * 60,
  } as const;
  jar.set("np_login_email", email.data, cookie);
  jar.set("np_login_sent_at", String(Date.now()), cookie);
  // redirect:false avoids a hop through /api/auth/verify-request, which sometimes failed to load.
  await signIn("email", { email: email.data, redirectTo: "/dashboard", redirect: false });
  redirect(resent ? "/login/check?sent=1" : "/login/check");
}

export async function requestLink(formData: FormData) {
  await send(formData.get("email"), "/login");
}

export async function resendLink() {
  const email = (await cookies()).get("np_login_email")?.value;
  if (!email) redirect("/login");
  await send(email, "/login/check", true);
}
