# Prompt 06 — Follow this series + email (M3, part 1)

Copy everything below the line into a new Cursor agent chat in the NextPart repo.

---

## Goal

Viewers can follow a published series by email, confirm it, and receive a message when a new part is added. Unsubscribe always works. No Telegram. No viewer accounts.

## Context files to read

1. `AGENTS.md` (§6, §7)
2. `.cursor/rules/backend.mdc`
3. `docs/PRODUCT_SPEC.md` (US-11, US-12)
4. `docs/ARCHITECTURE.md` (§3 `follows` + `email_outbox`, §7, §8)
5. `.env.example`
6. `DEPLOY.md` (§5 Resend, §2 cron if you add the outbox worker)

## Tasks

1. Public "Follow this series" form on the published series page (email + submit). Rate-limit submissions per IP **in memory is ok** but **do not store the IP in Postgres**. Return generic success copy whether the email was new, pending, or already confirmed (US-11). Validate email format.
2. Persist a `follows` row with **hashed** confirm and unsubscribe tokens (ARCHITECTURE). Send a confirm email (Resend in production; console log in dev without a key).
3. `GET /api/follow/confirm?token=` and `GET /api/follow/unsubscribe?token=` (or the paths in ARCHITECTURE) redeem tokens, then redirect to simple status pages (`/follow/confirm`, `/follow/unsubscribed`). Tokens are single-use or rotated as documented. Invalid tokens show a calm error, not a stack trace.
4. **New part notification (US-12):** when a part is **created** on a **published** series, enqueue `part_added` emails for followers with `confirmed_at` set and `unsubscribed_at` null. Do not email on draft series, unpublish, title/cover edits, or reorder. Prefer `email_outbox` + an `/api/internal/send-outbox` route guarded by `INTERNAL_CRON_SECRET`, and document the Railway cron in `DEPLOY.md`. Inline send is acceptable for the confirm email only.
5. Every follow-related email includes an unsubscribe URL. From-address is `EMAIL_FROM`. Templates are short and do not impersonate Instagram.
6. Update `/privacy` so it matches this behaviour (consent, what you store, how to unsubscribe).
7. Tests: follow state machine (pending → confirmed → unsubscribed), no mail to pending/unsubscribed, hash-verify helpers. E2e or integration: submit → set `confirmed_at` via the confirm token taken from a test hook or by computing it in the test with a seeded raw token; unsubscribe stops further enqueue. **Do not call Resend in CI** — inject a fake `Mailer`.

## Acceptance criteria

- US-11 and US-12 pass.
- Confirm and unsubscribe work with JS disabled (plain GET links).
- No email addresses appear on public pages or in analytics views.
- `pnpm lint && pnpm typecheck && pnpm test` pass; e2e/integration as above.
- `DEPLOY.md` and `.env.example` mention `INTERNAL_CRON_SECRET` if the cron route exists.

## After this

Check the follow/email M3 boxes in `docs/ROADMAP.md`. Next prompt: `prompts/07-analytics.md`.
