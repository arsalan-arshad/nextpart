# Deploy NextPart on Railway

Primary host: **https://nextpart.arsalandev.studio**  
Short host: **https://np.arsalandev.studio** (share links, QR, captions)

Both hostnames should point at the **same** Railway service. The app chooses behaviour from `Host` and from `NEXT_PUBLIC_APP_URL` / `NEXT_PUBLIC_SHORT_URL`.

Arsalan owns the Railway account and the `arsalandev.studio` DNS. Agents prepare the repo and the exact DNS records; they do not log into Railway or the registrar unless he asks, and they never publish or buy domains.

## 1. What you need

- A GitHub repo with this project (private until launch is fine)
- A Railway project on his existing account (Hobby is enough)
- Access to DNS for `arsalandev.studio` (registrar or wherever the zone is hosted)
- A Resend account on the free tier, with `arsalandev.studio` verified (SPF, DKIM, and a basic DMARC record)
- Optional: a Cloudflare R2 bucket (or other S3-compatible store) for caching part thumbnails

Local preview does not need custom domains: `http://localhost:3000` for both app and short URL is fine.

## 2. Railway project

1. Create a new Railway project, e.g. `nextpart`.
2. Add a **PostgreSQL** plugin/service. Copy the `DATABASE_URL` Railway provides.
3. Add a **GitHub** service from this repo (root is the Next.js app after M0). Railway should detect Next.js, run `pnpm install` and `pnpm build`, and start with `pnpm start` (or the default Next start).
4. Set the Node version to **22** with `"engines": { "node": ">=22" }` in `package.json` and `.nvmrc` (keep them consistent). Railway's default builder is Railpack, which reads these; do not rely on a `NIXPACKS_NODE_VERSION` variable.
5. Run migrations **before** each new version takes traffic, using Railway's **Pre-deploy Command**: open the web service, then **Settings**, then **Deploy**, and set **Pre-deploy Command** to:

   ```bash
   pnpm db:migrate
   ```

   Railway runs it after the build and before the new version starts. If it fails, the deployment stops and the old version keeps running. It uses the service's own variables and the private network, so `DATABASE_URL` works as is. Set **Pre-deploy Timeout** to something like 300 seconds. `drizzle-kit` is a normal dependency so it is present in the deployed image. Never run `drizzle-kit push` in production.

6. If you add the email outbox cron (M3), create a Railway Cron that `GET`s or `POST`s `/api/internal/send-outbox` on a short interval (e.g. every minute) with header `Authorization: Bearer $INTERNAL_CRON_SECRET`.

### Build and start (expected)

```text
Install:  pnpm install --frozen-lockfile
Build:    pnpm build
Start:    pnpm start
Pre-deploy: pnpm db:migrate
```

If the app lives at the repo root, no root-directory setting is needed. If you later move it, set the Railway root directory accordingly.

## 3. Environment variables

Set these on the **web** service in Railway. See `.env.example` for the full list and comments. Production values:

```text
NODE_ENV=production
DATABASE_URL=                 # from the Railway Postgres plugin (internal URL preferred)
AUTH_SECRET=                  # openssl rand -base64 32
AUTH_URL=https://nextpart.arsalandev.studio
NEXT_PUBLIC_APP_URL=https://nextpart.arsalandev.studio
NEXT_PUBLIC_SHORT_URL=https://np.arsalandev.studio
RESEND_API_KEY=
EMAIL_FROM=NextPart <noreply@arsalandev.studio>
INSTAGRAM_OEMBED_TOKEN=       # optional; leave empty if you do not have a Meta token
INTERNAL_CRON_SECRET=         # 32+ characters, openssl rand -base64 32 (if outbox cron is enabled)

# Optional admin moderation area (/admin). Both required, otherwise /admin is a 404.
ADMIN_EMAIL=
ADMIN_PASSWORD_HASH=         # from `pnpm admin:hash` (run locally; paste only the hash into Railway)

# Optional public values (inlined at build time)
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=   # only if you verify Search Console with the HTML tag
NEXT_PUBLIC_BING_SITE_VERIFICATION=
NEXT_PUBLIC_CONTACT_EMAIL=    # shown on privacy/terms; falls back to GitHub issues when empty
NEXT_PUBLIC_GITHUB_URL=       # footer link; defaults to https://github.com/arsalan-arshad/nextpart
NEXT_PUBLIC_POSTHOG_KEY=      # optional, see PostHog below; empty keeps analytics off
NEXT_PUBLIC_POSTHOG_HOST=     # optional, e.g. https://eu.i.posthog.com

# Optional thumbnail storage (Cloudflare R2 or S3-compatible), see the end of this file
S3_ENDPOINT=
S3_BUCKET=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_PUBLIC_URL=
S3_REGION=auto
```

