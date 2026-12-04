import { randomInt } from "node:crypto";
import { and, asc, count, eq, gt, isNull, lt, ne, sql } from "drizzle-orm";
import { parts, series, users, type Part, type Series } from "@/src/db/schema";
import { getDb } from "@/src/server/db";
import { enqueuePartAdded } from "@/src/server/follow-repository";
import {
  SeriesError,
  applyOrder,
  checkPublishable,
  cleanPartTitle,
  findDuplicatePart,
  generateUniqueShortCode,
  normalizePartUrl,
  validateHandle,
  validateSlug,
} from "@/src/modules/series";

type Db = ReturnType<typeof getDb>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const random = { int: (max: number) => randomInt(max) };

function isUniqueViolation(error: unknown, constraintHint?: string): boolean {
  const e = error as {
    code?: string;
    constraint_name?: string;
    cause?: { code?: string; constraint_name?: string };
  };
  const code = e.code ?? e.cause?.code;
  const name = e.constraint_name ?? e.cause?.constraint_name ?? "";
  return code === "23505" && (!constraintHint || name.includes(constraintHint));
}

/* --------------------------------- handle ---------------------------------- */

/**
 * Set or change a creator's handle. Allowed when none is set, or when the new
 * one is free. No aliases are kept for the old handle (US-02).
 */
export async function setHandle(userId: string, input: string, db: Db = getDb()): Promise<string> {
  const check = validateHandle(input);
  if (!check.ok) throw check.error;
  try {
    const [row] = await db
      .update(users)
      .set({ handle: check.handle })
      .where(eq(users.id, userId))
      .returning({ handle: users.handle });
    if (!row?.handle) throw new SeriesError("SERIES_NOT_FOUND", "User not found.");
    return row.handle;
  } catch (error) {
    if (isUniqueViolation(error, "handle")) {
      throw new SeriesError("HANDLE_TAKEN", "That handle is already taken.");
    }
    throw error;
  }
}

export async function isHandleAvailable(input: string, db: Db = getDb()): Promise<boolean> {
  const check = validateHandle(input);
  if (!check.ok) return false;
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.handle, check.handle))
    .limit(1);
  return !row;
}

/* --------------------------------- series ---------------------------------- */

export interface CreateSeriesInput {
  title: string;
  slug: string;
  description?: string | null;
  coverUrl?: string | null;
}

export async function createSeries(
  userId: string,
  input: CreateSeriesInput,
  db: Db = getDb(),
): Promise<Series> {
  const slug = validateSlug(input.slug);
  if (!slug.ok) throw slug.error;
  const title = input.title.trim();
  if (!title) throw new SeriesError("SLUG_INVALID", "Give the series a title.");

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const shortCode = await generateUniqueShortCode(random, async (code) => {
      const [hit] = await db
        .select({ id: series.id })
        .from(series)
        .where(eq(series.shortCode, code))
        .limit(1);
      return Boolean(hit);
    });
    try {
      const [row] = await db
        .insert(series)
        .values({
          userId,
          slug: slug.slug,
          title,
          description: input.description ?? null,
          coverUrl: input.coverUrl ?? null,
          shortCode,
        })
        .returning();
      if (!row) throw new Error("Insert returned no row");
      return row;
    } catch (error) {
      if (isUniqueViolation(error, "slug")) {
        throw new SeriesError("SLUG_TAKEN", "You already have a series with that slug.");
      }
      // Lost a short-code race between the check and the insert: try a fresh code.
      if (isUniqueViolation(error, "short_code")) continue;
      throw error;
    }
  }
  throw new SeriesError("SHORT_CODE_EXHAUSTED", "Could not generate a unique short code.");
}

