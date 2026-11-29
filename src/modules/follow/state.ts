/** Follow lifecycle: pending (unconfirmed) → confirmed → unsubscribed. Pure, no I/O. */
export interface FollowTimestamps {
  confirmedAt: Date | null;
  unsubscribedAt: Date | null;
}

export type FollowState = "pending" | "confirmed" | "unsubscribed";

export function followState(row: FollowTimestamps): FollowState {
  if (row.unsubscribedAt) return "unsubscribed";
  return row.confirmedAt ? "confirmed" : "pending";
}

export type SubscribeAction = "create" | "resend_confirm" | "resubscribe" | "noop";

/** What to do when someone submits the follow form. `null` = no existing row. */
export function subscribeAction(state: FollowState | null): SubscribeAction {
  switch (state) {
    case null:
      return "create";
    case "pending":
      return "resend_confirm";
    case "unsubscribed":
      return "resubscribe"; // needs a fresh confirmation: consent is not reused
    case "confirmed":
      return "noop";
  }
}

/** Only confirmed, still-subscribed followers ever receive "new part" mail. */
export function shouldNotifyNewPart(row: FollowTimestamps): boolean {
  return followState(row) === "confirmed";
}

/** A confirm link works only for a pending follow. */
export function canConfirm(row: FollowTimestamps): boolean {
  return followState(row) === "pending";
}
