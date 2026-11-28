import { SeriesError } from "./errors";

export interface Positioned {
  id: string;
  position: number;
}

/** Re-pack to 1..n preserving relative order (after a delete). */
export function repack<T extends Positioned>(parts: readonly T[]): T[] {
  return [...parts]
    .sort((a, b) => a.position - b.position)
    .map((part, index) => ({ ...part, position: index + 1 }));
}

/** Apply a full new ordering of ids. Must contain exactly the same ids, once each. */
export function applyOrder<T extends Positioned>(
  parts: readonly T[],
  orderedIds: readonly string[],
): T[] {
  const byId = new Map(parts.map((p) => [p.id, p]));
  if (orderedIds.length !== parts.length || new Set(orderedIds).size !== orderedIds.length) {
    throw new SeriesError("REORDER_MISMATCH", "The new order must list every part exactly once.");
  }
  return orderedIds.map((id, index) => {
    const part = byId.get(id);
    if (!part) throw new SeriesError("REORDER_MISMATCH", "The new order includes an unknown part.");
    return { ...part, position: index + 1 };
  });
}
