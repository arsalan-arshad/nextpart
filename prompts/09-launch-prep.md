# Prompt 09 — Launch prep and README (M4, part 2)

Copy everything below the line into a new Cursor agent chat in the NextPart repo.

---

## Goal

Make the repository launch-ready: a complete open-source README, a final consistency pass on docs, and a filled-in (but not executed) launch checklist. You must **not** make the GitHub repo public, post to Product Hunt or Reddit, send marketing email, or publish Instagram/LinkedIn posts. Prepare the text and leave those boxes for Arsalan.

## Context files to read

1. `AGENTS.md` §12
2. `README.md`
3. `LAUNCH.md`
4. `LICENSING.md`
5. `DEPLOY.md`
6. `docs/ROADMAP.md`, `docs/PRODUCT_SPEC.md`, `docs/CONTEXT.md`, `docs/ARCHITECTURE.md`
7. `.env.example`
8. The landing page and share kit as shipped

## Tasks

1. Rewrite `README.md` to a real open-source README (keep it accurate to what actually shipped):
   - What it is and what it is not
   - Screenshot or a short GIF if one can be captured from a local run into `docs/media/` (if you cannot capture, leave a clearly marked placeholder path and describe the shot)
   - Features, stack, licence badge (AGPL-3.0)
   - Local run, test, migrate, seed
   - Deploy pointer to `DEPLOY.md`
   - Link to `AGENTS.md` / prompts for contributors
   - Code of conduct is optional; do not invent a company
2. Walk every item in `LAUNCH.md`. For items you can verify in code (lint, privacy wording, no secrets in the tree, domains documented), check them off and note the date. Leave dogfood, GitHub visibility, Product Hunt, Reddit, and social posts **unchecked**, with any draft text in a new `docs/launch-drafts.md` (Product Hunt first comment, Reddit r/SideProject and r/InstagramMarketing posts, a LinkedIn blurb, a Pallet caption). Drafts must follow CONTEXT.md tone and must not claim a Meta partnership.
3. Secret sweep: ensure `.env` is ignored, `.env.example` has no real keys, no tokens in fixtures, no production dump committed. If you add a simple `gitleaks` or `pnpm` script, document it; do not fail the task if the tool cannot be installed — do a thorough search instead.
4. Consistency pass: stack, domains (`nextpart.arsalandev.studio` / `np.arsalandev.studio`), licence, and privacy behaviour match across README, DEPLOY, ARCHITECTURE, landing, and AGENTS.md. Fix contradictions.
5. Accessibility and copy polish on landing, login, dashboard, series, share, analytics if you find obvious issues (do not start new features).
6. Confirm the cost posture (no paid SDK slipped in). List runtime services and free-tier assumptions at the bottom of `DEPLOY.md` if they are not already there.
7. Tag-ready: suggest a `v0.1.0` commit message once he is happy, but do not push tags unless he asks.
8. Update `docs/ROADMAP.md` M4 checkboxes to reflect reality.

## Acceptance criteria

- README is accurate for a public repo.
- `docs/launch-drafts.md` exists with paste-ready text and is clearly "not posted".
- `LAUNCH.md` distinguishes what was verified from what Arsalan still has to do (dogfood on `@pallet.the.robot` and `@nanadotsays`, publish, PH, Reddit).
- `pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass.
- No production secrets in the tree.
- Your summary is a short handover: how to run, what is left for him, any open questions.

## After this

M4 is complete. Further work (Telegram, CreatorOps merge, localisation) waits for a new brief from Arsalan.
