# NextPart product spec

Status: MVP specification as of 28 November 2026. If this file conflicts with shipped code, update this file in the same change.

## 1. Problem

Creators post short videos in parts ("Part 1", "Part 2", …) on Instagram Reels, TikTok and YouTube Shorts. Viewers who see Part 2 often cannot find Part 1, or they drop off because the next part is buried in a profile grid.

- Instagram shipped "Link a Reel" in August 2025 and **removed it on 28 October 2026**.
- Instagram/Facebook "Series" (episodic Reels) exists only as a **limited test** with selected creators in the **United States, Mexico and India** (publicly reported 2 June 2026). There is no public apply flow. It is not available to the creators we are targeting.
- Link-in-bio tools (Linktree and others) give a pile of links, not an ordered watch list, progress, or "new part" alerts.

Creators in **Pakistan, MENA and Europe** (and anywhere else without Series) need a simple, shareable page that keeps a series in order.

## 2. Users

### Primary: the creator (signed in)

A solo or small-scale creator who already publishes multi-part short-form video. First dogfood users: Arsalan's own pages `@pallet.the.robot` and `@nanadotsays`. They will paste their own links, publish a series, put the short URL in the caption or bio, and later check drop-off.

### Secondary: the viewer (not signed in)

Someone who tapped a link in a caption, bio, QR or Story sticker. They want the next part immediately, on their phone, often inside an in-app browser. They will not create an account. They may optionally follow by email for new parts.

### Not a user in the MVP

Agencies, multi-seat teams, end viewers who want a logged-in cross-device history, or brands buying ads.

## 3. Goals and non-goals

**Goals**

- A creator can publish an ordered series in under five minutes by pasting links they already own.
- A viewer can open one URL and play parts in order, resuming where they left off on that device.
- A short URL and QR are easy to drop into a caption, bio or Story.
- A creator can see which parts lose people.
- The product can launch on a near-zero budget and stay modular for a later CreatorOps merge.

**Non-goals (out of scope for the MVP / M0–M4)**

