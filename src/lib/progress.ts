/** Viewer progress, stored in localStorage only (docs/ARCHITECTURE.md §6). */
export interface Progress {
  partId: string;
  position: number;
  updatedAt: string;
}

export function progressKey(seriesId: string): string {
  return `nextpart:progress:${seriesId}`;
}

export function serializeProgress(partId: string, position: number, now = new Date()): string {
  const value: Progress = { partId, position, updatedAt: now.toISOString() };
  return JSON.stringify(value);
}

/** Tolerant parse: anything malformed is treated as "no progress". */
export function parseProgress(raw: string | null): Progress | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const o = v as Record<string, unknown>;
    if (
      typeof o.partId !== "string" ||
      !Number.isInteger(o.position) ||
      typeof o.updatedAt !== "string"
    )
      return null;
    return { partId: o.partId, position: o.position as number, updatedAt: o.updatedAt };
  } catch {
    return null;
  }
}

/** Progress only counts if its part still exists in this series. */
export function resolveContinue(
  progress: Progress | null,
  parts: readonly { id: string; position: number }[],
): { partId: string; position: number } | null {
  if (!progress) return null;
  const part = parts.find((p) => p.id === progress.partId);
  return part ? { partId: part.id, position: part.position } : null;
}

/**
 * What the banner should offer a returning viewer. Progress is the last part they opened, so the
 * useful thing is the part after it. After the last part there is nothing left to continue to.
 */
export function resolveNext(
  progress: Progress | null,
  parts: readonly { id: string; position: number }[],
): { kind: "next"; partId: string; position: number } | { kind: "caught-up"; position: number } | null {
  const current = resolveContinue(progress, parts);
  if (!current) return null;
  const next = [...parts]
    .filter((p) => p.position > current.position)
    .sort((a, b) => a.position - b.position)[0];
  return next
    ? { kind: "next", partId: next.id, position: next.position }
    : { kind: "caught-up", position: current.position };
}
