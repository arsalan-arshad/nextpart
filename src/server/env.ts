import { z } from "zod";
import { normalizeContactEmail } from "@/src/config/brand";

/**
 * Environment schema. Keys here must match .env.example (enforced by env.test.ts).
 * Railway and .env files often contain empty strings for unset values, so empty
 * strings are treated as "not set".
 */
const emptyToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

function lenient(v: unknown, schema: z.ZodType): unknown {
  const value = typeof v === "string" ? v.trim() : v;
  if (value === "" || value === undefined) return undefined;
  return schema.safeParse(value).success ? value : undefined;
}

const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());

export const envObject = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  NEXT_PUBLIC_APP_URL: z.preprocess(emptyToUndefined, z.url().default("http://localhost:3000")),
  NEXT_PUBLIC_SHORT_URL: z.preprocess(emptyToUndefined, z.url().default("http://localhost:3000")),
  // Display-only values: a malformed one is ignored (default/fallback used), never fatal.
  NEXT_PUBLIC_GITHUB_URL: z.preprocess((v) => lenient(v, z.url()), z.url().optional()),
  NEXT_PUBLIC_CONTACT_EMAIL: z.preprocess(
    (v) => normalizeContactEmail(typeof v === "string" ? v : undefined) ?? undefined,
    z.email().optional(),
  ),
  // Search engine site verification (optional meta tags; DNS verification needs none).
  NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: z.preprocess(emptyToUndefined, z.string().optional()),
  NEXT_PUBLIC_BING_SITE_VERIFICATION: z.preprocess(emptyToUndefined, z.string().optional()),
  // Product analytics for the site owner (PostHog). Both optional; unset = analytics off.
  NEXT_PUBLIC_POSTHOG_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
  NEXT_PUBLIC_POSTHOG_HOST: z.preprocess(
    emptyToUndefined,
    z.url().default("https://us.i.posthog.com"),
  ),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  AUTH_SECRET: optionalString,
  AUTH_URL: optionalUrl,

  RESEND_API_KEY: optionalString,
  EMAIL_FROM: optionalString,

  INSTAGRAM_OEMBED_TOKEN: optionalString,
  INTERNAL_CRON_SECRET: z.preprocess(
    emptyToUndefined,
    z.string().min(32, "INTERNAL_CRON_SECRET must be at least 32 characters").optional(),
  ),

  // Admin moderation area. Both must be set to enable /admin; otherwise it returns 404.
  ADMIN_EMAIL: z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? v.trim().toLowerCase() : undefined),
    z.email().optional(),
  ),
  ADMIN_PASSWORD_HASH: optionalString,

  S3_ENDPOINT: optionalUrl,
  S3_BUCKET: optionalString,
  S3_ACCESS_KEY_ID: optionalString,
  S3_SECRET_ACCESS_KEY: optionalString,
  S3_PUBLIC_URL: optionalUrl,
  S3_REGION: z.preprocess(emptyToUndefined, z.string().default("auto")),
  // Optional: purge Cloudflare's edge copy of an image right after it is deleted from the bucket.
  // Token needs the "Cache Purge" permission on the zone that serves S3_PUBLIC_URL.
  CLOUDFLARE_ZONE_ID: optionalString,
  CLOUDFLARE_API_TOKEN: optionalString,
});

export const envSchema = envObject.superRefine((env, ctx) => {
  if (env.NODE_ENV !== "production") return;
  for (const key of ["AUTH_SECRET", "AUTH_URL", "RESEND_API_KEY", "EMAIL_FROM"] as const) {
    if (!env[key]) {
      ctx.addIssue({ code: "custom", path: [key], message: `${key} is required in production` });
    }
  }
});

export type Env = z.infer<typeof envSchema>;

/** Every key the app reads, in schema order. */
export const envKeys = Object.keys(envObject.shape);

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment variables:\n${lines.join("\n")}`);
  }
  return result.data;
}

let cached: Env | undefined;

/**
 * Lazily parse process.env on first use, so `next build` and tooling do not need
 * runtime secrets just to import a module.
 */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
