# Prompt 08 — Landing page and legal (M4, part 1)

Copy everything below the line into a new Cursor agent chat in the NextPart repo.

---

## Goal

Replace the "coming soon" marketing surface with a clear landing page, plus privacy and terms that match the product. This is a utilitarian landing page, not a brand-agency microsite. Do not impersonate Meta or Instagram.

## Context files to read

1. `AGENTS.md`
2. `.cursor/rules/frontend.mdc`
3. `docs/PRODUCT_SPEC.md` (US-14, problem and non-goals)
4. `docs/CONTEXT.md` (§2 facts and tone, §6)
5. `docs/ARCHITECTURE.md` (§8 privacy)
6. `LICENSING.md` (footer licence line)
7. `src/config/brand.ts`

## Tasks

1. Rebuild `/` (marketing layout):
   - What NextPart is, in one short paragraph
   - The problem: Link a Reel removed 28 Oct 2026; Series is only a limited test and is missing for many creators (word this as carefully as CONTEXT.md — do not over-claim)
   - Three concrete benefits: ordered parts (IG / TikTok / Shorts), short link + QR, email follow + drop-off
   - A single primary CTA: "Get started" → `/login` (or dashboard if already signed in)
   - A secondary link to the GitHub repo (use a `NEXT_PUBLIC_GITHUB_URL` env or a brand.ts placeholder such as `https://github.com/arsalan-dev/nextpart` clearly marked if the repo URL is not final)
   - One illustrative screenshot slot or a simple stylised mock of a series page (no need for a generated marketing video)
   - Honest limits: you paste your own links; we do not scrape Instagram; we are not an Instagram product
2. Footer on marketing pages: Privacy, Terms, GitHub, licence (AGPL-3.0), discreet "Made by Arsalan" / arsalandev.studio if it fits. Same footer credit idea on the public series page if it is not already there.
3. Rewrite `/privacy` and `/terms` to match shipped behaviour: no viewer accounts, localStorage progress, anonymous visitor cookie, emails only for follows the person requested, double opt-in, unsubscribe, no sale of data, no IP in our database, how to request deletion (email Arsalan — put a contact address in `brand.ts` or env, do not invent a random inbox). Keep terms short and factual. Flag anything that still needs his legal review rather than inventing jurisdiction-heavy claims.
4. `robots.txt` and a `sitemap.xml` that include `/`, `/privacy`, `/terms` (do not list every series unless you add a conservative, pagination-safe sitemap later — out of scope is fine).
5. Metadata / OG for the landing page. Accessibility: real headings, contrast, keyboard, alt text, labelled CTA.
6. Mobile-first, fast, no heavy animation library, no third-party pixels.

## Acceptance criteria

- US-14 passes.
- Copy does not say "official", "partnered with Instagram", or "Series is unavailable worldwide".
- Privacy/terms do not contradict ARCHITECTURE §8 or the follow/analytics implementation.
- `pnpm lint && pnpm typecheck && pnpm test` pass.
- Anything that needs Arsalan's real GitHub URL or contact email is listed in the summary.

## After this

Check the landing/legal M4 boxes in `docs/ROADMAP.md`. Next prompt: `prompts/09-launch-prep.md`.
