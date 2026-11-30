/** How long before another sign-in email can be requested for the same address. */
export const RESEND_COOLDOWN_SECONDS = 180;

/** Seconds left on the cooldown, 0 when it is over or no time was recorded. */
export function cooldownRemaining(sentAtMs: number | null, nowMs: number): number {
  if (sentAtMs === null || !Number.isFinite(sentAtMs)) return 0;
  const left = Math.ceil((sentAtMs + RESEND_COOLDOWN_SECONDS * 1000 - nowMs) / 1000);
  return Math.min(RESEND_COOLDOWN_SECONDS, Math.max(0, left));
}

/** "2:05" style label for a countdown. */
export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