/** Owner-scoped lookup; returns null for someone else's series. */
export async function getOwnedSeries(
  userId: string,
  seriesId: string,
  db: Db = getDb(),
): Promise<Series | null> {
  const [row] = await db
    .select()
    .from(series)
    .where(and(eq(series.id, seriesId), eq(series.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function listOwnedSeries(userId: string, db: Db = getDb()): Promise<Series[]> {
  return db
    .select()
    .from(series)
    .where(eq(series.userId, userId))
    .orderBy(sql`${series.createdAt} desc`);
}

export interface UpdateSeriesInput {
  title?: string;
  description?: string | null;
  coverUrl?: string | null;
  slug?: string;
}

export async function updateSeries(
  userId: string,
  seriesId: string,
  input: UpdateSeriesInput,
  db: Db = getDb(),
): Promise<Series> {
  const current = await getOwnedSeries(userId, seriesId, db);
  if (!current) throw new SeriesError("SERIES_NOT_FOUND", "Series not found.");

  const patch: Partial<typeof series.$inferInsert> = {};
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.description !== undefined) patch.description = input.description;
  if (input.coverUrl !== undefined) patch.coverUrl = input.coverUrl;
  if (input.slug !== undefined && input.slug !== current.slug) {
    // Slug is editable only before first publish (US-03); published URLs stay stable.
    if (current.publishedAt) {
      throw new SeriesError(
        "SLUG_INVALID",
        "The slug can't change after the series has been published.",
      );
    }
    const slug = validateSlug(input.slug);
    if (!slug.ok) throw slug.error;
    patch.slug = slug.slug;
  }
  if (Object.keys(patch).length === 0) return current;

  try {
    const [row] = await db
      .update(series)
      .set(patch)
      .where(and(eq(series.id, seriesId), eq(series.userId, userId)))
      .returning();
    if (!row) throw new SeriesError("SERIES_NOT_FOUND", "Series not found.");
    return row;
  } catch (error) {
    if (isUniqueViolation(error, "slug")) {
      throw new SeriesError("SLUG_TAKEN", "You already have a series with that slug.");
    }
    throw error;
  }
}

export async function deleteSeries(
  userId: string,
  seriesId: string,
  db: Db = getDb(),
): Promise<void> {
  const deleted = await db
    .delete(series)
    .where(and(eq(series.id, seriesId), eq(series.userId, userId)))
    .returning({ id: series.id });
  if (deleted.length === 0) throw new SeriesError("SERIES_NOT_FOUND", "Series not found.");
}

/* ---------------------------------- parts ---------------------------------- */

export interface PartInput {
  url: string;
  title?: string | null;
  thumbnailUrl?: string | null;
  thumbnailSource?: "oembed" | "og" | "upload" | "url" | "none";
  /** 1-based slot to insert at; later parts move down. Missing or too big means the end. */
  position?: number;
  /** Add a link that is already one of this series' parts. Without it that is refused. */
  allowDuplicate?: boolean;
}

export async function listParts(seriesId: string, db: Db | Tx = getDb()): Promise<Part[]> {
  return db.select().from(parts).where(eq(parts.seriesId, seriesId)).orderBy(asc(parts.position));
}

/** Appends at the end, or inserts at `input.position`. `needsResolve` URLs (vm.tiktok.com) must be resolved by the caller first. */
export async function addPart(
  userId: string,
  seriesId: string,
  input: PartInput,
  db: Db = getDb(),
): Promise<Part> {
  const url = normalizePartUrl(input.url);
  if (!url.ok) throw url.error;
  if (url.value.needsResolve) {
    throw new SeriesError(
      "PART_URL_INVALID",
      "Open the TikTok link in your browser and paste the full video URL.",
    );
  }

  return db.transaction(async (tx) => {
    // Lock the series row so concurrent adds can't pick the same position.
    const [owned] = await tx
      .select({ id: series.id, isPublished: series.isPublished })
      .from(series)
      .where(and(eq(series.id, seriesId), eq(series.userId, userId)))
      .for("update");
    if (!owned) throw new SeriesError("SERIES_NOT_FOUND", "Series not found.");

    const [{ n } = { n: 0 }] = await tx
      .select({ n: count() })
      .from(parts)
      .where(eq(parts.seriesId, seriesId));
    if (!input.allowDuplicate) {
      const same = findDuplicatePart(await listParts(seriesId, tx), url.value.url);
      if (same) {
        throw new SeriesError(
          "PART_DUPLICATE",
          `This link is already part ${same.position} of this series.`,
        );
      }
    }
    const wanted = Number.isInteger(input.position) ? (input.position as number) : n + 1;
    const slot = Math.min(Math.max(wanted, 1), n + 1);
    if (slot <= n) {
      // Shift later parts down by one via negative positions so the unique index never clashes.
      await tx
        .update(parts)
        .set({ position: sql`-${parts.position} - 1` })
        .where(and(eq(parts.seriesId, seriesId), sql`${parts.position} >= ${slot}`));
      await tx
        .update(parts)
        .set({ position: sql`-${parts.position}` })
        .where(and(eq(parts.seriesId, seriesId), sql`${parts.position} < 0`));
    }
    const [row] = await tx
      .insert(parts)
      .values({
        seriesId,
        position: slot,
        platform: url.value.platform,
        url: url.value.url,
        title: cleanPartTitle(input.title),
        thumbnailUrl: input.thumbnailUrl ?? null,
        thumbnailSource: input.thumbnailSource ?? "none",
      })
      .returning();
    if (!row) throw new Error("Insert returned no row");
    // New part on a published series: queue mail for confirmed followers (US-12).
    // Drafts never notify; the outbox is drained separately so adding a part never waits on mail.
    if (owned.isPublished) await enqueuePartAdded(tx, seriesId, row.id);
    return row;
  });
}

export async function updatePart(
  userId: string,
  partId: string,
  input: Partial<PartInput>,
  db: Db = getDb(),
): Promise<Part> {
  const patch: Partial<typeof parts.$inferInsert> = {};
  if (input.url !== undefined) {
    const url = normalizePartUrl(input.url);
    if (!url.ok) throw url.error;
    if (url.value.needsResolve) {
      throw new SeriesError(
        "PART_URL_INVALID",
        "Open the TikTok link in your browser and paste the full video URL.",
      );
    }
    patch.url = url.value.url;
    patch.platform = url.value.platform;
  }
  if (input.title !== undefined) patch.title = cleanPartTitle(input.title);
  if (input.thumbnailUrl !== undefined) patch.thumbnailUrl = input.thumbnailUrl;
  if (input.thumbnailSource !== undefined) patch.thumbnailSource = input.thumbnailSource;

  const owned = db
    .select({ id: series.id })
    .from(series)
    .where(and(eq(series.id, parts.seriesId), eq(series.userId, userId)));
  const [row] = await db
    .update(parts)
    .set(patch)
    .where(and(eq(parts.id, partId), sql`exists (${owned})`))
    .returning();
  if (!row) throw new SeriesError("PART_NOT_FOUND", "Part not found.");
  return row;
}

/** Deletes a part and re-packs later positions so they stay 1..n. */
export async function deletePart(userId: string, partId: string, db: Db = getDb()): Promise<void> {
  await db.transaction(async (tx) => {
    const [target] = await tx
      .select({ seriesId: parts.seriesId, position: parts.position })
      .from(parts)
      .innerJoin(series, eq(series.id, parts.seriesId))
      .where(and(eq(parts.id, partId), eq(series.userId, userId)));
    if (!target) throw new SeriesError("PART_NOT_FOUND", "Part not found.");

    await tx
      .select({ id: series.id })
      .from(series)
      .where(eq(series.id, target.seriesId))
      .for("update");
    await tx.delete(parts).where(eq(parts.id, partId));
    // Close the gap through negative positions: a direct "position - 1" can meet the next row's
    // old value first (depends on the table's row order) and trip the unique index.
    await tx
      .update(parts)
      .set({ position: sql`-${parts.position}` })
      .where(and(eq(parts.seriesId, target.seriesId), gt(parts.position, target.position)));
    await tx
      .update(parts)
      .set({ position: sql`-${parts.position} - 1` })
      .where(and(eq(parts.seriesId, target.seriesId), lt(parts.position, 0)));
  });
}

/** Persist a full new order. Moves through negative positions to avoid unique clashes. */
export async function reorderParts(
  userId: string,
  seriesId: string,
  orderedIds: readonly string[],
  db: Db = getDb(),
): Promise<Part[]> {
  return db.transaction(async (tx) => {
    const [owned] = await tx
      .select({ id: series.id })
      .from(series)
      .where(and(eq(series.id, seriesId), eq(series.userId, userId)))
      .for("update");
    if (!owned) throw new SeriesError("SERIES_NOT_FOUND", "Series not found.");

    const current = await listParts(seriesId, tx);
    const next = applyOrder(current, orderedIds);

    await tx
      .update(parts)
      .set({ position: sql`-${parts.position}` })
      .where(eq(parts.seriesId, seriesId));
    for (const part of next) {
      await tx.update(parts).set({ position: part.position }).where(eq(parts.id, part.id));
    }
    return listParts(seriesId, tx);
  });
}

/* --------------------------------- publish --------------------------------- */

export async function publishSeries(
  userId: string,
  seriesId: string,
  db: Db = getDb(),
): Promise<Series> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ s: series, handle: users.handle, suspendedAt: users.suspendedAt })
      .from(series)
      .innerJoin(users, eq(users.id, series.userId))
      .where(and(eq(series.id, seriesId), eq(series.userId, userId)))
      .for("update", { of: series });
    if (!row) throw new SeriesError("SERIES_NOT_FOUND", "Series not found.");
    if (row.suspendedAt) {
      throw new SeriesError("ACCOUNT_SUSPENDED", "This account has been suspended.");
    }
    if (row.s.hiddenAt) {
      throw new SeriesError("SERIES_HIDDEN", "This series was hidden after a report.");
    }

    const [{ n } = { n: 0 }] = await tx
      .select({ n: count() })
      .from(parts)
      .where(eq(parts.seriesId, seriesId));
    const problem = checkPublishable({ ownerHandle: row.handle, slug: row.s.slug, partCount: n });
    if (problem) throw problem;
    if (row.s.isPublished) return row.s;

    const [updated] = await tx
      .update(series)
      .set({ isPublished: true, publishedAt: row.s.publishedAt ?? new Date() })
      .where(eq(series.id, seriesId))
      .returning();
    if (!updated) throw new Error("Update returned no row");
    return updated;
  });
}

