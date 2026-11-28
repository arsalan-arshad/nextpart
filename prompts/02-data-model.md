# Prompt 02 — Data model and auth (M1, part 1)

Copy everything below the line into a new Cursor agent chat in the NextPart repo.

---

## Goal

Implement the MVP database schema, Drizzle migrations, Auth.js email magic-link sign-in, and handle claim for creators. Do not build the full dashboard UI yet (that is prompt 03), but provide the repositories / functions the dashboard will call.

## Context files to read

1. `AGENTS.md` §§3–10
2. `.cursor/rules/backend.mdc`
3. `.cursor/rules/testing.mdc`
4. `docs/ARCHITECTURE.md` (§3, §4, §7, §8, §9)
5. `docs/PRODUCT_SPEC.md` (US-01, US-02, and publish-related data rules in US-03–US-06)
6. `DEPLOY.md` (migration release command)
7. `.env.example`

## Tasks

1. Replace any placeholder schema with the tables in ARCHITECTURE §3: `users` (or Auth.js user + the extra columns), Auth.js adapter tables, `series`, `parts`, `follows`, `analytics_events`, `email_outbox`. Indexes and uniques exactly as specified.
2. Generate and commit a SQL migration. `pnpm db:migrate` applies it on a fresh database.
3. Finish **Auth.js v5** with the Drizzle adapter and the **email magic-link** provider. In development, if `RESEND_API_KEY` is missing, log the URL to the server console (do not silently fail). In production, send via Resend from `EMAIL_FROM`. Session is required for all future dashboard actions.
4. Implement domain functions in `src/modules/series` (or `src/modules/identity` if you split it) for **handle** validation and reservation (US-02): charset, length, reserved words, uniqueness. A signed-in user can set their handle once they have none; changing an existing handle is allowed only if the new one is free (no old-URL aliases).
5. Implement short-code generation (ARCHITECTURE §3), slug validation, part URL allowlist + normalisation (ARCHITECTURE §4) as **pure, tested** functions. Wire a Drizzle repository in `src/server/` for series/parts CRUD and publish, used later by prompt 03 — include publish guards (handle set, slug set, at least one part).
6. Add `pnpm db:seed` that upserts two local **dev** creators / handles `pallet.the.robot` and `nanadotsays` with one draft series each and obviously fake part URLs (or clearly marked placeholders). Never seed production automatically. Never invent live Instagram media IDs presented as real.
7. Token hashing helpers for follows can be added now (used in prompt 06) but the HTTP follow API is out of scope.
8. Update `docs/ARCHITECTURE.md` only if you had to diverge (and say why). Update `.env.example` if Auth/email env names changed.

## Acceptance criteria

- A fresh `pnpm db:migrate` creates all documented tables and indexes.
- Magic-link sign-in works locally (console link is enough without Resend).
- Domain unit tests cover: valid/invalid handles, reserved words, slug rules, short-code uniqueness retry (mock the collision), allowlisted vs rejected URLs (including stripping `utm_*` / `fbclid` / `igshid`), publish rejected with zero parts.
- Seed is idempotent and clearly dev-only.
- No public HTTP route leaks draft series.
- `pnpm lint && pnpm typecheck && pnpm test` pass.

## After this

Check off the schema / auth / US-01 / US-02 boxes under M1 in `docs/ROADMAP.md`. Next prompt: `prompts/03-creator-dashboard.md`.