Notes:

- Use Railway's **private/internal** `DATABASE_URL` when the web service talks to Postgres inside the same project; it is faster and free of egress surprises. The public URL is for laptops only.
- `NEXT_PUBLIC_*` values are baked in at **build** time. If you change them, trigger a rebuild.
- `AUTH_URL` must be the canonical https origin (the primary subdomain), not the `*.up.railway.app` URL, once custom domains work — otherwise magic-link redirect URLs will be wrong.
- Until custom domains are live, you may temporarily set `AUTH_URL` and the public URLs to the Railway-generated `*.up.railway.app` host so you can sign in and test. Switch them the same day you attach DNS.

## 4. Custom domains and DNS

In Railway, open the web service → **Settings → Networking / Custom domains** and add:

1. `nextpart.arsalandev.studio`
2. `np.arsalandev.studio`

Railway will show a CNAME target (typically something like `xxxxx.up.railway.app`, or a project-specific hostname they display in the UI). Use **exactly** the target Railway shows.

In the `arsalandev.studio` DNS zone, create:

| Type  | Name       | Target                         | TTL    |
|-------|------------|--------------------------------|--------|
| CNAME | `nextpart` | `<railway-target>`             | 300–3600 |
| CNAME | `np`       | `<the same railway-target>`    | 300–3600 |

Do **not** add an apex `@` record for this app. Do not point `www` unless you also add it in Railway (not required).

After DNS answers, Railway issues certificates automatically. Check:

```bash
# Should eventually include the Railway CNAME target
dig +short nextpart.arsalandev.studio CNAME
dig +short np.arsalandev.studio CNAME

curl -sI https://nextpart.arsalandev.studio
curl -sI https://np.arsalandev.studio
```

Expect HTTP 200 on `/` for the primary host, and a 302 from `https://np.arsalandev.studio/` to the primary landing page (handled by `proxy.ts`; the redirect is already live from M0).

### Common DNS pitfalls

- Cloudflare "orange cloud" proxy is usually fine, but if Railway's certificate issuance fails, set the records to **DNS only** (grey cloud) until the cert is issued, then re-enable the proxy if you want it.
- If the zone already has a conflicting `nextpart` or `np` record, replace it only after confirming it is unused.
- Changing CNAMEs can take a few minutes (sometimes longer). Do not keep editing targets in a loop.

## 5. Resend domain

1. In Resend, add `arsalandev.studio` (or a subdomain such as `mail.arsalandev.studio` if you prefer to isolate email DNS).
2. Add the SPF, DKIM and any CNAMEs Resend shows. Add a DMARC TXT if you do not already have one (`v=DMARC1; p=none; rua=mailto:you@your-email` is a cautious start — Arsalan should pick the rua address).
3. Set `EMAIL_FROM` to an address on the verified domain (`noreply@arsalandev.studio` is the default in `.env.example`).
4. Send a test magic link to himself before launch.

**Alternatives if Resend is awkward:** Brevo (free daily quota) or Postmark (excellent deliverability, not free at volume). Keep the `Mailer` port so the provider is swappable. Do not use a personal Gmail SMTP for production.

## 6. Optional object storage

Thumbnail storage is optional. Without S3 env, the app keeps the original thumbnail link (pasted image URL or fetched oEmbed/OG thumbnail).