export async function unpublishSeries(
  userId: string,
  seriesId: string,
  db: Db = getDb(),
): Promise<Series> {
  const [row] = await db
    .update(series)
    .set({ isPublished: false })
    .where(and(eq(series.id, seriesId), eq(series.userId, userId)))
    .returning();
  if (!row) throw new SeriesError("SERIES_NOT_FOUND", "Series not found.");
  return row;
}

/* ----------------------------- public (read) -------------------------------- */

/** Only published series are ever returned; drafts yield null (404 upstream). */
export async function getPublishedSeries(handle: string, slug: string, db: Db = getDb()) {
  const [row] = await db
    .select({ series: series, ownerHandle: users.handle, ownerVerifiedAt: users.verifiedAt })
    .from(series)
    .innerJoin(users, eq(users.id, series.userId))
    .where(
      and(
        eq(users.handle, handle.toLowerCase()),
        eq(series.slug, slug),
        eq(series.isPublished, true),
        isNull(series.hiddenAt),
        isNull(users.suspendedAt),
      ),
    )
    .limit(1);
  if (!row) return null;
  return {
    ...row.series,
    ownerHandle: row.ownerHandle ?? handle.toLowerCase(),
    ownerVerified: Boolean(row.ownerVerifiedAt),
    parts: await listParts(row.series.id, db),
  };
}

