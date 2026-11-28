import { SeriesError } from "./errors";

export const SLUG_MIN = 3;
export const SLUG_MAX = 60;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type SlugCheck = { ok: true; slug: string } | { ok: false; error: SeriesError };

/** Suggest a kebab-case slug from a title. May return "" or a too-short slug; validate before use. */
export function suggestSlug(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
}

export function validateSlug(input: string): SlugCheck {
  const slug = input.trim().toLowerCase();
  if (slug.length < SLUG_MIN || slug.length > SLUG_MAX) {
    return {
      ok: false,
      error: new SeriesError("SLUG_INVALID", `Slugs are ${SLUG_MIN}–${SLUG_MAX} characters.`),
    };
  }
  if (!SLUG_PATTERN.test(slug)) {
    return {
      ok: false,
      error: new SeriesError(
        "SLUG_INVALID",
        "Use lowercase letters, numbers and single hyphens (no leading or trailing hyphen).",
      ),
    };
  }
  return { ok: true, slug };
}
