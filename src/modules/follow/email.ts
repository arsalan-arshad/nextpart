import { z } from "zod";
import { normalizeEmail } from "./tokens";

const emailSchema = z.string().max(254).pipe(z.email());

export type EmailCheck = { ok: true; email: string } | { ok: false };

export function parseFollowEmail(input: unknown): EmailCheck {
  if (typeof input !== "string") return { ok: false };
  const email = normalizeEmail(input);
  return emailSchema.safeParse(email).success ? { ok: true, email } : { ok: false };
}