export async function resolveShortCode(code: string, db: Db = getDb()) {
  const [row] = await db
    .select({ slug: series.slug, handle: users.handle })
    .from(series)
    .innerJoin(users, eq(users.id, series.userId))
    .where(
      and(
        eq(series.shortCode, code),
        eq(series.isPublished, true),
        isNull(series.hiddenAt),
        isNull(users.suspendedAt),
        ne(users.handle, ""),
      ),
    )
    .limit(1);
  return row?.handle ? { handle: row.handle, slug: row.slug } : null;
}

/* ---------------------------------- users ---------------------------------- */

export async function getUserHandle(userId: string, db: Db = getDb()): Promise<string | null> {
  const [row] = await db
    .select({ handle: users.handle })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row?.handle ?? null;
}

/** Series with a part count, newest first, for the dashboard list. */
export async function listOwnedSeriesWithCounts(userId: string, db: Db = getDb()) {
  return db
    .select({
      id: series.id,
      title: series.title,
      slug: series.slug,
      isPublished: series.isPublished,
      updatedAt: series.updatedAt,
      partCount: count(parts.id),
    })
    .from(series)
    .leftJoin(parts, eq(parts.seriesId, series.id))
    .where(eq(series.userId, userId))
    .groupBy(series.id)
    .orderBy(sql`${series.createdAt} desc`);
}

