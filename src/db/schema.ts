import { pgTable, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Placeholder table so migrations can run end to end in M0.
 * Real tables (users, series, parts, follows, analytics_events, email_outbox)
 * arrive in prompt 02 (see docs/ARCHITECTURE.md §3).
 */
export const health = pgTable("_health", {
  id: uuid("id").primaryKey().defaultRandom(),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
});
