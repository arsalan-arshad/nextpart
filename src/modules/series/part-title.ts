/**
 * Parts are numbered by their position, and every screen already prints "Part N" in front of the
 * title. A title that starts with its own "Part 1: " therefore shows up as "Part 1: Part 1: Demo".
 * Only a leading "Part N" that is a label counts: it must be followed by a separator or end the
 * title, so "Part 2 of my life" and "Part 1-2 recap" are left alone.
 */
const LEADING_LABEL = /^\s*part\s*#?\d+\s*(?:[:.)\-–—](?!\s*\d)\s*|$)/i;

/** The title without a leading "Part N" label, or null when nothing else is left. */
export function cleanPartTitle(title: string | null | undefined): string | null {
  const trimmed = (title ?? "").trim();
  if (!trimmed) return null;
  const stripped = trimmed.replace(LEADING_LABEL, "").trim();
  return stripped || null;
}

/** What to print for a part: "Part 3" or "Part 3: Title". */
export function partLabel(position: number, title: string | null | undefined): string {
  const clean = cleanPartTitle(title);
  return clean ? `Part ${position}: ${clean}` : `Part ${position}`;
}
