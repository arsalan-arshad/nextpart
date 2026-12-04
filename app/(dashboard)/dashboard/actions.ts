"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { randomInt } from "node:crypto";
import { generateVerifyCode, normalizeProfileUrl } from "@/src/modules/verification";
import { fetchPreview } from "@/src/modules/oembed";
import { looksLikeImageUrl, normalizePartUrl, SeriesError, suggestSlug } from "@/src/modules/series";
import { auth } from "@/src/server/auth";
import { getEnv } from "@/src/server/env";
import * as repo from "@/src/server/series-repository";
import { rateLimit } from "@/src/server/rate-limit";
import { cacheThumbnail, isOwnStorageUrl } from "@/src/server/thumb-cache";
import { after } from "next/server";
import { releaseImages } from "@/src/server/thumb-cleanup";
import * as verification from "@/src/server/verification-repository";

export interface FormState {
  error?: string;
  ok?: boolean;
  /** The link is already a part of this series, so the form offers an Add anyway button. */
  duplicate?: boolean;
}

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

function message(error: unknown): string {
  if (error instanceof SeriesError) return error.message;
  console.error(error);
  return "Something went wrong. Try again.";
}

const text = (max: number) => z.string().trim().max(max);
const optionalHttpsUrl = z
  .string()
  .trim()
  .max(2000)
  .transform((v) => v || null)
  .refine((v) => v === null || /^https:\/\//i.test(v), "Use a full https:// link.")
  .refine((v) => {
    if (v === null) return true;
    try {
      new URL(v);
      return true;
    } catch {
      return false;
    }
  }, "That doesn't look like a link.");

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

/* ---------------------------------- handle ---------------------------------- */

export async function setHandleAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  try {
    await repo.setHandle(userId, String(formData.get("handle") ?? ""));
  } catch (error) {
    return { error: message(error) };
  }
  revalidatePath("/dashboard", "layout");
  // First claim: the claim card disappears, so confirm on the dashboard itself.
  if (formData.get("first") === "1") redirect("/dashboard?handle=claimed");
  return { ok: true };
}

/* ---------------------------------- series ---------------------------------- */

const seriesFields = z.object({
  title: text(120).min(1, "Give the series a title."),
  slug: text(60),
  description: text(1000).transform((v) => v || null),
  coverUrl: optionalHttpsUrl.refine(
    (v) => v === null || looksLikeImageUrl(v),
    "That link is a post page, not an image. Leave it empty to use the first part's thumbnail.",
  ),
});

export async function createSeriesAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const parsed = seriesFields.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  let id: string;
  try {
    const created = await repo.createSeries(userId, {
      ...parsed.data,
      slug: parsed.data.slug || suggestSlug(parsed.data.title),
    });
    id = created.id;
  } catch (error) {
    return { error: message(error) };
  }
  redirect(`/dashboard/series/${id}`);
}

export async function updateSeriesAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const id = z.uuid().safeParse(formData.get("id"));
  // The slug input is disabled once a series is published, so the browser doesn't send it.
  const parsed = seriesFields.partial({ slug: true }).safeParse(Object.fromEntries(formData));
  if (!id.success) return { error: "Series not found." };
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  try {
    const current = await repo.getOwnedSeries(userId, id.data);
    await repo.updateSeries(userId, id.data, {
      title: parsed.data.title,
      description: parsed.data.description,
      coverUrl: parsed.data.coverUrl,
      // Published slugs are frozen; the form disables the field, so ignore it there.
      slug: current?.publishedAt ? undefined : parsed.data.slug || undefined,
    });
    if (current && current.coverUrl !== parsed.data.coverUrl) await releaseImages([current.coverUrl]);
  } catch (error) {
    return { error: message(error) };
  }
  revalidatePath(`/dashboard/series/${id.data}`);
  return { ok: true };
}

/* ------------------------- button actions (redirect with flash) ------------------------- */

function back(id: string, error?: string): never {
  revalidatePath(`/dashboard/series/${id}`);
  redirect(`/dashboard/series/${id}${error ? `?error=${encodeURIComponent(error)}` : ""}`);
}

const idField = z.uuid();

export async function publishAction(formData: FormData): Promise<void> {
  const userId = await requireUserId();
  const id = idField.parse(formData.get("id"));
  try {
    await repo.publishSeries(userId, id);
  } catch (error) {
    back(id, message(error));
  }
  back(id);
}

export async function unpublishAction(formData: FormData): Promise<void> {
  const userId = await requireUserId();
  const id = idField.parse(formData.get("id"));
  try {
    await repo.unpublishSeries(userId, id);
  } catch (error) {
    back(id, message(error));
  }
  back(id);
}

export async function deleteSeriesAction(formData: FormData): Promise<void> {
  const userId = await requireUserId();
  const id = idField.parse(formData.get("id"));
  let images: Array<string | null> = [];
  try {
    const owned = await repo.getOwnedSeries(userId, id);
    if (owned) images = [owned.coverUrl, ...(await repo.listParts(id)).map((p) => p.thumbnailUrl)];
    await repo.deleteSeries(userId, id);
  } catch (error) {
    back(id, message(error));
  }
  // Storage clean-up (R2 delete + cache purge) can take seconds; do it after the response.
  after(() => releaseImages(images));
  redirect("/dashboard");
}

/* ----------------------------------- parts ----------------------------------- */

const partFields = z.object({
  seriesId: z.uuid(),
  url: text(2000).min(1, "Paste a video link."),
  title: text(200),
  thumbnailUrl: optionalHttpsUrl,
  thumbnailSource: z.enum(["oembed", "og", "url", "upload", "none"]).catch("none"),
  // Empty means "at the end".
  position: z.coerce.number().int().min(1).max(500).optional().catch(undefined),
  // Sent by the Add anyway button only.
  allowDuplicate: z.literal("1").optional().catch(undefined),
});

