/** Viewer progress, stored in localStorage only (docs/ARCHITECTURE.md §6). */
export interface Progress {
  /** The part opened last. */
  partId: string;
  position: number;
  updatedAt: string;
  /** Every part opened on this device, so a part added or moved to the front is not skipped. */
  watched?: string[];
  /**
   * Set when upgrading a value saved before `watched` existed: parts up to this position count as
   * watched, because the old value only ever said "the last part opened".
   */
  through?: number;
}

const MAX_WATCHED = 500;

export function progressKey(seriesId: string): string {
  return `nextpart:progress:${seriesId}`;
}

export function serializeProgress(
  partId: string,
  position: number,
  now = new Date(),
  previous: Progress | null = null,
): string {
  const watched = [...(previous?.watched ?? []).filter((id) => id !== partId), partId].slice(
    -MAX_WATCHED,
  );
  const value: Progress = { partId, position, updatedAt: now.toISOString(), watched };
  const through = previous
    ? (previous.through ?? (previous.watched ? undefined : previous.position))
    : undefined;
  if (through !== undefined) value.through = through;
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
    const progress: Progress = {
      partId: o.partId,
      position: o.position as number,
      updatedAt: o.updatedAt,
    };
    if (Array.isArray(o.watched)) {
      progress.watched = o.watched.filter((id): id is string => typeof id === "string");
    }
    if (typeof o.through === "number" && Number.isInteger(o.through)) progress.through = o.through;
    return progress;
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
 * What the banner should offer a returning viewer: the first part, in series order, that they have
 * not opened. A value saved before `watched` existed only knows the last part opened, so it counts
 * every part up to that one as watched. When nothing is left, the viewer is caught up.
 */
export function resolveNext(
  progress: Progress | null,
  parts: readonly { id: string; position: number }[],
):
  | { kind: "next"; partId: string; position: number }
  | { kind: "caught-up"; position: number }
  | null {
  const current = resolveContinue(progress, parts);
  if (!progress || !current) return null;
  const ids = new Set(progress.watched ?? []);
  ids.add(current.partId);
  const through = progress.watched ? progress.through : (progress.through ?? current.position);
  const sorted = [...parts].sort((a, b) => a.position - b.position);
  const next = sorted.find(
    (p) => !ids.has(p.id) && (through === undefined || p.position > through),
  );
  return next
    ? { kind: "next", partId: next.id, position: next.position }
    : { kind: "caught-up", position: sorted[sorted.length - 1]!.position };
}
