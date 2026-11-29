# NextPart launch checklist

Agents prepare everything on this list. **Arsalan** does the public steps (GitHub visibility, Product Hunt, Reddit, Instagram posts, DNS if not already done). Do not publish, post, or email an audience on his behalf.

**Status legend.** `[x] (verified …)` = checked by the agent against the code or repo. Everything still unchecked needs Arsalan: it needs production, a mailbox, a phone, or a public post. Paste-ready text is in [docs/launch-drafts.md](docs/launch-drafts.md) and has **not** been posted.

Needs the deployed app (his): custom domains, magic-link on the production origin, confirm/unsubscribe mail to his mailbox, then dogfood (section 1).

Date of first intended launch: after M4 is green and at least one real series is live.

## 0. Product is actually ready

- [x] M0–M4 acceptance criteria in `docs/ROADMAP.md` are checked off (verified 29 Nov 2026; the only open items are his, below)
- [x] `pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass (verified 29 Nov 2026)
- [x] Privacy and terms match what the app does (localStorage progress, double opt-in, no IP in Postgres, no Meta partnership claim) (verified 29 Nov 2026 by reading the pages against the code; this is a consistency check, not legal advice)
- [x] Landing page does not impersonate Instagram / Meta (verified 29 Nov 2026)
- [ ] Custom domains work: `https://nextpart.arsalandev.studio` and `https://np.arsalandev.studio`
- [ ] Magic-link sign-in works on the production origin (not only `*.up.railway.app`)
- [ ] Follow confirm + unsubscribe mail deliver to a mailbox he controls
- [x] Unpublished series 404; only pasted, allowlisted URLs can be saved (verified by tests, 29 Nov 2026)

## 1. Dogfood (do this first, quietly)

Use his real pages, in the production UI, not seed data:

- [ ] Claim handle `pallet.the.robot` (or the agreed handle) and publish at least one real Pallet series (the WinRAR / character shorts are a good first)
- [ ] Claim handle `nanadotsays` if both pages should have a series at launch, or ship Pallet first and Nana Dot a day later
- [ ] Put the **short URL** in a caption or bio and open it from the Instagram in-app browser on a phone
- [ ] Confirm progress ("continue from part N") works in that in-app browser
- [ ] Save the QR and the "Next part →" sticker and try them in a Story draft (need not publish the Story until he is ready)
- [ ] Click every part once and look at the analytics funnel — does it roughly match what he did?
- [ ] Follow his own series from a second email, confirm, add a new part, confirm the mail arrives, then unsubscribe

Fix anything embarrassing before section 3.

## 2. GitHub (open source)

- [x] Repo is tidy: no `.env`, no production dumps, no accidental tokens in history (`gitleaks` or a manual search) (manual search of tree and history, 29 Nov 2026; `gitleaks` not run)
- [x] `LICENSE` is AGPL-3.0-or-later (or MIT, if he chose the alternative in `LICENSING.md` before accepting contributions) (verified 29 Nov 2026)
- [x] `README.md` has what it is, screenshots or a short GIF, local run steps, stack, licence badge (29 Nov 2026; screenshots are a marked placeholder, see README)
- [ ] Topics/tags: `instagram`, `creators`, `nextjs`, `open-source`, `reels`, `tiktok`, `youtube-shorts`
- [ ] Decide public vs private: go **public** the day he is willing to have traffic, not before dogfood
- [ ] If he wants later relicensing into CreatorOps, **do not merge outside PRs** until `LICENSING.md` (contributor terms) is decided
- [ ] Pin a release (`v0.1.0`) once HEAD is the launched commit

## 3. Product Hunt

- [ ] Hunt prepared: name **NextPart**, tagline in the 60-character spirit of "Ordered series pages for multi-part Reels and Shorts"
- [ ] First comment drafted in `docs/launch-drafts.md`, to post himself (problem: Link a Reel removed 28 Oct 2026; Series not in PK/MENA/EU; this is the companion page; not affiliated with Meta)
- [ ] Gallery: landing, public series page on a phone frame, dashboard analytics, QR/share kit
- [ ] Thumbnail: simple, readable at small size, no Instagram logo used as if it were a partner mark
- [ ] Schedule a Tuesday–Thursday US morning if he cares about ranking; otherwise ship when dogfood is done
- [ ] Link: `https://nextpart.arsalandev.studio` (and GitHub)

He posts the Hunt himself.

## 4. Reddit and similar

Keep it useful, not spammy. One thoughtful post per community, he posts from his own account.

- [ ] r/SideProject — build story, demo GIF, GitHub, honest MVP limits (manual paste, no scraping)
- [ ] r/InstagramMarketing — "Link a Reel is gone, Series is limited; here is a free tool for ordered parts"
- [ ] Optional: r/forhire is the wrong place; r/Entrepreneur or r/makers only if the post is a show-and-tell, not an ad
- [ ] Do not mention Telegram, CreatorOps vapour, or revenue share

## 5. His own channels

- [ ] Pallet reel or carousel: "Instagram gave people Series… just not us 😭" + short link to a real series
- [ ] Nana Dot post if a series exists for her
- [ ] LinkedIn (English): same story, slightly more product-y, link to the app and GitHub. Hashtags only if they still fit his usual style (`#buildinpublic` is enough)
- [ ] Pin the series short link in bio while the first campaign runs

## 6. After it is live

- [ ] Watch Resend bounce/complaint rates and Railway usage for a few days
- [ ] Collect feedback in a single doc or GitHub Discussions; don't add features that break the CreatorOps module boundary
- [ ] If Series rolls out globally, update `docs/CONTEXT.md` and landing copy — keep the cross-platform + email-alert positioning
