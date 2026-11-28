import { SeriesError } from "./errors";

export const HANDLE_MIN = 3;
export const HANDLE_MAX = 30;

/** US-02 reserved words, plus a few that would collide with routes or look official. */
export const RESERVED_HANDLES: ReadonlySet<string> = new Set([
  "admin",
  "api",
  "s",
  "u",
  "login",
  "dashboard",
  "privacy",
  "terms",
  "nextpart",
  "np",
  "static",
  "auth",
]);

const HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9._]*[a-z0-9])?$/;

export type HandleCheck = { ok: true; handle: string } | { ok: false; error: SeriesError };

/** Lowercase and trim. A leading "@" is rejected (not stripped) to keep the rule explicit. */
export function normalizeHandle(input: string): string {
  return input.trim().toLowerCase();
}

export function validateHandle(input: string): HandleCheck {
  const handle = normalizeHandle(input);
  if (handle.startsWith("@")) {
    return fail("HANDLE_INVALID", "Enter your handle without the @.");
  }
  if (handle.length < HANDLE_MIN || handle.length > HANDLE_MAX) {
    return fail("HANDLE_INVALID", `Handles are ${HANDLE_MIN}–${HANDLE_MAX} characters.`);
  }
  if (!HANDLE_PATTERN.test(handle)) {
    return fail(
      "HANDLE_INVALID",
      "Use lowercase letters, numbers, dots and underscores, starting and ending with a letter or number.",
    );
  }
  if (RESERVED_HANDLES.has(handle)) {
    return fail("HANDLE_RESERVED", "That handle is reserved. Try another.");
  }
  return { ok: true, handle };
}

function fail(code: ConstructorParameters<typeof SeriesError>[0], message: string): HandleCheck {
  return { ok: false, error: new SeriesError(code, message) };
}