export async function addPartAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const parsed = partFields.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  // Creators often press "Add part" without "Preview": fetch the preview here so title and cover
  // are still filled in when the platform shares them.
  let title = d.title;
  let coverUrl = d.thumbnailUrl;
  let coverSource = d.thumbnailSource;
  if (!title || !coverUrl) {
    const checked = normalizePartUrl(d.url);
    // Instagram and TikTok no longer share a title or cover, so there is nothing to fetch for them.
    if (checked.ok && checked.value.platform === "youtube") {
      const preview = await fetchPreview(checked.value.platform, checked.value.url, {
        fetch,
        instagramToken: getEnv().INSTAGRAM_OEMBED_TOKEN,
      });
      if (preview.status === "fetched") {
        title ||= preview.title ?? "";
        if (!coverUrl && preview.thumbnailUrl) {
          coverUrl = preview.thumbnailUrl;
          coverSource = "oembed";
        }
      }
    }
  }
  if (!title) {
    return {
      error:
        "Add a title for this part. The platform didn't share one for this link, so type it in the Title box.",
    };
  }
  const thumbnailUrl = await cacheThumbnail(coverUrl);
  try {
    await repo.addPart(userId, d.seriesId, {
      url: d.url,
      title,
      thumbnailUrl,
      position: d.position,
      allowDuplicate: d.allowDuplicate === "1",
      // A cover is "fetched" only if the preview supplied it; a hand-pasted one is "url".
      thumbnailSource: thumbnailUrl
        ? coverSource === "upload" && !isOwnStorageUrl(thumbnailUrl)
          ? "url"
          : coverSource === "none"
            ? "url"
            : coverSource
        : "none",
    });
  } catch (error) {
    return {
      error: message(error),
      ...(error instanceof SeriesError && error.code === "PART_DUPLICATE"
        ? { duplicate: true }
        : {}),
    };
  }
  revalidatePath(`/dashboard/series/${d.seriesId}`);
  return { ok: true };
}

const partEdit = z.object({
  seriesId: z.uuid(),
  partId: z.uuid(),
  title: text(200).min(1, "A part needs a title."),
  thumbnailUrl: optionalHttpsUrl,
  thumbnailSource: z.enum(["upload", "url"]).catch("url"),
});

export async function updatePartAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const parsed = partEdit.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  try {
    const existing = (await repo.listParts(d.seriesId)).find((p) => p.id === d.partId);
    // Keep "fetched" provenance when the cover link wasn't touched.
    const unchanged = existing && existing.thumbnailUrl === d.thumbnailUrl;
    const thumbnailUrl = unchanged ? d.thumbnailUrl : await cacheThumbnail(d.thumbnailUrl);
    await repo.updatePart(userId, d.partId, {
      title: d.title,
      thumbnailUrl,
      ...(unchanged
        ? {}
        : {
            thumbnailSource: !d.thumbnailUrl
              ? "none"
              : d.thumbnailSource === "upload" && isOwnStorageUrl(d.thumbnailUrl)
                ? "upload"
                : "url",
          }),
    });
    if (existing && !unchanged) await releaseImages([existing.thumbnailUrl]);
  } catch (error) {
    return { error: message(error) };
  }
  revalidatePath(`/dashboard/series/${d.seriesId}`);
  return { ok: true };
}

export async function deletePartAction(formData: FormData): Promise<void> {
  const userId = await requireUserId();
  const seriesId = idField.parse(formData.get("seriesId"));
  let image: string | null = null;
  try {
    const partId = idField.parse(formData.get("partId"));
    image = (await repo.listParts(seriesId)).find((p) => p.id === partId)?.thumbnailUrl ?? null;
    await repo.deletePart(userId, partId);
  } catch (error) {
    back(seriesId, message(error));
  }
  after(() => releaseImages([image]));
  back(seriesId);
}

export async function movePartAction(formData: FormData): Promise<void> {
  const userId = await requireUserId();
  const seriesId = idField.parse(formData.get("seriesId"));
  const partId = idField.parse(formData.get("partId"));
  const direction = formData.get("direction") === "up" ? -1 : 1;
  try {
    const parts = await repo.listParts(seriesId);
    const ids = parts.map((p) => p.id);
    const from = ids.indexOf(partId);
    const to = from + direction;
    if (from >= 0 && to >= 0 && to < ids.length) {
      [ids[from], ids[to]] = [ids[to]!, ids[from]!];
      await repo.reorderParts(userId, seriesId, ids);
    }
  } catch (error) {
    back(seriesId, message(error));
  }
  back(seriesId);
}

/* ------------------------------- verification ------------------------------- */

export async function requestVerificationAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const userId = await requireUserId();
  const link = normalizeProfileUrl(String(formData.get("profileUrl") ?? ""));
  if (!link) {
    return {
      error:
        "Paste the link to your profile page on Instagram, TikTok or YouTube, not to a single post.",
    };
  }
  if (!rateLimit(`verify:${userId}`, 5, 60 * 60 * 1000)) {
    return { error: "Too many requests. Try again in an hour." };
  }
  try {
    const state = await verification.getVerificationState(userId);
    if (state.verifiedAt) return { error: "You are already verified." };
    if (state.pending) return { error: "You already have a request waiting for review." };
    await verification.createVerificationRequest({
      userId,
      platform: link.platform,
      profileUrl: link.url,
      code: generateVerifyCode((n) => randomInt(n)),
    });
  } catch (error) {
    return { error: message(error) };
  }
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function cancelVerificationAction(): Promise<void> {
  const userId = await requireUserId();
  await verification.cancelVerificationRequest(userId);
  revalidatePath("/dashboard");
}
