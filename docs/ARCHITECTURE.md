# NextPart architecture

Implementation source of truth for the MVP. Update this file when you change tables, routes, events or privacy behaviour.

## 1. System shape

One Next.js app on Railway, one Postgres instance, Resend for transactional email, optional S3-compatible storage (Cloudflare R2) for caching part thumbnails (copied on save so expiring CDN links cannot break pages).

```text
Viewer / Creator browser
        │
        ▼
Railway service  (Next.js App Router)
  proxy.ts     — host + /@handle rewrites, visitor cookie, basic rate signals
                 (Next.js 16 name for middleware; logic in src/lib/routing.ts)
  app/         — pages + route handlers
  src/server   — auth, db, mailer, storage adapters
  src/modules  — domain (no Next.js imports)
        │
        ├── Postgres (Railway plugin)
        ├── Resend
        └── R2 / S3 (optional)
```

There is no separate NestJS API and no Redis in the MVP. Use the database for rate-limit and mail-outbox state if you need it; in-memory rate limits are acceptable for a single Railway replica but must fail safe if you later scale to two (document that limitation in code comments).

## 2. Routing and hosts

Environment:

- `NEXT_PUBLIC_APP_URL` = `https://nextpart.arsalandev.studio` (canonical)
- `NEXT_PUBLIC_SHORT_URL` = `https://np.arsalandev.studio`

Both hostnames point at the same Railway service. `src/config/brand.ts` + env decide which host is which. Never hard-code the studio domain in modules.

### Proxy (middleware) rewrites

Next.js treats `@` folders as parallel routes, so public files live under `app/u/` and `app/s/`.

| Incoming | Internal |
|---|---|
| `nextpart…/@{handle}` | `/u/{handle}` |
| `nextpart…/@{handle}/{slug}` | `/u/{handle}/{slug}` |
| `np…/{code}` (not reserved) | `/s/{code}` |
| `np…/` | 302 to the canonical marketing page on the primary host |

Reserved paths that must **not** be treated as short codes: `s`, `u`, `api`, `login`, `auth`, `dashboard`, `privacy`, `terms`, `_next`, `favicon.ico`, `robots.txt`, `sitemap.xml`.

Canonicalise public series links to `https://nextpart.arsalandev.studio/@handle/slug` (www is not used). Short URLs are only for sharing; they 302, they do not render the series page (keeps OG tags and analytics on one origin).

### Pages

| Route (public URL or app path) | Auth | Purpose |
|---|---|---|
| `/` | public | Landing |
| `/privacy`, `/terms` | public | Legal |
| `/login` | public | Request magic link |
| `/auth/*` | public | Auth.js routes / verify UI if any |
| `/dashboard` | creator | List series |
| `/dashboard/series/new` | creator | Create series |
| `/dashboard/series/[id]` | creator | Edit series + parts + publish |
| `/dashboard/series/[id]/share` | creator | Links, QR, caption, sticker |
| `/dashboard/series/[id]/analytics` | creator | Funnel |
| `/@handle` → `/u/[handle]` | public | Simple list of that creator's published series |
| `/@handle/slug` → `/u/[handle]/[slug]` | public | Series page |
| `/s/[code]` | public | 302 to canonical series URL, or 404 |
| `/follow/confirm`, `/follow/unsubscribed` | public | Status pages after email links |

### API / route handlers and actions

