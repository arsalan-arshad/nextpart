# NextPart

**Ordered series pages for multi-part Reels and Shorts.**

Creators post Part 1, Part 2, Part 3. Viewers should not have to hunt the grid for the next one. NextPart gives you a public page like:

`https://nextpart.arsalandev.studio/@handle/series-slug`

Parts stay in order, with covers, a short share link, a QR code, a "where I left off" reminder on that device, optional email alerts when a new part goes up, and a simple drop-off funnel for the creator.

Live (once deployed): [nextpart.arsalandev.studio](https://nextpart.arsalandev.studio) · short links on [np.arsalandev.studio](https://np.arsalandev.studio)

> Instagram is not affiliated with this project. Instagram's native "Series" feature has only been reported as a limited test (US, Mexico, India). "Link a Reel" was removed on 28 October 2026. NextPart is a companion page for everyone else, and for cross-platform series (Instagram, TikTok, YouTube Shorts).

## Why it exists

- **Link a Reel is gone** (removed 28 Oct 2026).
- **Series is not globally available.** Creators in Pakistan, MENA and Europe often have no native playlist.
- **Link-in-bio tools** are a pile of links, not an episode list.

The MVP is intentionally small: you paste **your own** links. We do not scrape Instagram or import someone else's grid. If oEmbed / Open Graph cannot fetch a title and cover, you type them in.

## Features (MVP)

- Ordered series of Instagram, TikTok and YouTube Shorts links
- Public page + short URL + QR + caption / Story sticker kit
- Viewer progress in `localStorage` (no viewer account)
- "Follow this series" by email (double opt-in; Telegram later)
- Creator analytics: page views, clicks per part, drop-off
- Open source, cheap to host (Railway + Postgres + Resend)

## Stack

Next.js (App Router, TypeScript), Tailwind, shadcn/ui, PostgreSQL, Drizzle ORM, Auth.js magic links, Resend, hosted on Railway.

## Docs and agent prompts

This repo is built to be handed to Cursor (or similar) agents, one milestone at a time:

- [AGENTS.md](AGENTS.md) — rules, conventions, definition of done
- [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) — problem, scope, user stories
- [docs/CONTEXT.md](docs/CONTEXT.md) — Instagram Series / Link a Reel background
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — data model, routes, analytics, privacy
- [docs/ROADMAP.md](docs/ROADMAP.md) — M0–M4 checkboxes
- [DEPLOY.md](DEPLOY.md) — Railway, DNS CNAMEs, env vars
- [LAUNCH.md](LAUNCH.md) — GitHub, Product Hunt, Reddit, dogfood
- [LICENSING.md](LICENSING.md) — AGPL-3.0 default, MIT alternative
- [prompts/](prompts/) — copy-paste prompts `01`–`09`

If you are a coding agent, read `AGENTS.md` first, then open the next unchecked prompt.

## Local development

```bash
# Node 22 LTS (see .nvmrc) and pnpm
pnpm install
cp .env.example .env.local
# Set DATABASE_URL and AUTH_SECRET (see .env.example).
# No Postgres handy? `docker compose up -d` starts one (see compose.yaml):
#   DATABASE_URL=postgresql://nextpart:nextpart@localhost:5432/nextpart
pnpm db:migrate
pnpm dev
```

| Command | What it does |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm start` | Next.js dev server, production build, production server |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | ESLint, `tsc --noEmit`, Vitest |
| `pnpm format` / `pnpm format:check` | Prettier |
| `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:studio` | Drizzle: generate SQL, apply it, browse data |
| `pnpm test:e2e` | Playwright against a production build; needs a migrated `DATABASE_URL` (`PW_CHANNEL=chrome` uses system Chrome) |
| `pnpm db:seed` | Dev-only: two dogfood creators with draft placeholder series (refuses to run against production) |

Production hosting and DNS: [DEPLOY.md](DEPLOY.md).

## Licence

[AGPL-3.0-or-later](LICENSE). Copyright (c) 2026 Arsalan. See [LICENSING.md](LICENSING.md) if you are considering the MIT alternative or a later merge into CreatorOps.

## Status

Starter kit and specification: **28 November 2026**. The application itself is built by walking `prompts/01` through `prompts/09`.
