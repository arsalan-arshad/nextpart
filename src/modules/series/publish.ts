import { SeriesError } from "./errors";

export interface PublishInput {
  ownerHandle: string | null;
  slug: string | null;
  partCount: number;
}

/** US-06: publish needs a handle, a slug and at least one part. Returns null when OK. */
export function checkPublishable(input: PublishInput): SeriesError | null {
  if (!input.ownerHandle) {
    return new SeriesError("PUBLISH_NEEDS_HANDLE", "Choose your handle before publishing.");
  }
  if (!input.slug) {
    return new SeriesError("PUBLISH_NEEDS_SLUG", "Set a slug before publishing.");
  }
  if (input.partCount < 1) {
    return new SeriesError("PUBLISH_NEEDS_PART", "Add at least one part before publishing.");
  }
  return null;
}
