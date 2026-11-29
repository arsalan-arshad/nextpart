# NextPart roadmap

Work these milestones in order. Check boxes as you finish them. Each milestone has a copy-paste prompt under `prompts/`. Do not start M(n+1) until M(n) acceptance is green.

Status key: `- [ ]` todo, `- [~]` in progress, `- [x]` done.

## M0 — Scaffold and deploy skeleton

Prompt: [prompts/01-scaffold.md](../prompts/01-scaffold.md)

Goal: a running Next.js app on Railway with the agreed stack, lint/test/build commands, custom domains documented, and empty shells for later code.

- [x] Next.js (App Router, TypeScript, Node 22), pnpm, Tailwind, shadcn/ui, ESLint, Prettier
- [~] Drizzle + Postgres wired (`src/db`), migrations runnable locally (verified) and on Railway (needs the pre-deploy step below)
- [x] Auth.js magic-link provider stub (can wait to be fully functional until M1, but package and route mounted)
- [x] `src/config/brand.ts`, `src/server/env.ts` (Zod), `.env.example`, `.nvmrc`
- [x] Proxy (`proxy.ts`, the Next.js 16 name for middleware) placeholder for `@handle` rewrites and `np` host (tests for the helper)
- [x] Placeholder pages: `/`, `/login`, `/dashboard` (protected stub), `/privacy`, `/terms`
- [x] `pnpm lint`, `typecheck`, `test`, `build` all green
- [x] `DEPLOY.md` followed far enough that Arsalan can point `nextpart.arsalandev.studio` and `np.arsalandev.studio` at Railway (or a clearly documented "needs Arsalan" DNS step)
- [x] README stub with stack and licence


## M1 — Data model, auth, creator dashboard

Prompts: [prompts/02-data-model.md](../prompts/02-data-model.md), [prompts/03-creator-dashboard.md](../prompts/03-creator-dashboard.md)

Goal: a signed-in creator can claim a handle, CRUD series and parts, paste links, and publish / unpublish. Public page not required yet.

