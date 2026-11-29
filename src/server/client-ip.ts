import { headers } from "next/headers";

/** The proxy appends the real client address last. Used only as an in-memory rate-limit key. */
export async function clientKey(): Promise<string> {
  const forwarded = (await headers()).get("x-forwarded-for") ?? "unknown";
  return forwarded.split(",").at(-1)?.trim() || "unknown";
}
