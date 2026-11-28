# Prompt 01 — Scaffold (M0)

Copy everything below the line into a new Cursor agent chat in the NextPart repo.

---

## Goal

Scaffold the NextPart web app at the repository root with the agreed stack so later prompts can add features without fighting tooling. When you finish, `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` work, Drizzle can talk to Postgres, and placeholder routes exist.

Do not build the dashboard, public series page, email follows, or analytics in this prompt.

## Context files to read

1. `AGENTS.md` (all of it)
2. `.cursor/rules/general.mdc`
3. `docs/ARCHITECTURE.md` (§1, §2, §10)
4. `docs/ROADMAP.md` (M0 only)
5. `DEPLOY.md`
6. `.env.example`
7. `src/config/brand.ts` and `src/server/env.ts` if they already exist (they should not, unless a previous attempt started)

## Tasks

1. Initialise a **pnpm** Next.js app (latest stable **App Router**, TypeScript, Node **22** pinned in `.nvmrc` and `engines`). Keep existing docs, `prompts/`, `LICENSE`, `.env.example`, `.gitignore`, and `.cursor/` — do not wipe the kit files. If `create-next-app` wants a clean folder, scaffold in a temp dir and move the app files to the repo root.
2. Add Tailwind CSS and **shadcn/ui** (default style is fine; base components: `button`, `input`, `label`, `card`, `link` as needed for placeholders). Add ESLint + Prettier. TypeScript `strict` and `noUncheckedIndexedAccess`.
3. Add scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `format`, `format:check`, `db:generate`, `db:migrate`, `db:studio`. Use **Vitest** with at least one passing smoke test (e.g. a rewrite helper or `brand` constant).
4. Add **Drizzle ORM** + drizzle-kit. Put schema in `src/db/schema.ts` (a minimal placeholder table is ok, e.g. `_health`; real tables come in prompt 02). Document how to run a local Postgres (Docker Compose optional). `DATABASE_URL` from env.
5. Add `src/server/env.ts` — Zod-parse the variables in `.env.example`. Add `src/config/brand.ts` with product name, default metadata, and URL helpers that read `NEXT_PUBLIC_APP_URL` and `NEXT_PUBLIC_SHORT_URL` (no hard-coded `arsalandev.studio` outside env examples and docs).
6. Mount **Auth.js** (next-auth v5) at `/api/auth/[...nextauth]` with an email provider stub. A working end-to-end magic link can wait for prompt 02/03, but the package, route and a typed `auth.ts` should exist.
7. Implement **pure helpers** for middleware routing (unit-test them) and a `middleware.ts` that:
   - rewrites `/@handle` and `/@handle/slug` to `/u/handle` and `/u/handle/slug`
   - on the short host, rewrites `/:code` to `/s/:code` except reserved paths
   - does **not** create any `app/@...` folders
   Placeholder pages: `app/u/[handle]/page.tsx` and `app/u/[handle]/[slug]/page.tsx` may render a simple "coming soon". `/s/[code]` can 404 until M2.
8. Placeholder pages with a minimal layout: `/` (one-line name + "coming soon"), `/login`, `/dashboard` (stub, can be a `TODO` protect), `/privacy`, `/terms` (short draft, no invented legal claims).
9. Leave `DEPLOY.md` accurate. If you add a `Dockerfile` or Railway `railway.json` (the default builder is Railpack), keep it consistent with `DEPLOY.md` (Node 22, `pnpm build`, `pnpm start`, release `pnpm db:migrate`). Do not deploy and do not attach domains yourself.

## Acceptance criteria

- Kit files (`AGENTS.md`, `docs/*`, `prompts/*`, `LICENSE`, `LICENSING.md`, `DEPLOY.md`, `LAUNCH.md`, `.env.example`) are still in the repo and not overwritten with empty stubs.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass on a clean install.
- Visiting `/`, `/login`, `/dashboard`, `/privacy`, `/terms` does not 500.
- A unit test proves `/@pallet.the.robot/winrar-saga` rewrites to `/u/pallet.the.robot/winrar-saga`, and that `app/@` was not used.
- `.env.example` matches the Zod env schema (keys and comments only).
- README still describes the product; add only the commands that now exist, if they were missing.
- Summary lists exact commands you added and anything Arsalan must do in Railway/DNS.

## After this

Check off M0 boxes in `docs/ROADMAP.md`. Next prompt: `prompts/02-data-model.md`.
