# Prompt 04 — Public series page (M2, part 1)

Copy everything below the line into a new Cursor agent chat in the NextPart repo.

---

## Goal

Ship the public series page at `https://nextpart.arsalandev.studio/@handle/series-slug` (and `/@handle` as a simple index). Viewers are not asked to log in. Progress is stored in `localStorage`. Watch links should already go to the official video URL (via `/api/r/:partId` if you hook it up now, or a plain outbound link if analytics wait for prompt 07 — prefer the redirect so prompt 07 is easier).

Follow forms, email, QR, and the share kit are out of scope here except for leaving a sensible place on the page for them.

## Context files to read

1. `AGENTS.md` (§3 routing constraint, §6, §9)
2. `.cursor/rules/frontend.mdc`
3. `docs/PRODUCT_SPEC.md` (US-07, US-08, US-09 at least the unpublished 404 behaviour; US-09 short links can be finished in prompt 05 if you only 404 `/s/[code]` for now — prefer implementing the 302 if short_code already exists on series)
4. `docs/ARCHITECTURE.md` (§2, §5 click redirect, §6 progress, §8)
5. Existing `middleware.ts` helpers from prompt 01

## Tasks

1. Confirm middleware rewrites: `/@handle` → `/u/[handle]`, `/@handle/slug` → `/u/[handle]/[slug]`. No `app/@` directories. Reserved paths are not captured as handles.
2. **Series page** (`US-07`): for a **published** series, render title, optional description, optional series cover, and parts **in order** with position, title, cover or placeholder, platform badge, and a primary "Watch part N" action. Mobile-first (390px), works in in-app browsers. Outbound `rel="noopener noreferrer"`. If you implement `/api/r/:partId`, it 302s to the stored URL only when the part's series is published.
3. **404** for unknown handles, unknown slugs, and unpublished series (no "this is a draft" leak).
4. **`/@handle` index:** list that creator's published series (title, cover, part count). Empty published list can be a short empty state. 404 if the handle does not exist.
5. **Progress (US-08):** client-only. Key and JSON shape exactly as ARCHITECTURE §6. On watch click, write progress. On load, if a stored `partId` still exists in this series, show "Continue from part N" that scrolls to or highlights that part and/or is a button. With JS disabled, the list and links still work; the continue CTA may be absent.
6. **Metadata:** title, description, canonical URL, Open Graph image (series cover or first part cover or a default). Use URL helpers from `brand.ts` / env. Discreet footer credit; do not stamp "NextPart" on the series title.
7. **Playwright** (`pnpm test:e2e`): published series shows parts in order; unpublished/unknown 404; progress CTA appears after a click when JS is on. Seed or a test-only factory should create the fixture data; do not depend on production.
8. Do not add the follow form yet (prompt 06). A comment or empty slot is fine.

## Acceptance criteria

- US-07 and US-08 pass, including JS-disabled core list.
- Opening `/@pallet.the.robot/<seed-slug>` against a local published seed (or the e2e factory) works.
- `pnpm lint && pnpm typecheck && pnpm test && pnpm test:e2e` pass (e2e may be a documented subset if CI has no browser yet — then add the Playwright config and scripts so CI can run them later, and run them locally).
- Architecture doc updated only if the watch-link approach needed a small, stated change.

## After this

Check the matching M2 boxes in `docs/ROADMAP.md`. Next prompt: `prompts/05-share-link-qr-sticker.md`.