- Scraping or importing a creator's grid automatically.
- Embedding or proxying Instagram/TikTok/YouTube video files.
- Viewer accounts, cross-device progress sync, or mobile apps.
- Telegram (planned after email follow works).
- Native Instagram Series API integration (there isn't a public one to target).
- Payments, paid plans, teams, roles, or white-label dashboards.
- Building CreatorOps itself.
- Comments, likes, or a public social feed of series.
- Auto-generating captions, hashtags, or AI "what to post next".
- Putting revenue share or pitch language on the product.

## 4. MVP scope

1. **Auth:** email magic link for creators only.
2. **Handles:** the creator claims a unique handle (`pallet.the.robot` style). Handle is used in public URLs.
3. **Series CRUD:** title, description, cover, slug, published/draft, ordered parts.
4. **Parts:** paste a URL (Instagram, TikTok, YouTube Shorts). Best-effort oEmbed/OG for title + thumbnail. Fallback: manual title + cover image URL or upload.
5. **Public series page:** `/@handle/series-slug` on `nextpart.arsalandev.studio`, listing parts in order with covers, titles, platform badges, and a clear "Watch part N" action that leaves to the official player.
6. **Progress:** `localStorage` records the last part opened on that browser. A "Continue from part N" prompt is shown when present.
7. **Share kit:** canonical URL, short URL on `np.arsalandev.studio`, downloadable QR, caption snippet, and a "Next part →" Story sticker template (static image the creator can save).
8. **Follow this series:** email, double opt-in, notification when a new part is added to a published series, unsubscribe link.
9. **Analytics (creator-only):** page views, clicks per part, drop-off funnel.
10. **Marketing landing + privacy/terms + open-source README.**
11. **Dogfood seed path** for Pallet and Nana Dot (used locally; production data is created by Arsalan in the UI).

## 5. User stories and acceptance criteria

IDs are stable. Roadmap milestones point at these.

### Auth and identity

**US-01.** As a creator, I can request a magic link and sign in with my email so I do not have to remember a password.

- AC: Submitting a valid email sends one link (or no-ops politely if rate-limited). The link signs me in and lands me on `/dashboard`. Expired/invalid links show a recoverable error. I can sign out.

**US-02.** As a creator, I can set a unique handle used in my public URLs.

- AC: Handles are 3–30 characters, lowercase, `a-z`, `0-9`, `.` and `_`, must start and end alphanumeric, no spaces, no leading `@`. Reserved words (`admin`, `api`, `s`, `u`, `login`, `dashboard`, `privacy`, `terms`, `nextpart`, `np`, `static`, `auth`) are rejected. Collision shows a clear error. Handle can be changed only if the new one is free; old public URLs are not aliased in the MVP (document this).

### Series and parts

**US-03.** As a creator, I can create a draft series with a title, optional description and cover, and a slug unique among my series.

- AC: Slug auto-suggested from the title, editable before first publish. Unique per creator, 3–60 chars, lowercase kebab-case. Drafts are not publicly reachable (404).

**US-04.** As a creator, I can add, edit, delete and reorder parts by pasting my own video URLs.

- AC: Reject non-allowlisted hosts with a plain-language error. Position is an explicit order (1, 2, 3…). Reorder persists and is what the public page shows. Deleting a part re-packs positions. At least one part is required to publish.

**US-05.** As a creator, I get a title and cover automatically when the platform allows it, and I can always override them by hand.

- AC: YouTube oEmbed is attempted without a special token; TikTok is manual because its oEmbed returns no title or thumbnail. Instagram oEmbed is attempted only when a token is configured. Timeouts and failures do not block save. Manual title is required if none was fetched. Cover may be a fetched thumbnail URL, a pasted image URL, or an upload when storage is configured. The UI always says when a preview was fetched vs entered manually.

**US-06.** As a creator, I can publish and unpublish a series.

- AC: Publish is blocked if there is no handle, no slug, or zero parts. A published series is reachable at `/@handle/slug`. Unpublishing returns 404 to the public, including the short link. Followers are not emailed on unpublish.

### Public viewing

**US-07.** As a viewer, I can open `/@handle/series-slug` and see parts in order without logging in.

- AC: Page works on a 390px-wide phone. Each part shows position, title, cover (or placeholder), platform, and a button/link to the official URL (`rel="noopener noreferrer"`). Unknown or unpublished slugs 404. A missing cover never breaks the layout. JS-disabled browsers still get the list and outbound links.

**US-08.** As a viewer, the page remembers where I left off on this device.

- AC: After I click a part, a later visit shows "Continue from part N". Progress is stored only in `localStorage` under a documented key. Clearing site data resets it. No account is required or offered to the viewer to "save progress". Different series do not share progress.

**US-09.** As a viewer, I can open a short link and land on the same series.

- AC: `https://np.arsalandev.studio/{short_code}` 302s to `https://nextpart.arsalandev.studio/@handle/slug`. Unknown or unpublished codes 404. The short code does not reveal the email of the creator.

**US-10.** As a creator, I can copy share assets from the dashboard: canonical URL, short URL, QR (SVG/PNG), a caption snippet, and a "Next part →" sticker image.

- AC: All of these encode the short or canonical URL correctly. Caption text is editable before copy. The sticker is a simple, readable image (not a live Instagram sticker API). QR download works on desktop and mobile.

### Follow and email

**US-11.** As a viewer, I can follow a published series with my email and confirm it.

- AC: The public page has a "Follow this series" form. Submit stores a pending follow and sends a confirmation email. Until confirm, no "new part" mail is sent. Confirm lands on a success page and marks the follow confirmed. A second submit of the same email on the same series is idempotent and does not leak whether it was already confirmed (same generic success copy). Invalid emails are rejected.

**US-12.** As a follower, I am emailed when a new part is added to a series I confirmed, and I can unsubscribe.

- AC: Adding a part to a **published** series queues one email per confirmed, not-unsubscribed follower. Adding to a draft does not. Editing a part's title does not. Every email has a working unsubscribe link that does not require login. Unsubscribed and pending emails are never sent "new part" mail. Failures are retried in a simple, documented way (or logged for a manual retry in the MVP — say which).

### Analytics

**US-13.** As a creator, I can see page views, clicks per part, and a drop-off funnel for each series I own.

- AC: A page view is recorded when the public series page is rendered (deduped per visitor per series per calendar day UTC, so refresh spam does not inflate counts). A part click is recorded when the viewer hits the watch link (via a tracked redirect or a beacon plus outbound click — pick one in architecture and stick to it). The funnel is: unique visitors who clicked part 1, 2, 3… and the drop-off percentage between N and N+1. Data is only visible to the owner. No public analytics. No IP addresses stored.

### Product surface

**US-14.** As a visitor, I can understand the product from a landing page and find privacy and terms pages.

- AC: Landing explains the problem, the series page, and a clear "Get started" (magic-link sign-in). Footer links to Privacy and Terms, GitHub, and the primary domain. No false claims that this is an official Instagram product.

**US-15.** As Arsalan, I can dogfood with `@pallet.the.robot` and `@nanadotsays`.

- AC: Local seed (or a documented manual checklist) can create those handles and at least one sample series each. Production dogfood is done by him in the UI, not by committing real emails or tokens.

## 6. Success bar for the first launch

- Arsalan has published at least one real series for Pallet or Nana Dot and put the short link in a caption.
- A new creator can go from email to a published series in one sitting.
- Costs stay inside Railway + Resend + (optional) R2 free tiers.
- No Meta terms violations: only the creator's own pasted links, no scraping.

## 7. Open questions (do not block the MVP)

- Handle changes and old-URL redirects: out of scope; revisit after dogfood.
- Whether to show a public `/@handle` index of all published series: **yes, include a simple list** in M2 if time, otherwise the series URL alone is enough.
- Telegram follow: after email is stable (post-M4).
- Multi-platform "this part exists on IG and TikTok": one URL per part in the MVP.
