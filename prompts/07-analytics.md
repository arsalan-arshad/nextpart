# Prompt 07 — Creator analytics (M3, part 2)

Copy everything below the line into a new Cursor agent chat in the NextPart repo.

---

## Goal

Record anonymous page views and part clicks, and show the series owner a simple dashboard: views, clicks per part, and a drop-off funnel. No paid analytics product. No IPs, emails, or user-agent dumps in Postgres.

## Context files to read

1. `AGENTS.md` (§6, §7, §9)
2. `.cursor/rules/backend.mdc`
3. `.cursor/rules/testing.mdc`
4. `docs/PRODUCT_SPEC.md` (US-13)
5. `docs/ARCHITECTURE.md` (§2 `/api/t` and `/api/r/:partId`, §5, §8)
6. Public series page and watch links from prompts 04–05

## Tasks

1. **Visitor cookie:** middleware sets `np_vid` (UUID, `HttpOnly`, `Secure` in production, `SameSite=Lax`, long-lived) if missing, as in ARCHITECTURE §5.
2. **Page views:** when a published series page is rendered, record at most one `page_view` per `(series_id, visitor_id, UTC date)`.
3. **Part clicks:** the "Watch part N" control must go through `GET /api/r/:partId`, which records `part_click` and 302s to the official URL only if the series is published. Do not count clicks on drafts. Rate-limit obvious abuse on `/api/r` and any `/api/t` you still expose. If `/api/t` is unused after the redirect model, you may omit it, but update ARCHITECTURE to match.
4. **Owner dashboard** `/dashboard/series/[id]/analytics` (US-13): default last 30 days (simple range is enough). Show unique page views, total and unique clicks per part, and a funnel by part **position** with drop-off % between N and N+1, using the formula in ARCHITECTURE §5. Empty state if there is no data. No public counts on the series page.
5. Authorisation: only the series owner. Test that another user gets 404/403 (prefer 404).
6. Implement funnel math in `src/modules/analytics` with unit tests (including divide-by-zero when no one clicked part N, and unique vs raw counts).
7. Privacy page already should say we use an anonymous cookie and store no IPs — align the wording if needed.
8. Optional: truncate `referrer` on events (no query string). Do not add QR-specific events.

## Acceptance criteria

- US-13 passes.
- Refreshing a series page many times in one UTC day does not inflate unique (or daily) page views for that visitor.
- Watch links still work if the analytics insert fails (log and redirect anyway — do not strand the viewer).
- No `ip`, `email`, or `user_agent` columns. No PostHog/GA/pixels.
- `pnpm lint && pnpm typecheck && pnpm test` pass, including funnel tests.

## After this

Finish remaining M3 boxes in `docs/ROADMAP.md`. Next prompt: `prompts/08-landing-page.md`.
