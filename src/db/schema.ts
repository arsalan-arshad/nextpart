import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Data model, see docs/ARCHITECTURE.md §3.
 * Emails and handles are stored lowercased (enforced in the domain layer and
 * by the unique indexes below). Timestamps are timestamptz.
 */

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ------------------------------ users + Auth.js ----------------------------- */

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    emailVerified: timestamp("email_verified", { withTimezone: true }),
    name: text("name"),
    image: text("image"),
    handle: text("handle"),
    bio: text("bio"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("users_handle_unique")
      .on(t.handle)
      .where(sql`${t.handle} is not null`),
  ],
);

export const accounts = pgTable(
  "accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

/* ---------------------------------- series ---------------------------------- */

export const series = pgTable(
  "series",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    coverUrl: text("cover_url"),
    isPublished: boolean("is_published").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    shortCode: text("short_code").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("series_user_slug_unique").on(t.userId, t.slug),
    index("series_user_created_idx").on(t.userId, t.createdAt.desc()),
  ],
);

/* ----------------------------------- parts ---------------------------------- */

export const parts = pgTable(
  "parts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    /** 1-based, contiguous per series (re-packed by the repository). */
    position: integer("position").notNull(),
    /** instagram | tiktok | youtube | other */
    platform: text("platform").notNull(),
    url: text("url").notNull(),
    title: text("title"),
    thumbnailUrl: text("thumbnail_url"),
    /** oembed | og | upload | url | none */
    thumbnailSource: text("thumbnail_source").notNull().default("none"),
    oembedCachedAt: timestamp("oembed_cached_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // Reordering moves rows to temporary negative positions first (see repository).
    unique("parts_series_position_unique").on(t.seriesId, t.position),
  ],
);

/* ---------------------------------- follows --------------------------------- */

export const follows = pgTable(
  "follows",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    /** SHA-256 hex of the raw token; the raw token only ever lives in an email link. */
    confirmTokenHash: text("confirm_token_hash").notNull().unique(),
    unsubscribeTokenHash: text("unsubscribe_token_hash").notNull().unique(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [unique("follows_series_email_unique").on(t.seriesId, t.email)],
);

/* ------------------------------ analytics_events ----------------------------- */

/** Privacy by design: no IP, no email, no user agent. */
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    partId: uuid("part_id").references(() => parts.id, { onDelete: "set null" }),
    /** page_view | part_click */
    eventType: text("event_type").notNull(),
    visitorId: uuid("visitor_id").notNull(),
    referrer: text("referrer"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("analytics_series_type_time_idx").on(t.seriesId, t.eventType, t.occurredAt),
    index("analytics_series_visitor_idx").on(t.seriesId, t.visitorId, t.eventType, t.occurredAt),
    index("analytics_part_idx").on(t.partId),
  ],
);

/* ------------------------------- email_outbox ------------------------------- */

export const emailOutbox = pgTable(
  "email_outbox",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** follow_confirm | part_added */
    kind: text("kind").notNull(),
    toEmail: text("to_email").notNull(),
    payload: jsonb("payload").notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
  },
  (t) => [index("email_outbox_due_idx").on(t.sentAt, t.scheduledAt)],
);

export type User = typeof users.$inferSelect;
export type Series = typeof series.$inferSelect;
export type NewSeries = typeof series.$inferInsert;
export type Part = typeof parts.$inferSelect;
export type NewPart = typeof parts.$inferInsert;
export type Follow = typeof follows.$inferSelect;
