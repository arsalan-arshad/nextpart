import { cookies } from "next/headers";
import { cooldownRemaining } from "@/src/lib/resend-cooldown";

/** The address a sign-in link was last sent to, and seconds until another may be requested. */
export async function readSignInState(): Promise<{ email: string | undefined; remaining: number }> {
  const jar = await cookies();
  const sentAt = Number(jar.get("np_login_sent_at")?.value);
  return {
    email: jar.get("np_login_email")?.value,
    remaining: cooldownRemaining(Number.isFinite(sentAt) ? sentAt : null, Date.now()),
  };
}