/* ------------------------------ public profile ------------------------------ */

/** Published series for a handle, or null when the handle doesn't exist. */
export async function getPublicProfile(handle: string, db: Db = getDb()) {
  const [user] = await db
    .select({
      id: users.id,
      handle: users.handle,
      name: users.name,
      bio: users.bio,
      verifiedAt: users.verifiedAt,
    })
    .from(users)
    .where(and(eq(users.handle, handle.toLowerCase()), isNull(users.suspendedAt)))
    .limit(1);
  if (!user?.handle) return null;
  const list = await db
    .select({
      id: series.id,
      slug: series.slug,
      title: series.title,
      coverUrl: series.coverUrl,
      partCount: count(parts.id),
    })
    .from(series)
    .leftJoin(parts, eq(parts.seriesId, series.id))
    .where(and(eq(series.userId, user.id), eq(series.isPublished, true), isNull(series.hiddenAt)))
    .groupBy(series.id)
    .orderBy(sql`${series.publishedAt} desc`);
  return {
    handle: user.handle,
    name: user.name,
    bio: user.bio,
    verified: Boolean(user.verifiedAt),
    series: list,
  };
}

/** Outbound URL for a part, only when its series is published. */
export async function getPartRedirect(partId: string, db: Db = getDb()) {
  const [row] = await db
    .select({ url: parts.url, id: parts.id, seriesId: parts.seriesId })
    .from(parts)
    .innerJoin(series, eq(series.id, parts.seriesId))
    .innerJoin(users, eq(users.id, series.userId))
    .where(
      and(
        eq(parts.id, partId),
        eq(series.isPublished, true),
        isNull(series.hiddenAt),
        isNull(users.suspendedAt),
      ),
    )
    .limit(1);
  return row ?? null;
}

/** Public URLs for the sitemap: visible series and handles that have at least one. */
export async function listSitemapEntries(limit = 5000, db: Db = getDb()) {
  const rows = await db
    .select({
      handle: users.handle,
      slug: series.slug,
      updatedAt: series.updatedAt,
    })
    .from(series)
    .innerJoin(users, eq(users.id, series.userId))
    .where(
      and(
        eq(series.isPublished, true),
        isNull(series.hiddenAt),
        isNull(users.suspendedAt),
        ne(users.handle, ""),
      ),
    )
    .orderBy(sql`${series.updatedAt} desc`)
    .limit(limit);
  return rows.flatMap((r) =>
    r.handle ? [{ handle: r.handle, slug: r.slug, updatedAt: r.updatedAt }] : [],
  );
}
