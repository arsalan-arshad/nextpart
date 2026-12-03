# AGENTS.md: instructions for AI coding agents

You are working on **NextPart**, an open-source web app that lets creators group multi-part short videos into an ordered series page. Read this file in full before you change anything. Then read the docs listed for your task. Do not invent product behaviour that is not in `docs/`.

Founder: **Arsalan**, solo engineer, 8 years with React Native / Expo / Next.js / NestJS, near-zero budget. Prefer simple, typed, well-tested solutions that stay on the free tier.

This repository starts as a docs-and-prompts kit. After the scaffold prompt (`prompts/01-scaffold.md`) the app lives in the same repo. Keep these docs up to date as the source of truth.

## 1. Product snapshot

Instagram removed "Link a Reel" on 28 October 2026. Its native "Series" feature is only a limited test (US, Mexico, India). Creators in Pakistan, MENA and Europe still have no good way to keep Part 2 findable.

NextPart gives a creator a public page such as `https://nextpart.arsalandev.studio/@handle/series-slug`:

- Parts in order, with cover thumbnails, across Instagram, TikTok and YouTube Shorts.
- Viewer "where I left off" progress in **localStorage only** (no viewer login).
- A short share link, QR code, and a Story "Next part →" sticker/caption template.
- Optional "Follow this series" (email first; Telegram later) that pings when a new part is added.
- Creator analytics: page views, clicks per part, drop-off funnel.

MVP rule: the creator **pastes their own links**. Do not scrape Instagram or anyone else's media. Use official oEmbed / Open Graph where allowed; if that fails, the creator enters a title and a cover image. See [docs/CONTEXT.md](docs/CONTEXT.md) and [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md).

Later NextPart will be merged into **CreatorOps** as a feature. Keep the domain logic modular and branding out of the core (see §8).

Dogfood accounts: Instagram `@pallet.the.robot` and `@nanadotsays`.

## 2. Stack (do not swap without asking Arsalan)

| Layer | Choice | Why |
|---|---|---|
| App | Next.js (latest stable App Router) + TypeScript | He already ships Next.js |
| UI | Tailwind CSS + shadcn/ui | Fast, consistent, easy for agents |
| DB | PostgreSQL on Railway | Same host as Gatekeeper; free/hobby |
| ORM | Drizzle ORM + drizzle-kit | Matches Gatekeeper and WildWindow |
| Auth | Auth.js (next-auth v5) email magic links | No passwords, cheap, already used in Gatekeeper |
| Email | Resend free tier | Same as Gatekeeper. Alternatives: Brevo, Postmark |
| Hosting | Railway (his account) | Custom domain + managed Postgres |
| Package manager | pnpm | Matches his other repos |
| Node | 22 LTS (pin in `.nvmrc`) | |

Primary URL: `https://nextpart.arsalandev.studio`. Short URL: `https://np.arsalandev.studio`. Details in [DEPLOY.md](DEPLOY.md).

Licence: **AGPL-3.0-or-later** (same as Gatekeeper). MIT is the documented alternative; see [LICENSING.md](LICENSING.md). Do not add a dependency whose licence conflicts with AGPL distribution (e.g. do not pull in a non-compliant proprietary SDK). Prefer MIT / BSD / Apache-2.0 dependencies.

Costs must stay ~free: no paid LLM, no paid analytics product in the MVP, no heavy media proxying.

## 3. Target repo structure

After scaffold, the app should look like this. Do not introduce a monorepo or extra apps unless a later milestone asks for it.

```text
AGENTS.md
DEPLOY.md
LAUNCH.md
LICENSING.md
LICENSE
README.md
.env.example
.nvmrc
.cursor/rules/          # Cursor rules (keep in sync with this file)
docs/                   # product + architecture source of truth
prompts/                # copy-paste agent prompts, one per phase
app/
  (marketing)/          # landing, privacy, terms
  (auth)/               # login, verify
  (dashboard)/          # creator app (auth required)
  u/[handle]/           # internal public profile + series routes
  s/[code]/             # short-link redirect
  api/                  # Route Handlers only; no separate Nest app
src/
  config/brand.ts       # site name, domains, copy — the only branding module
  modules/series/       # domain: series, parts, slugs, short codes (no Next.js imports)
  modules/follow/       # follow + unsubscribe tokens
  modules/analytics/    # event types, funnel aggregation (pure where possible)
  modules/oembed/       # URL allowlists, oEmbed/OG fetch, fallbacks
  db/                   # Drizzle schema, relations, migrations
  server/               # actions, auth, db client, mailer, storage
  email/                # Resend templates
  lib/                  # shared UI helpers, cn(), url builders
components/             # UI only (shadcn in components/ui/)
proxy.ts                # @handle rewrites, short-host routing, visitor cookie (Next.js 16 name for middleware)
public/
e2e/                    # Playwright, added from M2
```

