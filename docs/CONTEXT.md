# NextPart context

Background for coding agents and for humans coming back to the project later. Facts below were gathered in November 2026 and should be re-checked if you are building substantially later.

## 1. Why this product exists

Arsalan wanted to get a "playlist / parts" feature into the Instagram app itself: creators post videos in parts, and Instagram should stitch them into a playlist. That cannot be contributed as a patch — Instagram is closed source. The realistic paths were in-app feedback, posting at Adam Mosseri, or shipping a mock.

While checking whether Meta already had the feature, it turned out they do (in test). Shipping a **companion page** for the countries and creators left out is the better move. NextPart is that companion. It launches as its own open-source app so it can build a name before **CreatorOps** (his later creator-ops product) exists. When CreatorOps is ready, NextPart should become a module, not a rewrite.

## 2. Instagram and Meta — what already exists

### Link a Reel (shipped, then removed)

- Instagram introduced **Link a Reel** in **August 2025**, so a creator could attach Part 2 to Part 1 inside the app.
- It was **removed on 28 October 2026**.
- After that date, creators who relied on in-app "next part" links lost the native path. This is the immediate hook for NextPart's launch content.

### Series (limited test, not a global feature)

- Meta has been testing **Series** for episodic Reels on Instagram and Facebook.
- Public reporting: TechCrunch, 2 June 2026, "Meta tests Series for episodic Reels on Instagram and Facebook" — [techcrunch.com/2026/06/02/meta-tests-series-for-episodic-reels-on-instagram-and-facebook/](https://techcrunch.com/2026/06/02/meta-tests-series-for-episodic-reels-on-instagram-and-facebook/).
- Additional practitioner write-up: [bereel.pro/blog/instagram-series-reels](https://bereel.pro/blog/instagram-series-reels).
- Reported behaviour: creators group existing or new Reels into numbered episodes; a profile tab appears; viewers can watch in order and resume.
- Reported availability at the time of that coverage: **selected creators in the United States, Mexico and India**. No public application form. **Not visible in Pakistan** (and not something to assume in MENA or Europe).
- NextPart must **not** claim to be Instagram Series, or to officially partner with Meta.

### APIs and terms (why the MVP is manual paste)

- The Instagram Graph API / Content Publishing API does not let a third-party app read **another user's** Reels for a link-in-bio style product the way a logged-in official app can. Even for the creator, meaningful access usually requires a professional account, a Meta app, review, and permissions that are easy to get wrong.
- **Instagram oEmbed** exists but typically needs a Meta developer token and only works for public media. It will fail often enough that a manual title + cover path is mandatory.
- TikTok and YouTube publish public oEmbed endpoints that usually work without a special partnership.
- **Do not scrape** Instagram, TikTok or YouTube HTML, do not use unofficial "private API" libraries, and do not download or re-host video files. That is both a terms risk and a cost/abuse risk.
- NextPart only ever stores and displays links the **signed-in creator pastes** (plus metadata they confirm or upload).

If any of the above changes (for example Series goes global, or Link a Reel returns), update this file and the landing-page copy. The product can still be useful as a cross-platform series page (IG + TikTok + Shorts in one list) and as a "new part" email alert, which native Series may not offer.

## 3. Competitors and substitutes

| Tool | What it is | Why it is not the same |
|---|---|---|
| Instagram Series | Native episodic Reels | Limited test geography; Instagram-only; no email "new part" ping we can rely on |
| Link a Reel | Native part-to-part link | Removed 28 Oct 2026 |
| YouTube playlists | Native, excellent | Does not help Instagram or TikTok viewers |
| Linktree, Beacons, Stan.store, bio.site | Link-in-bio hubs | A flat list of links, not an ordered episode list with resume and drop-off |
| Manual "link in bio" + highlight covers | Common workaround | Viewers still hunt; no progress, no funnel, ugly UX |
| Google Drive / Notion lists | Sometimes used by course-like creators | Not shareable as a caption-sized link with covers |

**Positioning:** NextPart is the **ordered series page for short-form parts**, especially for creators who do not have Instagram Series. It is not a generic link-in-bio, not a scheduling tool, and not an official Instagram feature.

Launch markets: **Pakistan, MENA, Europe** first (anywhere Series is missing). English UI for launch; Urdu/Arabic localisation is not in the MVP.

## 4. How this fits Arsalan's other products

- **NextPart** — this app, public, open source, name-building, dogfooded on `@pallet.the.robot` and `@nanadotsays`.
- **CreatorOps** — later product for creator operations. NextPart should be mergable as a feature / module. Keep `src/modules/*` free of NextPart branding and free of Next.js imports. See `AGENTS.md` §8.
- **ClinicOS** — clinical/fitness verticals; not related to this codebase.
- **WildWindow** — wildlife photo forecast; not related.
- **Gatekeeper** — open source, **AGPL-3.0**, Railway, Drizzle, Auth.js, Resend. NextPart follows that operational stack and default licence on purpose.

Because CreatorOps may eventually be commercial, Arsalan (as sole author) can relicense his own code later. If outside contributors are accepted, a contributor licence must be decided first — see [LICENSING.md](../LICENSING.md).

## 5. Brand, domains and dogfood

- Product name: **NextPart** (one word, capital N and P in prose; `nextpart` in handles, packages and hosts).
- Primary site: `https://nextpart.arsalandev.studio`
- Short / share host: `https://np.arsalandev.studio` (caption-friendly).
- Parent domain `arsalandev.studio` is already his. DNS is a CNAME for each subdomain to Railway (see [DEPLOY.md](../DEPLOY.md)).
- Dogfood Instagram pages: [pallet.the.robot](https://www.instagram.com/pallet.the.robot/) and [nanadotsays](https://www.instagram.com/nanadotsays/). The first real series may include Pallet's WinRAR meme / character shorts and Nana Dot shop-floor clips. Use these in local seeds with **placeholder or public links he provides**, never invented media IDs presented as live posts.

## 6. Tone of product copy

- Straight, slightly dry humour is fine (the WinRAR reel energy), but the app UI should be calm and clear.
- Never pretend to be Meta, Instagram, TikTok or YouTube.
- Never claim Series is "unavailable worldwide" if we only know it is a limited test — say it is not available to most creators, and not available in our target regions as of the last check.
- Privacy copy should match what the code actually does (localStorage progress, no viewer accounts, no IP storage, double opt-in email).
