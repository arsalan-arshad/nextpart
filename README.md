# NextPart

[![Licence: AGPL-3.0-or-later](https://img.shields.io/badge/licence-AGPL--3.0--or--later-blue.svg)](LICENSE)

**Ordered series pages for multi-part Reels, TikToks and YouTube Shorts.**

Creators post Part 1, Part 2, Part 3. Viewers should not have to hunt the grid for the next one. NextPart gives each series a public page such as `https://nextpart.arsalandev.studio/@handle/series-slug`, a short link and a QR code. Parts stay in order, the viewer's device remembers where they left off, they can follow by email for new parts, and the creator sees a simple drop-off funnel.

Hosted: [nextpart.arsalandev.studio](https://nextpart.arsalandev.studio) (short links on `np.arsalandev.studio`).

<p>
  <img src="docs/media/landing-mobile.png" alt="NextPart landing page on a phone" width="230">
  <img src="docs/media/series-mobile.png" alt="A public series page with parts in order" width="230">
</p>

> Not affiliated with Instagram, Meta, TikTok or YouTube. Instagram's native "Series" has only been reported as a limited test, and "Link a Reel" was removed on 28 October 2026. NextPart is a companion page for everyone else, and for series that span platforms.

## What it is, and what it is not

- It **is** a page that lists links **you paste**, in order, with a title and cover for each.
- It **is not** a scraper, a video host or an importer. It never reads someone else's profile, and it never stores video. If oEmbed or Open Graph cannot fetch a title and cover, you type them in.
- Instagram shares no title or image, so for Instagram parts you type the title and upload a cover image (needs the `S3_*` storage variables). TikTok and YouTube previews come automatically.

## Features

- Ordered series of Instagram, TikTok and YouTube Shorts links, with reorder, publish and unpublish
- Public series and profile pages, short URL, QR code, and a caption / Story sticker kit
- Viewer progress kept in the browser's `localStorage` (no viewer account)
- Follow by email with double opt-in, one-click unsubscribe, and an email when a new part is added
- Creator analytics: page views, unique visitors, clicks per part and drop-off, without storing IP addresses or emails
- Magic-link sign-in with rate limits, no passwords
- Optional PostHog product analytics on non-viewer pages (off unless a key is set)
- Public report form for adult or harmful content, with an admin queue that can hide a series or suspend an account
- Creator verification: put a code in your social bio, an admin confirms, and a Verified badge appears
- Share cards (Open Graph images), sitemap, `llms.txt`, structured data and FAQ pages for search and AI search

Not built yet: manual cover upload (covers come from the video links and are cached in R2 when configured), drag-and-drop reorder, Telegram alerts, localisation. See [docs/ROADMAP.md](docs/ROADMAP.md).

## Stack

Next.js 16 (App Router, TypeScript strict), React 19, Tailwind CSS 4, PostgreSQL with Drizzle ORM, Auth.js v5 magic links, Resend for email, Vitest and Playwright for tests, hosted on Railway. Domain logic lives in `src/modules/*` with no framework imports; see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it locally

Requirements: Node 22 (see `.nvmrc`), pnpm 10, PostgreSQL 16 (or `docker compose up -d`, see `compose.yaml`).

```bash
pnpm install
cp .env.example .env.local     # set DATABASE_URL and AUTH_SECRET (openssl rand -base64 32)
pnpm db:migrate
pnpm db:seed                   # optional, dev only: two creators with draft series
pnpm dev
```

Without `RESEND_API_KEY`, sign-in and follow emails are printed to the server console, so you can click the link from the terminal.

| Command | What it does |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm start` | Dev server, production build, production server |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | ESLint, `tsc --noEmit`, Vitest (database tests run when `TEST_DATABASE_URL` is set) |
| `pnpm format` / `pnpm format:check` | Prettier |
| `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:studio` | Drizzle: generate SQL, apply it, browse data |
| `pnpm test:e2e` | Playwright against a production build; needs a migrated `DATABASE_URL` (`PW_CHANNEL=chrome` uses system Chrome) |
| `pnpm db:seed` | Dev-only seed data (refuses to run against production) |

## Deploy

Railway (web + Postgres + a cron for the email outbox), two hostnames on one service. Steps, environment variables, DNS and cost notes are in [DEPLOY.md](DEPLOY.md).

## Privacy

No viewer accounts, no IP or email in the analytics tables, one first-party anonymous cookie, progress stays on the viewer's device. Details in the in-app [privacy page](app/(marketing)/privacy/page.tsx) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Contributing and docs

The repo is built in small milestones from the prompts in [prompts/](prompts/). Read [AGENTS.md](AGENTS.md) first (rules, conventions, definition of done).

- [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) problem, scope, user stories
- [docs/CONTEXT.md](docs/CONTEXT.md) Instagram Series / Link a Reel background
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) data model, routes, analytics, privacy
- [docs/ROADMAP.md](docs/ROADMAP.md) milestones
- [LAUNCH.md](LAUNCH.md) launch checklist, [LICENSING.md](LICENSING.md) licence notes

Outside pull requests are not being merged yet while the licence terms for contributions are decided (see LICENSING.md); issues are welcome.

## Licence

[AGPL-3.0-or-later](LICENSE). Copyright (c) 2026 Arsalan ([arsalandev.studio](https://arsalandev.studio)).