Prefer server actions for dashboard mutations (CSRF-protected, Auth.js session). Use Route Handlers where a link, beacon or third party hits GET/POST without a session.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET/POST` | `/api/auth/[...nextauth]` | public | Auth.js |
| `GET` | `/api/r/:partId` | visitor cookie | **Tracked redirect** to the part URL; records `part_click` for published series. There is no `/api/t`: page views are recorded server-side when the page renders, clicks by this redirect |
| `POST` | `/api/series/:handle/:slug/follow` | public + rate limit | Start follow (double opt-in) |
| `GET` | `/api/follow/confirm?token=` | token | Confirm follow, then redirect to a status page |
| `GET` | `/api/follow/unsubscribe?token=` | token | Unsubscribe, then redirect |
| `POST` | `/api/dashboard/oembed` | creator | Preview a pasted URL (title/thumb); never required to save a part |

Dashboard create/update/reorder/publish go through server actions in `src/server/actions/`, not ad-hoc unauthenticated POST bodies.

## 3. Data model

Postgres. UUIDs primary keys (`gen_random_uuid()`). `created_at` / `updated_at` as `timestamptz`. Auth.js adapter tables (`accounts`, `sessions`, `verification_tokens`, and `users` if you let the adapter own that table) sit alongside the app tables. If Auth.js owns `users`, add handle and profile columns there or use a 1:1 `profiles` table. Preferred for this app: **extend the Auth.js `user` table** with the columns below, rather than two user records.

### `users`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid pk | Auth.js user id |
| `email` | text unique not null | Lowercased |
| `email_verified` | timestamptz | |
| `name` | text | Display name, optional |
| `image` | text | Avatar URL, optional |
| `handle` | text unique | Nullable until chosen; unique when set; see US-02 |
| `bio` | text | Optional, unused on landing in MVP ok |
| `created_at`, `updated_at` | timestamptz | |

Index: unique lowercased `handle` where not null.

### `series`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid pk | |
| `user_id` | uuid not null fk → users on delete cascade | |
| `slug` | text not null | Unique with `user_id`; kebab-case |
| `title` | text not null | |
| `description` | text | |
| `cover_url` | text | Optional series-level cover |
| `is_published` | boolean not null default false | |
| `published_at` | timestamptz | Set when first published |
| `short_code` | text unique not null | Unguessable-but-short; see below |
| `created_at`, `updated_at` | timestamptz | |

Indexes: unique `(user_id, slug)`, unique `short_code`, `(user_id, created_at desc)`.

`short_code`: 7–8 characters from a URL-safe alphabet without ambiguous chars (`abcdefghjkmnpqrstuvwxyz23456789`). Generate server-side, retry on collision. Not sequential. Not the slug.

### `parts`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid pk | |
| `series_id` | uuid not null fk → series on delete cascade | |
| `position` | integer not null | 1-based, unique per series |
| `platform` | text not null | `instagram` \| `tiktok` \| `youtube` \| `other` (`other` rejected at the app layer in MVP) |
| `url` | text not null | Canonical https URL the creator pasted (normalised) |
| `title` | text not null | Fetched or manual |
| `thumbnail_url` | text | |
| `thumbnail_source` | text | `oembed` \| `og` \| `upload` \| `url` \| `none` |
| `oembed_cached_at` | timestamptz | Nullable; do not store huge raw payloads if a few fields will do |
| `created_at`, `updated_at` | timestamptz | |

Indexes: unique `(series_id, position)`, `(series_id)`.

Do not store oEmbed HTML that pulls third-party scripts unless you later make a deliberate embed decision. MVP does not need `embed_html`.

### `follows`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid pk | |
| `series_id` | uuid not null fk → series on delete cascade | |
| `email` | text not null | Lowercased |
| `confirm_token_hash` | text unique | Hash of the confirm token (store only the hash) |
| `unsubscribe_token_hash` | text unique | Same |
| `confirmed_at` | timestamptz | Null until confirmed |
| `unsubscribed_at` | timestamptz | Null until unsubscribed |
| `created_at` | timestamptz | |

Unique `(series_id, email)`. Pending rows may be overwritten / re-tokened on a new submit after a cooldown. Never send "new part" mail unless `confirmed_at` is set and `unsubscribed_at` is null.

### `analytics_events`

| Column | Type | Rules |
|---|---|---|
| `id` | bigserial pk | High volume; no uuid needed |
| `series_id` | uuid not null fk → series on delete cascade | |
| `part_id` | uuid fk → parts on delete set null | Null for page views |
| `event_type` | text not null | `page_view` \| `part_click` |
| `visitor_id` | uuid not null | From first-party cookie, not PII |
| `referrer` | text | Optional, truncated (e.g. 200 chars), no query string |
| `source` | text | Where the visit came from: `short`, `qr` (our own `?src=` markers) or a site label such as `instagram`, `tiktok`, `direct` |
| `country`, `city` | text | Approximate place, looked up from the request IP and then discarded (bundled DB-IP Lite data; Cloudflare headers are used first when present). Page views only |
| `occurred_at` | timestamptz not null default now() | |

Indexes: `(series_id, event_type, occurred_at)`, `(series_id, visitor_id, event_type, occurred_at)` for daily page-view dedupe, `(part_id)` .

Do **not** add `ip`, `email`, or raw `user_agent` columns.

### `login_events`

Admin-only sign-in log: `user_id` (cascade), `country`, `city`, `occurred_at`. Written from the Auth.js `signIn` event; no IP address.

### `email_outbox` (keep mail reliable without a worker queue)

| Column | Type | Rules |
|---|---|---|
| `id` | uuid pk | |
| `kind` | text | `follow_confirm` \| `part_added` |
| `to_email` | text not null | |
| `payload` | jsonb not null | Series id, part id, token **only if you must** — prefer storing a follow id and looking up a freshly minted raw token only at send time for confirm mail |
| `scheduled_at` | timestamptz | |
| `sent_at` | timestamptz | |
| `attempts` | int default 0 | |
| `last_error` | text | |

In the MVP it is acceptable to send confirm mail inline in the request **and** write an outbox row for `part_added` fan-out, processed by a Route Handler / cron-like Railway cron hitting `/api/internal/send-outbox` with a secret header. Document the cron in `DEPLOY.md` when you add it. Do not block "add part" on mailing every follower.

## 4. Domain modules

- `src/modules/series` — handle/slug validation, short codes, publish rules, part reorder (pure functions + repo interface).
- `src/modules/oembed` — host allowlist, URL normalisation, YouTube oEmbed (with an `i.ytimg.com` fallback), optional Instagram oEmbed, OG fallback; TikTok's oEmbed returns no title or thumbnail, so TikTok parts are manual, mapping to `{ title, thumbnailUrl, platform }`.
- `src/modules/follow` — token generate/hash/verify, confirm/unsubscribe state machine, "who should be emailed for this part".
- `src/modules/analytics` — event types, daily page-view dedupe rule, funnel aggregation.

Repository implementations using Drizzle live in `src/server/`, not inside the domain package.

### URL allowlist (normalise before save)

Accept and canonicalise to `https`:

- Instagram: `instagram.com`, `www.instagram.com`, `reels.instagram.com`
- TikTok: `tiktok.com`, `www.tiktok.com`, `vm.tiktok.com` (resolve redirect once, server-side, then store the canonical allowed host — or reject `vm.` if resolve is too fragile; prefer resolve with a timeout and no other redirects)
- YouTube: `youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtu.be` (canonicalise to `https://www.youtube.com/watch?v=` or `/shorts/`)