Cloudflare R2 free tier is the preferred option (S3 API, no egress fees on R2's own terms). Create a bucket, an API token, and a public development URL or custom domain, then fill the `S3_*` variables. If you expose the bucket publicly, restrict it to image objects and do not allow listing.

## 7. Local development

```bash
pnpm install
cp .env.example .env.local
# Fill DATABASE_URL (local Postgres or Railway's public dev URL — prefer a local/docker Postgres)
# AUTH_SECRET=$(openssl rand -base64 32)
pnpm db:migrate
pnpm db:seed   # after M1
pnpm dev
```

A `docker compose` Postgres in the repo is welcome during M0 if it stays optional and documented. Do not require Docker if a `DATABASE_URL` is already set.

## 8. Health after deploy

- `https://nextpart.arsalandev.studio/` loads over HTTPS.
- Magic-link email arrives and returns to the primary origin, not `*.up.railway.app`.
- `https://np.arsalandev.studio/{validShortCode}` 302s to `/@handle/slug` on the primary host (from M2).
- Migrations have run (a fresh deploy of a schema change does not 500).
- No secrets in logs or client bundles (search the built client for `RESEND_`, `AUTH_SECRET`, `DATABASE_`).

## 9. Cost posture

Stay on free/hobby:

- Railway Hobby: web + Postgres. Sleep or usage limits are acceptable for early dogfood; upgrade only if the app is public and hitting quotas.
- Resend free tier for transactional mail. If you approach the daily cap, stop fan-out and tell Arsalan; do not silently switch to a paid plan.
- No paid analytics, no paid LLM, no video CDN (we do not host video).

## PostHog (optional)

Create a free PostHog project, then in Railway set `NEXT_PUBLIC_POSTHOG_KEY` (project API key, `phc_…`) and, for an EU project, `NEXT_PUBLIC_POSTHOG_HOST=https://eu.i.posthog.com`. `NEXT_PUBLIC_*` values are inlined at build time, so redeploy after changing them. Leave the key empty to keep analytics off.

## Follow emails: outbox cron

`part_added` mail is queued in `email_outbox` when a part is added to a published series and sent by `POST /api/internal/send-outbox`. Set `INTERNAL_CRON_SECRET` (e.g. `openssl rand -base64 32`) in Railway; the route returns 404 until it is set.

Create a Railway **Cron** service (schedule `*/5 * * * *`) with this start command:

```sh
curl -fsS -X POST -H "Authorization: Bearer $INTERNAL_CRON_SECRET" "$NEXT_PUBLIC_APP_URL/api/internal/send-outbox"
```

Failures retry with backoff (15 min x attempt, max 5), then stay in the table with `last_error` for a manual look. Rows are skipped (not sent) if the follower unsubscribed or the series was unpublished meanwhile.

Unsubscribe links are signed with `AUTH_SECRET`; **rotating `AUTH_SECRET` invalidates unsubscribe links in emails already sent**, so rotate before real followers exist.

## Runtime services and free-tier assumptions

| Service | Used for | Assumption |
|---|---|---|
| Railway Hobby | Web service, Postgres, Cron (outbox) | Small monthly credit; upgrade only if quotas are hit |
| Resend (free) | Sign-in, follow confirmation and new-part mail | Daily cap on the free tier; stop fan-out near the cap rather than upgrading silently |
| PostHog Cloud (free, optional) | Product analytics on landing, sign-in and creator pages | Off unless `NEXT_PUBLIC_POSTHOG_KEY` is set |
| Meta oEmbed (optional) | Instagram titles and covers | Not needed: Meta no longer returns a title or image, so Instagram covers are uploaded by the creator |
| Cloudflare R2 (optional) | Copies part thumbnails so Instagram CDN links cannot expire | Free tier (10 GB, no egress fees); leave `S3_*` empty to skip |

No paid SDKs, no paid analytics, no LLM calls, and no video hosting.

## Thumbnail storage (Cloudflare R2, optional)

Instagram thumbnail links are temporary. With the `S3_*` variables set, a thumbnail is copied into your bucket when a part is saved, and the page uses the permanent link. Without them everything still works and the original link is kept.

1. Cloudflare dashboard, R2: create a bucket (for example `nextpart-media`).
2. Make it publicly readable: connect a custom domain such as `media.arsalandev.studio` (recommended), or enable the `r2.dev` URL for testing.
3. R2, Manage API tokens: create a token with **Object Read & Write** limited to that bucket.
4. In Railway set:
   - `S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com`
   - `S3_BUCKET=nextpart-media`
   - `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` from the token
   - `S3_PUBLIC_URL=https://media.arsalandev.studio` (no trailing slash)
   - Public pages and the editor load these images through the app itself (`/media/thumbs/<name>`), which streams them from `S3_PUBLIC_URL`, because some visitors' networks reset connections to the Cloudflare-proxied media host in Chrome. The saved links in the database still point at `S3_PUBLIC_URL`, and the browser falls back to that link if `/media` fails.
   - `S3_REGION=auto`
   - Optional, so a deleted or replaced image stops loading right away: `CLOUDFLARE_ZONE_ID` and `CLOUDFLARE_API_TOKEN` (a token with only the "Cache Purge" permission on the zone that serves `S3_PUBLIC_URL`). Without them the object is still deleted from R2, but Cloudflare's edge can keep serving its cached copy for a while.
5. Redeploy. To move thumbnails that already exist, run `pnpm thumbs:cache` once with the same variables in your local `.env.local`.

Creators can also upload a cover for a part (the dashboard shows the button for Instagram parts, and for any part whose preview failed). Uploads are checked by content (JPEG, PNG, WebP or iPhone HEIC, up to 6 MB, shrunk to at most 1280 px), re-encoded to WebP (this removes location and camera data) and limited to 30 per creator per hour. They need the same `S3_*` variables; without them the button reports that uploads are not set up.

Only https image links on public addresses are copied (no redirects, 2.5 MB cap, JPEG/PNG/WebP/GIF). Files are stored by content hash, so duplicates cost nothing.



## Admin moderation

Anyone can report a series or account from its public page (`/report`). Reports land in `/admin` (sign in with `ADMIN_EMAIL` and the password behind `ADMIN_PASSWORD_HASH`). From there you can dismiss a report, hide a series (it returns 404 and leaves the sitemap), or suspend an account (all its series are hidden and it cannot publish).

1. Locally run `pnpm admin:hash`, type a password of 12+ characters, and copy the printed `scrypt:...` value.
2. In Railway set `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH`, then redeploy. Changing either value or `AUTH_SECRET` signs the admin out.
3. Open `/admin/login`. Sign-in is limited to 8 attempts per 15 minutes per address.

Restoring a suspended account un-hides all of its series, including any hidden individually before.

### Accounts and password

`/admin/accounts` lists every account with its email, handle, join date, series, followers and report count. Search by email, handle or name, and filter to suspended or verified accounts. Open an account to see its full data and series. You can suspend it before anyone reports it, hide single series, or add or remove the Verified badge.

`/admin/password` changes the admin password. The new one is stored in the database and replaces `ADMIN_PASSWORD_HASH`; other admin sessions are signed out. If you forget it, run `pnpm admin:hash` and put the new hash in Railway: a changed hash there takes over again.

### Verification requests

Creators can ask for a Verified badge from their dashboard. Each request shows a code like `nextpart-k3m9qx`. In `/admin/verifications`, open the creator's profile link, check the code is in the bio, then approve or reject.

### Cleaning up replaced and abandoned uploads

- Replacing or clearing a cover, or deleting a part or series, removes the old file from the bucket when nothing else uses it.
- If a creator uploads a picture and then picks another before saving, the first one is deleted right away.
- Pictures uploaded and never saved are removed by a sweep that runs about once an hour inside the existing outbox cron call (`/api/internal/send-outbox`, response field `sweptUploads`). It only deletes uploads older than 24 hours that no series or part uses. No extra Railway service is needed.
- iPhone HEIC photos are converted to WebP on upload (limit: 6 MB file, about 40 megapixels).

## Visitor analytics and places

- Creators see unique visitors, where they came from (short link, QR code, Instagram, TikTok, YouTube, direct and so on), and top countries and cities on each series' Analytics page. You see site-wide totals at **Admin, then Analytics**, and each account's recent sign-ins (time and approximate place) on its page under **Accounts**.
- Short links are tagged `?src=short`; the QR code on the Share page is tagged `?src=qr`. QR codes made before this change point at the plain short link and are counted as "Short link".
- Places come from the request's IP address, looked up in the bundled DB-IP Lite database (`@ip-location-db/dbip-city-mmdb`, about 135 MB in `node_modules`, loaded on first use) and then discarded. Nothing needs configuring. If the site is later put behind Cloudflare, its `cf-ipcountry` and `cf-ipcity` headers are used first.
- Places are approximate; the city is often wrong. The data attribution to DB-IP is on the Privacy page. Update the package now and then (`pnpm up @ip-location-db/dbip-city-mmdb`) to refresh the data.
- Views recorded before this change have no source or place.

## Search engines and AI search

The app already serves `/sitemap.xml` (home, FAQ, how it works, and every visible published series and creator page), `/robots.txt` (search and AI crawlers allowed on public pages; dashboard, API, admin and report pages blocked), `/llms.txt`, page titles, canonical URLs, Open Graph cards and structured data. Nothing can guarantee indexing or ranking, but these are the steps only you can do:

1. Google Search Console: add the property `nextpart.arsalandev.studio`. Easiest is the **Domain** property with a DNS TXT record at your DNS host. Alternatively choose the HTML tag method and put the value in `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, then redeploy.
2. Search Console, Sitemaps: submit `https://nextpart.arsalandev.studio/sitemap.xml`.
3. Optional: Bing Webmaster Tools, import from Search Console, same sitemap.
4. Publish at least one real series first, since an empty site gives crawlers little to index. Share the series link from your profiles; links from real pages are the main way new sites get found.
5. After a few days, check Search Console, Pages, for "Discovered" or "Crawled, not indexed" and tell me what it shows.
