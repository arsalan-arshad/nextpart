/** Stable error codes for domain failures (AGENTS.md §5). */
export type SeriesErrorCode =
  | "HANDLE_INVALID"
  | "HANDLE_RESERVED"
  | "HANDLE_TAKEN"
  | "SLUG_INVALID"
  | "SLUG_TAKEN"
  | "PART_URL_INVALID"
  | "PART_URL_HOST_NOT_ALLOWED"
  | "PART_DUPLICATE"
  | "SERIES_NOT_FOUND"
  | "PART_NOT_FOUND"
  | "PUBLISH_NEEDS_HANDLE"
  | "PUBLISH_NEEDS_SLUG"
  | "PUBLISH_NEEDS_PART"
  | "SERIES_HIDDEN"
  | "ACCOUNT_SUSPENDED"
  | "REORDER_MISMATCH"
  | "SHORT_CODE_EXHAUSTED";

export class SeriesError extends Error {
  constructor(
    readonly code: SeriesErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "SeriesError";
  }
}
