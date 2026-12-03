/** The part of this series that already uses the same (normalized) video link, if any. */
export function findDuplicatePart<T extends { url: string; position: number }>(
  existing: readonly T[],
  normalizedUrl: string,
): T | undefined {
  return existing.find((p) => p.url === normalizedUrl);
}
