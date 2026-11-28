# Prompt 03 — Creator dashboard (M1, part 2)

Copy everything below the line into a new Cursor agent chat in the NextPart repo.

---

## Goal

Build the signed-in creator dashboard so Arsalan can create a series, paste his own part URLs, override title/cover when previews fail, reorder parts, and publish or unpublish. The public series page is still out of scope (prompt 04), but drafts must not be publicly readable.

## Context files to read

1. `AGENTS.md`
2. `.cursor/rules/frontend.mdc`
3. `.cursor/rules/backend.mdc`
4. `docs/PRODUCT_SPEC.md` (US-03, US-04, US-05, US-06, US-15)
5. `docs/ARCHITECTURE.md` (§2 pages/actions, §4 oEmbed, §9)
6. `src/modules/series` and any repositories from prompt 02

## Tasks

1. Protect all `/dashboard/*` routes: unauthenticated users go to `/login`. After login, if the user has no handle, prompt them to choose one before they can publish (they may start a draft).
2. Pages:
   - `/dashboard` — list the creator's series (title, part count, draft/published, updated at) and a "New series" button
   - `/dashboard/series/new` and `/dashboard/series/[id]` — title, description, slug (suggested from title, editable until first publish), series cover, parts editor, publish / unpublish
3. Parts editor: add by pasting a URL, edit title and thumbnail, delete, reorder (buttons are required; drag-and-drop is optional). Positions stay packed (1..n). Show platform badge from the allowlist.
4. **oEmbed / OG preview** via an authenticated, rate-limited `POST /api/dashboard/oembed` (or a server action). Try TikTok and YouTube without a special token. Try Instagram only when `INSTAGRAM_OEMBED_TOKEN` is set. Time out (~4s). On failure, the part is still saveable with a **manual title** (required) and optional cover URL. If S3 env is present, allow an image upload; if not, pasted cover URL only. UI must say whether the preview was fetched or entered by hand (`thumbnail_source`).
5. Publish / unpublish implements US-06. Unpublished series (and unknown ids) are not served on public `/u/` routes — keep returning a generic not-found if those placeholders exist.
6. Mobile-usable layout (390px). Use shadcn components. Keep copy in `src/config/brand.ts` where it is reused.
7. Tests: reuse domain tests; add tests for publish guards and reorder through the domain/repo layer. A component test for the "preview failed, manual title required" state is appreciated but not mandatory if time is tight.
8. Confirm `pnpm db:seed` data is editable in the UI locally.

## Acceptance criteria

- US-03–US-06 are met.
- Non-allowlisted URLs are rejected with a clear error; nothing is scraped; no video files are stored.
- A creator cannot read or mutate another creator's series (test or a clearly documented session-based query filter — prefer a test).
- Instagram preview absence does not block saving a part.
- `pnpm lint && pnpm typecheck && pnpm test` pass.
- You record in the summary how to log in locally and which seed series to open.

## After this

Finish remaining M1 checkboxes in `docs/ROADMAP.md`. Next prompt: `prompts/04-public-series-page.md`.