- [x] Schema and migrations for users, series, parts, follows, analytics_events, email_outbox (see ARCHITECTURE)
- [x] Auth.js email magic link actually signs the creator in and out (Resend in production, ethereal/console in dev)
- [x] US-01, US-02: login + unique handle
- [x] US-03, US-04, US-05, US-06: series and parts CRUD, reorder, oEmbed preview with manual fallback, publish rules (manual cover upload skipped on purpose: the cover comes from the first part's thumbnail, or a pasted image link)
- [x] Dashboard list / new / edit screens, mobile-usable
- [x] Domain tests for handles, slugs, short codes, URL allowlist, reorder, publish guards
- [x] Local seed helper for `@pallet.the.robot` and `@nanadotsays` (fake or documented placeholder links)
- [x] No public leaks of drafts (public page and short link only read published series)

## M2 — Public series page and share kit

Prompts: [prompts/04-public-series-page.md](../prompts/04-public-series-page.md), [prompts/05-share-link-qr-sticker.md](../prompts/05-share-link-qr-sticker.md)

Goal: a published series is viewable at `/@handle/slug`, resumes progress on a device, and has a short link + QR + caption/sticker kit.

- [x] Middleware rewrites live; no `app/@` folders
- [x] US-07: public series page, mobile-first, JS-disabled list still works
- [x] Optional simple `/@handle` index of published series
- [x] US-08: localStorage progress + continue CTA
- [x] US-09: `np…/{short_code}` 302 to canonical URL; unpublished/unknown → 404
- [x] US-10: share dashboard with canonical URL, short URL, QR download, caption snippet, "Next part →" sticker image
- [x] Open Graph tags on the series page
- [x] Playwright coverage for public page, 404s, and short-link redirect
- [x] Tracked part redirect (`/api/r/:partId`): redirects to the real video URL now; click recording added in M3 (prompt 07)

## M3 — Follow, email, analytics

Prompts: [prompts/06-follow-and-email.md](../prompts/06-follow-and-email.md), [prompts/07-analytics.md](../prompts/07-analytics.md)

Goal: viewers can follow a series by email (double opt-in, unsubscribe). Creators see page views, clicks per part, and drop-off.


- [x] US-11: follow form, confirm email, idempotent / non-leaky responses
- [x] US-12: new-part emails for confirmed followers only; unsubscribe works; outbox or documented send path
- [x] Privacy page updated to match real behaviour
- [x] US-13: visitor cookie, daily-deduped page views, tracked part clicks, owner-only analytics UI + funnel math tests
- [x] Rate limits on follow, track, magic link, oEmbed
- [x] Playwright or integration coverage for confirm/unsubscribe (tokens from DB, no real Resend in CI)

## M4 — Landing, polish, launch prep

Prompts: [prompts/08-landing-page.md](../prompts/08-landing-page.md), [prompts/09-launch-prep.md](../prompts/09-launch-prep.md)

Goal: a public landing page, honest legal copy, a real open-source README, and a completed launch checklist for Arsalan to execute (you do not publish for him).

- [x] US-14: landing page with clear CTA, not impersonating Meta
- [x] Privacy and terms match ARCHITECTURE §8 and the shipped behaviour (consistency check against the code on 29 Nov 2026; not legal advice)
- [x] README complete (run locally, stack, licence, screenshots or a GIF if available)
- [x] Footer credit, GitHub link, robots/sitemap
- [x] [LAUNCH.md](../LAUNCH.md) walked through; dogfood checklist for Pallet and Nana Dot left for Arsalan
- [x] Accessibility pass on landing, dashboard, and public series page (code-level review; no screen-reader run)
- [x] Cost check: still on free/hobby tiers; no accidental paid vendor (see DEPLOY.md)

## M5 — Trust, discovery and polish (added 29 Nov 2026)

- [x] Moderation: public `/report` form, admin queue (`ADMIN_EMAIL` + `ADMIN_PASSWORD_HASH`), hide series, suspend account, audit log
- [x] Creator verification: bio code, admin approval, Verified badge
- [x] Link previews: generated Open Graph cards for the site, each series and each profile
- [x] Search and AI search: sitemap, robots with AI crawler rules, `llms.txt`, JSON-LD, FAQ and how-it-works pages
- [x] Thumbnail cache in Cloudflare R2 (no-op until `S3_*` is set), with `pnpm thumbs:cache` for existing rows
- [x] Cover fallback and validation so a post link can never be saved as a cover image
- [x] Brand: logo, icons, manifest, dark mode tokens, redesigned landing and series pages
- [x] Admin accounts list and detail, suspend or verify without a report, change admin password from the panel
- [ ] Search Console and Bing verification, then submit the sitemap (needs Arsalan)
- [ ] Admin: bulk actions and search (only if report volume needs it)

## After M4 (not in this kit's prompts)

Ideas only — do not build now:

- Telegram "follow this series"
- Multi-URL parts (same episode on IG and TikTok)
- Handle-change redirects
- Daily analytics rollups and 90-day event purge cron
- Merge into CreatorOps as `src/modules/series`
- Localisation (Urdu / Arabic)
- Product Hunt assets beyond the checklist

## Prompt index

| # | File | Milestone |
|---|---|---|
| 01 | [prompts/01-scaffold.md](../prompts/01-scaffold.md) | M0 |
| 02 | [prompts/02-data-model.md](../prompts/02-data-model.md) | M1 |
| 03 | [prompts/03-creator-dashboard.md](../prompts/03-creator-dashboard.md) | M1 |
| 04 | [prompts/04-public-series-page.md](../prompts/04-public-series-page.md) | M2 |
| 05 | [prompts/05-share-link-qr-sticker.md](../prompts/05-share-link-qr-sticker.md) | M2 |
| 06 | [prompts/06-follow-and-email.md](../prompts/06-follow-and-email.md) | M3 |
| 07 | [prompts/07-analytics.md](../prompts/07-analytics.md) | M3 |
| 08 | [prompts/08-landing-page.md](../prompts/08-landing-page.md) | M4 |
| 09 | [prompts/09-launch-prep.md](../prompts/09-launch-prep.md) | M4 |
