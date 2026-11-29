export const RANGE_DAYS = [7, 30, 90] as const;
export const DEFAULT_RANGE_DAYS = 30;

export interface DateRange {
  days: number;
  /** Inclusive start. */
  from: Date;
  /** Exclusive end (the moment of the request). */
  to: Date;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Parse a `?days=` value; anything unsupported falls back to the default (30). */
export function parseRangeDays(value: string | string[] | undefined | null): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = raw ? Number(raw) : NaN;
  return (RANGE_DAYS as readonly number[]).includes(n) ? n : DEFAULT_RANGE_DAYS;
}

/** The last `days` days up to `now` (a rolling window, not calendar-aligned). */
export function rangeFromDays(days: number, now: Date): DateRange {
  return { days, from: new Date(now.getTime() - days * DAY_MS), to: now };
}
