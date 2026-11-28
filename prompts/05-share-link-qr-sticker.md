# Prompt 05 — Share link, QR, and sticker (M2, part 2)

Copy everything below the line into a new Cursor agent chat in the NextPart repo.

---

## Goal

Give creators a share kit: canonical URL, short URL on `np.arsalandev.studio`, downloadable QR, a caption snippet, and a static "Next part →" Story sticker image. Finish short-link redirects (US-09) if they are not already live.

## Context files to read

1. `AGENTS.md`
2. `.cursor/rules/frontend.mdc`
3. `docs/PRODUCT_SPEC.md` (US-09, US-10)
4. `docs/ARCHITECTURE.md` (§2 hosts/middleware, short_code rules in §3)
5. `DEPLOY.md` (§4, both hostnames share one service)
6. `src/config/brand.ts`

## Tasks

1. **Short links (US-09):** `https://np.arsalandev.studio/{short_code}` (and locally `NEXT_PUBLIC_SHORT_URL/{code}`) 302s to `https://nextpart.arsalandev.studio/@handle/slug`. Unknown or unpublished codes 404. No open redirects. Visiting `np…/` 302s to the primary landing origin. Reserved paths are not treated as codes. Unit-test the host/path routing helper.
2. Dashboard page `/dashboard/series/[id]/share` (owner only):
   - Canonical URL and short URL, each with a copy button
   - QR code for the **short** URL, downloadable as SVG and PNG
   - Editable caption snippet defaulting to something like `All parts, in order: {shortUrl}` (keep it short enough for an Instagram caption)
   - "Next part →" sticker: a static, high-contrast image (PNG and/or SVG) the creator can save and add to a Story. It is **not** a live Instagram sticker API. Include the short URL in small text or keep a version without URL for overlay; at least one version should be readable on a phone screenshot. Generate it in-app (SVG template is enough); do not call an external design API.
3. Use the already-generated `series.short_code`. Do not put the creator's email in the code or in QR metadata.
4. Playwright or a focused test: given a published series, `GET /s/{code}` (or the short host if you can set Host in the test) returns 302 to `/@handle/slug`. Unpublished returns 404.
5. Optional: a compact "Share" card on the series editor that links to the share page.

## Acceptance criteria

- US-09 and US-10 pass.
- QR decodes to the short URL (document a manual check if you cannot automate decode).
- Copy buttons work; no hard-coded production domain in components (env + helpers only).
- `pnpm lint && pnpm typecheck && pnpm test` pass; e2e redirect test included or extended.
- Nothing is posted to Instagram for the user.

## After this

Finish remaining M2 boxes in `docs/ROADMAP.md`. Next prompt: `prompts/06-follow-and-email.md`.
