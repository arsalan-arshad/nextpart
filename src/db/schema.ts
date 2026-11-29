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
    /** Set by an admin: the account and all its series are hidden from the public. */
    suspendedAt: timestamp("suspended_at", { withTimezone: true }),
    /** Set by an admin after checking the creator controls the linked social account. */
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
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
    /** Set by an admin after a report: hidden everywhere public (404). */
    hiddenAt: timestamp("hidden_at", { withTimezone: true }),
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
    /** short | qr | instagram | ... | direct (see modules/analytics/source) */
    source: text("source"),
    /** Approximate location from the CDN, never an IP address. */
    country: text("country"),
    city: text("city"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("analytics_series_type_time_idx").on(t.seriesId, t.eventType, t.occurredAt),
    index("analytics_series_visitor_idx").on(t.seriesId, t.visitorId, t.eventType, t.occurredAt),
    index("analytics_part_idx").on(t.partId),
  ],
);

/* -------------------------------- login_events -------------------------------- */

/** Admin-only record of each sign-in: when, and the approximate place (no IP address). */
export const loginEvents = pgTable(
  "login_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    country: text("country"),
    city: text("city"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("login_events_user_time_idx").on(t.userId, t.occurredAt)],
);

/* ------------------------------- image_uploads ------------------------------ */

/**
 * Images a creator uploaded from their device. Lets us delete an upload that was replaced before
 * it was saved, and sweep ones that were never saved. One row per stored file (files are named
 * by their content, so the same picture uploaded twice is one file).
 */
export const imageUploads = pgTable(
  "image_uploads",
  {
    key: text("key").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("image_uploads_time_idx").on(t.uploadedAt)],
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

/* -------------------------------- moderation -------------------------------- */

/** Public abuse reports. No IP address is stored; the contact email is optional. */
export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** series | profile */
    targetType: text("target_type").notNull(),
    seriesId: uuid("series_id").references(() => series.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    /** adult_sexual | illegal_or_harmful | spam_or_scam | other */
    reason: text("reason").notNull(),
    note: text("note"),
    contact: text("contact"),
    /** open | dismissed | actioned */
    status: text("status").notNull().default("open"),
    createdAt: createdAt(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [index("reports_status_created_idx").on(t.status, t.createdAt.desc())],
);

/** Append-only record of admin moderation actions. */
export const moderationLog = pgTable("moderation_log", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  action: text("action").notNull(),
  reportId: uuid("report_id"),
  seriesId: uuid("series_id"),
  userId: uuid("user_id"),
  createdAt: createdAt(),
});

/** Creator asks to be verified: puts `code` in a social bio, an admin checks it by hand. */
export const verificationRequests = pgTable(
  "verification_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** instagram | tiktok | youtube */
    platform: text("platform").notNull(),
    profileUrl: text("profile_url").notNull(),
    code: text("code").notNull(),
    /** pending | approved | rejected */
    status: text("status").notNull().default("pending"),
    createdAt: createdAt(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("verification_one_pending_per_user")
      .on(t.userId)
      .where(sql`${t.status} = 'pending'`),
  ],
);

/**
 * Admin password changed from the admin panel. Wins over ADMIN_PASSWORD_HASH only while
 * `envHashAtChange` still equals the env value, so setting a new hash in Railway resets it.
 */
export const adminSettings = pgTable("admin_settings", {
  id: text("id").primaryKey(),
  passwordHash: text("password_hash").notNull(),
  envHashAtChange: text("env_hash_at_change").notNull(),
  updatedAt: updatedAt(),
});