**Next.js constraint:** folders starting with `@` are [parallel routes](https://nextjs.org/docs/app/building-your-application/routing/parallel-routes). Never create `app/@[handle]/`. Public URLs still look like `/@handle/slug`. `proxy.ts` rewrites (Next.js 16 renamed `middleware` to `proxy`; it sits at the repo root next to `app/`, and the logic lives in `src/lib/routing.ts`):

- `/@:handle` → `/u/:handle`
- `/@:handle/:slug` → `/u/:handle/:slug`
- Host `np.arsalandev.studio` + path `/:code` → `/s/:code` (skip reserved paths)

`src/modules/*` must not import `next/`, `react`, or UI components. That is the boundary that makes a later CreatorOps merge possible.

## 4. Commands

These exist once `prompts/01-scaffold.md` is done. If a command you need is missing, adding it is part of your task.

| Command | What it does |
|---|---|
| `pnpm install` | Install deps (Node 22 LTS) |
| `pnpm dev` | Next.js dev server on :3000 |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest |
| `pnpm test:e2e` | Playwright (from M2) |
| `pnpm build` | Production build |
| `pnpm format` / `pnpm format:check` | Prettier |
| `pnpm db:generate` | drizzle-kit generate |
| `pnpm db:migrate` | apply migrations |
| `pnpm db:studio` | Drizzle Studio |
| `pnpm db:seed` | seed dogfood / demo data (never production secrets) |

Environment variables are listed in `.env.example`. Never put real values in that file. Load and validate env with a Zod schema at the edge (`src/server/env.ts`).

## 5. Conventions

- **TypeScript strict:** `strict`, `noUncheckedIndexedAccess`. No `any`. No `@ts-ignore`. `@ts-expect-error` only with a one-line reason, and only when there is no other way.
- **Validate at the edges with Zod:** env, route inputs, form actions, oEmbed responses. Infer types from schemas; do not declare the same type twice.
- **Naming:** files `kebab-case.ts`; React components `PascalCase.tsx`; database columns `snake_case`; TypeScript / JSON fields `camelCase`.
- **Server vs client:** default to Server Components and server actions. Add `"use client"` only for progress, clipboard, QR download, and other genuine client behaviour.
- **Time:** store UTC (`timestamptz`). Display in the viewer's locale with `Intl`. Avoid moment / dayjs unless already in the tree.
- **Commits:** Conventional Commits, e.g. `feat(series): public page progress (M2)`.
- **Dependencies:** justify every new runtime dependency in the PR or summary. Prefer maintained MIT/BSD/Apache libraries. No scrape SDKs, no headless browsers in production, no paid SaaS in the MVP.
- **Errors:** stable `code` strings plus a human `message` for API/action errors (`SERIES_NOT_FOUND`, `FOLLOW_ALREADY_CONFIRMED`).
- **Docs:** if you change behaviour described in `docs/*`, `AGENTS.md`, `DEPLOY.md` or `.env.example`, update those files in the same change.

## 6. Do / don't

**Do**

- Stay inside the current prompt's milestone. Read the files it names before coding.
- Keep the MVP manual-paste flow working even when oEmbed fails (it will, especially on Instagram).
- Rate-limit auth, follow, tracking, and oEmbed/OG fetches. Cache oEmbed results.
- Allow only known video hosts (Instagram, TikTok, YouTube, optional youtu.be / vm.tiktok.com redirects resolved to a canonical allowed host).
- Use double opt-in for "Follow this series". Every follow email includes an unsubscribe link.
- Keep viewer progress in `localStorage` only. Never require a viewer account.
- Write tests for domain logic (slug/handle, short codes, URL allowlists, part reorder, funnel math, token hashing).
- Leave branding strings in `src/config/brand.ts`.

**Don't**

- Don't scrape Instagram, TikTok, YouTube, or any other site. Don't download or proxy video files. Don't use unofficial "Instagram private API" libraries.
- Don't create `app/@[handle]/` (parallel-route clash).
- Don't store viewer emails except for confirmed or pending follows they asked for. Don't store raw IP addresses. Don't sell or share follow lists.
- Don't add Telegram, payments, team seats, a mobile app, AI captions, or CreatorOps features unless a later milestone says so.
- Don't hard-code `nextpart.arsalandev.studio` throughout the codebase; use env + `brand.ts`.
- Don't commit secrets, `.env`, real API keys, or production database dumps.
- Don't deploy to production, publish to GitHub/Product Hunt, or send real email to the public. Prepare the work and leave a note for Arsalan.
- Don't guess product copy or legal policy. Keep privacy/terms factual and short; flag anything that needs his review.

## 7. Security and platform terms

- **Meta / Instagram terms:** only links the creator themselves pastes. Official oEmbed (with a token if required) or Open Graph on URLs they provided. If the provider refuses, fall back to manual title + cover. Never log in as a user, never automate the Instagram app, never fetch someone else's grid.
- **Auth:** magic links only in the MVP. Hash or use Auth.js defaults for tokens. `AUTH_SECRET` from env. Set secure cookies in production.
- **Short links:** no open redirects. `/s/:code` only resolves to a series in this database.
- **Uploads:** if cover uploads are enabled, allow image types only, cap file size (e.g. 2 MB), scan/reject SVG with script if you accept SVG (prefer PNG/JPEG/WebP). Default MVP can use a pasted cover URL plus optional S3-compatible / R2 storage.
- **PII:** follow emails are PII. Confirm tokens and unsubscribe tokens must be unguessable. Hash tokens at rest if you can do so without breaking Auth.js. Always offer unsubscribe.
- **Analytics:** anonymous `visitor_id` cookie (UUID, first-party, not used to identify a person). No advertising pixels in the MVP. Exception: optional PostHog (free tier) for the site owner's own product analytics, enabled only by `NEXT_PUBLIC_POSTHOG_KEY`, memory persistence (no cookies), no autocapture or replay, and never on viewer pages (`/@…`, `/u/…`, `/s/…`).
- **CSP / headers:** baseline security headers live in `src/config/security-headers.ts` and are applied to every route from `next.config.ts` (frame-ancestors none, nosniff, referrer and permissions policy, HSTS). The CSP there deliberately does not restrict scripts or styles; a script-restricting CSP needs per-request nonces and is a separate change. We only deep-link out and never iframe Instagram, so nothing needs to be framed.

## 8. CreatorOps merge (keep this clean)

NextPart ships as its own app first. When CreatorOps exists, this feature should move as a module, not a rewrite.

- Domain lives in `src/modules/*` with plain TypeScript and Zod. No branding, no Railway, no Resend imports in the domain layer — inject a `Mailer`, `Clock`, and `IdGenerator`.
- HTTP, Auth.js, Drizzle and UI are adapters.
- A series record should make sense without the name "NextPart" on it.
- Avoid coupling slugs or IDs to this domain name (store a `short_code`, don't assume the host).

## 9. Testing

- **Vitest** for `src/modules/*`, URL / rewrite helpers, and server actions where practical.
- **React Testing Library** for important client widgets (progress restore, part list).
- **Playwright** from M2 for: public series page, progress, short link redirect, follow confirm/unsubscribe happy path (use a mail catcher or trigger tokens directly in e2e).
- No real network in unit tests. Mock oEmbed with fixtures under `src/modules/oembed/__fixtures__/`.
- Do not require a production Meta token in CI. Tests must pass with Instagram oEmbed disabled.

## 10. Definition of done

A task is done when all of the following are true:

- The prompt's acceptance criteria pass.
- `pnpm lint && pnpm typecheck && pnpm test` are green for the areas you touched (full suite if you changed shared modules or schema).
- Schema changes include a Drizzle migration and an updated `.env.example` if new env was added.
- Docs match the behaviour you shipped (`docs/`, `AGENTS.md`, `DEPLOY.md` as needed).
- No secrets, no scraping, no scope creep from later milestones.
- You end with a short summary: what changed, how you tested it, and the next prompt ID.

## 11. How to use the prompts

Work through [docs/ROADMAP.md](docs/ROADMAP.md) in order. Each milestone has a copy-paste prompt in `prompts/`.

1. Open the next unchecked prompt (`01` then `02` … `09`).
2. Read every "Context files to read" path it lists.
3. Do only that prompt. If it is too large for one session, finish a coherent slice, write what is left, and stop.
4. Check off the matching boxes in `docs/ROADMAP.md`.
5. Do not start the next prompt until this one's acceptance criteria are met.

## 12. How to update docs

- Product behaviour, scope or user stories → `docs/PRODUCT_SPEC.md`
- Background, competitors, licensing intent, CreatorOps plans → `docs/CONTEXT.md`
- Tables, routes, APIs, analytics, privacy mechanics → `docs/ARCHITECTURE.md`
- Milestone status → `docs/ROADMAP.md`
- Hosting, DNS, env → `DEPLOY.md` and `.env.example`
- Stack, conventions, do/don't → this file and `.cursor/rules/*.mdc` (keep them consistent)
- Launch steps → `LAUNCH.md` and `README.md`

Do not leave contradictory instructions across these files. If you discover a conflict, fix it in the same change and mention it in the summary.