Reject everything else (`other` is not user-selectable in the MVP). Strip tracking query params you do not need (`igshid`, `utm_*`, `fbclid`, `si`) but keep IDs required to play the video.

## 5. Tracking and analytics

**Visitor cookie:** `proxy.ts` sets a first-party `np_vid` cookie (UUID, `HttpOnly`, `Secure`, `SameSite=Lax`, 1-year, path `/`) if absent. This is not an account. It is not used to target ads.

**Page view:** the public series page (server) inserts at most one `page_view` per `(series_id, visitor_id, UTC date)`. Refreshing the same day does not add a row (or adds no extra count — implement as "insert if not exists that day"). Implemented as one `INSERT … SELECT … WHERE NOT EXISTS` statement under a per-(series, visitor) advisory lock, so concurrent loads cannot double count. It runs after the response (`after()`), and a failure is logged, never shown. `referrer` is stored as origin + path only.

**Part click (pick this and stick to it):** the watch button points at `GET /api/r/:partId`, which:

1. Checks the part exists and its series is published.
2. Inserts a `part_click` event (no daily dedupe — two clicks can count twice; also compute unique visitors in the funnel query). A recording failure or rate-limit hit is logged and the viewer is redirected anyway. Recording is limited per `np_vid` plus one coarse process-wide bucket (no IP addresses are used or stored).
3. 302s to the official `parts.url`.

Do not rely only on a client beacon; in-app browsers kill them. A non-JS fallback still works with this redirect.

**Funnel:** for a series, for unique `visitor_id`s who generated a `part_click` on part position N. Drop-off N → N+1 = `1 - (unique visitors who clicked N+1) / (unique visitors who clicked N)`, when the denominator is > 0. Also show raw unique clicks and raw click counts per part, plus page-view uniques for the selected date range (default last 30 days).

**QR scans:** no separate event in the MVP. If the short link is used, the eventual series page view is enough. Optional `referrer` may capture the short host.

**Creator visibility:** only the series owner, in the dashboard. No public counts on the series page in the MVP (avoids embarrassing zeros and privacy oddities).

**Retention:** raw events may be deleted after 90 days (a documented cron or a later task). Aggregates can be recomputed from remaining rows; if you add a daily rollup table later, put it in this document first.

## 6. Progress (viewer)

Key: `nextpart:progress:{seriesId}` in `localStorage`.

Value (JSON): `{ "partId": "<uuid>", "position": 3, "updatedAt": "<ISO UTC>" }`.

Set when the viewer clicks a part (client, at the same time they hit `/api/r/...`). Read on series page load to show "Continue from part N". No server copy. No sync. Clearing storage resets progress. This is described in the privacy page.

## 7. Follow and email

1. Viewer submits email on the series page.
2. Server upserts a `follows` row, mints a confirm token (32+ bytes random), stores only the hash, sends confirm email via Resend.
3. Viewer clicks confirm link → `confirmed_at` set, confirm token invalidated or left one-time.
4. An unsubscribe token is minted at confirm (or at first insert) and included in all later mail.
5. When a new part is **created** on a **published** series, enqueue `part_added` emails for confirmed, still-subscribed followers. Do not email on title/cover edits, reorders, or draft series.
6. From-address: `EMAIL_FROM` (e.g. `NextPart <noreply@arsalandev.studio>`), domain verified in Resend with SPF/DKIM.

