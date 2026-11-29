import { appOrigin, seriesUrl } from "@/src/config/brand";
import { confirmFollowEmail, partAddedEmail } from "@/src/email/templates";
import { parseFollowEmail, signUnsubscribeToken } from "@/src/modules/follow";
import { getDb } from "@/src/server/db";
import { getEnv } from "@/src/server/env";
import {
  MAX_ATTEMPTS,
  leaseDueOutbox,
  markOutboxFailed,
  markOutboxSent,
  startFollow,
} from "@/src/server/follow-repository";
import { getMailer, type Mailer } from "@/src/server/mailer";
import { rateLimit } from "@/src/server/rate-limit";
import { getPublishedSeries } from "@/src/server/series-repository";

/** Secret for stateless unsubscribe links. Production env validation requires AUTH_SECRET. */
export function followSecret(): string {
  return getEnv().AUTH_SECRET ?? "dev-only-insecure-follow-secret";
}

export const unsubscribeUrl = (token: string) =>
  `${appOrigin()}/api/follow/unsubscribe?token=${encodeURIComponent(token)}`;
export const confirmUrl = (token: string) =>
  `${appOrigin()}/api/follow/confirm?token=${encodeURIComponent(token)}`;

export type RequestFollowResult =
  | {
      ok: true;
      /** Sends the confirm mail. Run after responding so timing doesn't reveal follower state. */
      deliver: () => Promise<void>;
    }
  | { ok: false; code: "SERIES_NOT_FOUND" | "EMAIL_INVALID" };

const nothingToSend = async () => {};

/**
 * US-11. The result is identical for new, pending and already-confirmed emails so the
 * form can't be used to discover who follows what. Mail failures are logged, not shown.
 */
export async function requestFollow(
  input: { handle: string; slug: string; email: unknown },
  deps: { mailer?: Mailer; secret?: string } = {},
): Promise<RequestFollowResult> {
  const parsed = parseFollowEmail(input.email);
  if (!parsed.ok) return { ok: false, code: "EMAIL_INVALID" };
  const found = await getPublishedSeries(input.handle, input.slug);
  if (!found) return { ok: false, code: "SERIES_NOT_FOUND" };

  // Don't let the form be used to spam one inbox: 3 per hour per (series, email).
  if (!rateLimit(`follow:${found.id}:${parsed.email}`, 3, 3_600_000))
    return { ok: true, deliver: nothingToSend };

  const secret = deps.secret ?? followSecret();
  const mailer = deps.mailer ?? getMailer();
  const result = await startFollow({ seriesId: found.id, email: parsed.email, secret });
  const token = result.confirmToken;
  if (!token) return { ok: true, deliver: nothingToSend };

  const deliver = async () => {
    try {
      await mailer.send(
        confirmFollowEmail({
          to: parsed.email,
          seriesTitle: found.title,
          confirmUrl: confirmUrl(token),
          unsubscribeUrl: unsubscribeUrl(signUnsubscribeToken(result.followId, secret)),
        }),
      );
    } catch (error) {
      console.error(
        "follow confirm email failed",
        error instanceof Error ? error.message : "unknown",
      );
    }
  };
  return { ok: true, deliver };
}

export interface OutboxRunResult {
  sent: number;
  skipped: number;
  failed: number;
}

/**
 * Deliver due `part_added` mail. Failed rows retry with backoff (15 min × attempt) up to
 * MAX_ATTEMPTS, then stay in the table with `last_error` for a manual look.
 * Rows whose follower unsubscribed or whose series was unpublished are skipped, not sent.
 */
export async function processOutbox(
  deps: { mailer?: Mailer; secret?: string; now?: Date; batch?: number } = {},
): Promise<OutboxRunResult> {
  const mailer = deps.mailer ?? getMailer();
  const secret = deps.secret ?? followSecret();
  const now = deps.now ?? new Date();
  const result: OutboxRunResult = { sent: 0, skipped: 0, failed: 0 };

  const db = getDb();
  const items = await leaseDueOutbox(db, deps.batch ?? 50, now);
  for (const item of items) {
    if (!item.deliverable) {
      await markOutboxSent(db, item.id, now, "skipped: no longer deliverable");
      result.skipped += 1;
      continue;
    }
    try {
      await mailer.send(
        partAddedEmail({
          to: item.toEmail,
          seriesTitle: item.seriesTitle,
          partPosition: item.partPosition,
          partTitle: item.partTitle,
          seriesUrl: seriesUrl(item.ownerHandle, item.seriesSlug),
          unsubscribeUrl: unsubscribeUrl(signUnsubscribeToken(item.followId, secret)),
        }),
      );
    } catch (error) {
      await markOutboxFailed(
        db,
        item.id,
        item.attempts,
        now,
        error instanceof Error ? error.message : "send failed",
      );
      result.failed += 1;
      continue;
    }
    await markOutboxSent(db, item.id, now);
    result.sent += 1;
  }
  return result;
}

export { MAX_ATTEMPTS };