Templates: short, plain, one CTA. Confirm, new-part, and "you have been unsubscribed" are the only templates in the MVP.

## 8. Privacy

- No viewer accounts. Progress is device-local.
- No raw IP addresses stored. If Railway or a WAF has IPs in access logs, that is hosting infrastructure, not product analytics; do not copy them into Postgres.
- Email is collected only when someone follows a series, used only to confirm and to notify about that series, never sold, never shared with other creators as a list.
- Creators see aggregate counts, not follower emails, in the MVP analytics views. The owner may see a follower count. Export/delete of a creator account should cascade (DB FKs) and is a launch checklist item, even if the first version is "email Arsalan".
- Legal pages must match this section. Default to a conservative GDPR-style policy (lawful basis: consent for follow email; legitimate interest is not used for marketing).

## 9. AuthZ

- A creator can only mutate their own series and parts.
- Unpublished series 404 for the public, including owners visiting the public URL while signed out (owners can preview from the dashboard).
- Internal cron/outbox routes require `INTERNAL_CRON_SECRET`.
- oEmbed preview requires a signed-in session and is rate-limited.

## 10. Folder / dependency rules

```text
src/modules/*   → may import only Node built-ins, zod, and other modules
src/db          → schema, relations, drizzle client types
src/server      → drizzle client, Auth.js, Resend, R2, actions, repos
src/config      → brand and feature flags from env
app/ + components/ → UI, may import server actions and brand, not raw SQL
```

No circular imports from modules into `app/`.

## Implementation notes (M1 data model)

- `parts (series_id, position)` is a plain unique constraint (drizzle-kit 0.31 has no deferrable support). Reordering moves rows through negative positions inside one transaction, with the series row locked.
- Auth.js sessions use the JWT strategy; the Drizzle adapter still stores users and magic-link verification tokens. `accounts` and `sessions` tables exist for adapter compatibility and future providers.
- Magic-link email goes through the `Mailer` port: Resend over HTTPS when `RESEND_API_KEY` and `EMAIL_FROM` are set, otherwise the link is logged to the server console (dev only; production env validation requires both).
- The slug is editable only until a series is first published, so published URLs stay stable.
- Part `platform` is limited to instagram, tiktok and youtube in the MVP; `vm.tiktok.com` links are flagged `needsResolve` and rejected by the repository until the oEmbed module resolves them.
- Follow tokens: SHA-256 hex of a 32-byte random token (`src/modules/follow/tokens.ts`).
- Repository integration tests run only when `TEST_DATABASE_URL` points at a migrated database.

### Dashboard notes (M1 part 2)

- Mutations are server actions in `app/(dashboard)/dashboard/actions.ts`; each re-checks the session and every repository call is scoped by `user_id` (cross-creator access is covered by integration tests).
- `POST /api/dashboard/oembed` is session-required and rate limited (20/min per user, in-memory per process). Official oEmbed only: YouTube without a token, Instagram only with `INSTAGRAM_OEMBED_TOKEN`, TikTok not fetched (it shares no title or cover). Add part also fetches the YouTube preview server-side when Preview wasn't pressed; 4 s timeout, failures never block saving a part.
- A title is required to add a part; the UI states whether the cover was fetched or entered by hand (`thumbnail_source`).
- Reordering uses up/down buttons (drag-and-drop is optional and not built). A new part goes at the end or, via the "Where does it go?" menu, at a chosen slot (later parts shift down in one transaction).
- Sign-in emails: after a send, "Resend the link" is disabled for 3 minutes (cookie `np_login_sent_at`, enforced on the server for the same address). Sign-in redirects straight to `/login/check`; Auth.js errors go to `/login`.

### Follow implementation notes (M3 part 1)

- Confirm tokens: random 32 bytes, SHA-256 hash stored, replaced with a random hash after use (single use). Unsubscribe tokens are stateless `followId.HMAC(AUTH_SECRET)` so every email can carry a working link without storing the raw token; `unsubscribe_token_hash` holds the hash of the first issued one and is not used for lookup.
- Confirm mail is sent inline (failure is logged; re-submitting the form resends). `part_added` is queued in the add-part transaction (published series only) and drained by the cron route.
- The follow form returns the same reply for new, pending and confirmed emails; a rate limit of 3/hour per (series, email) and 10/hour per IP (in memory, IP never stored) plus a honeypot field guard against abuse.
- Known limitation: some mail security scanners pre-fetch links, which can auto-confirm or auto-unsubscribe. A POST-confirm interstitial is a possible later hardening.
