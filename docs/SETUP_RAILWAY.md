# Railway and Claude setup (one-time)

How to connect Claude Desktop to the local project and have Claude in Chrome set up Railway before any code is written. Hosting details live in [DEPLOY.md](../DEPLOY.md). If this file conflicts with DEPLOY.md, fix both in the same change.

- **Name:** NextPart
- **Repo:** `arsalan-arshad/nextpart`
- **Local folder:** `/Users/macbook/work/nextpart-kit`
- **Description:** Ordered series pages for multi-part Reels, TikToks and YouTube Shorts. Share one link or QR so viewers find the next part, resume where they left off, and follow by email. Open source and self-hostable.

## Before you start (Arsalan, manually)

1. Log in to Railway in Chrome.
2. Authorise the Railway GitHub app for the `nextpart` repo.
3. Make sure the Claude in Chrome extension is installed and enabled.

## 1. Connect Claude Desktop to the local project

Menu names may differ by version.

1. Open Claude Desktop and start a new **Code** session.
2. Choose the local folder `/Users/macbook/work/nextpart-kit`. It is already git-initialised with `origin` set.
3. Paste this as the first message:

```text
Read AGENTS.md fully, then docs/ROADMAP.md and docs/ARCHITECTURE.md.
Project: NextPart (repo arsalan-arshad/nextpart, local folder already
git-initialised, origin set, branch main).

Rules for this session:
- Do NOT start prompts/01-scaffold.md yet. I will say "start" when
  Railway and env setup are finished.
- First task: set up Railway using the Claude in Chrome extension,
  following the checklist I give you next.
- Never type or store secrets. I paste secrets into Railway myself.
- Never attach domains or enter billing details until I give you the
  values and say go.
- Work on branches and open PRs. Never push directly to main after
  the first commit.
```

## 2. Railway setup prompt (Claude in Chrome)

```text
Use Claude in Chrome. Start with tabs_context_mcp, then open a NEW tab
for https://railway.com (I am already logged in). Do only the steps
below. Stop and ask me whenever something is not listed.

STEP 1  New project
- Create an empty project named "nextpart".

STEP 2  Postgres
- Add a PostgreSQL database service to the project.
- Do not change its defaults.

STEP 3  Web service
- Add a service from GitHub repo arsalan-arshad/nextpart, branch main.
- The repo has no app code yet, so the first build will fail. That is
  expected. Once the service exists, turn off auto-deploy, or cancel the
  failed deploy, so it doesn't keep retrying. Tell me which you did.

STEP 4  Variables on the web service (non-secret only)
- DATABASE_URL = ${{Postgres.DATABASE_URL}}   (reference variable)
- NODE_ENV = production
- Keep Railway's default builder (Railpack). Do NOT set NIXPACKS_NODE_VERSION;
  Node 22 comes from package.json "engines" and .nvmrc in the scaffold.
- Create these as empty placeholders; I will fill in the values myself:
  NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_SHORT_URL, AUTH_URL, AUTH_SECRET,
  RESEND_API_KEY, EMAIL_FROM, INTERNAL_CRON_SECRET.
  If Railway refuses an empty value, tell me and I will add it.
- Do NOT create S3_* variables (optional, later).

STEP 5  Settings (Settings tab of the web service)
- Build: pnpm install --frozen-lockfile && pnpm build
- Start: pnpm start
- Do NOT set a pre-deploy/release command yet (pnpm db:migrate does not
  exist until M0 is done). Remind me to add it after M0.

STEP 6  Report
- Tell me: project name, service names, the Railway-generated public
  domain if one exists (do not generate one without asking), and anything
  unexpected. Then wait.

Never: attach custom domains, enter billing/payment details, upgrade a
plan, delete anything, or reveal variable values in your messages.
```

## 3. What Claude will ask you for next

| Needed from Arsalan | Where it goes |
|---|---|
| Custom domains `nextpart.arsalandev.studio` and `np.arsalandev.studio` | Claude adds them in Railway. Arsalan creates the two CNAME records in DNS (see DEPLOY.md §4) |
| `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SHORT_URL` | The custom-domain values, or the `*.up.railway.app` URL until DNS works |
| `AUTH_SECRET`, `INTERNAL_CRON_SECRET` | Arsalan runs `openssl rand -base64 32` and pastes each value into Railway himself |
| `RESEND_API_KEY`, `EMAIL_FROM` | Arsalan pastes them into Railway after verifying the domain in Resend |

`NEXT_PUBLIC_*` values are baked in at build time, so changing them needs a rebuild. Fill in every placeholder above before the first real deploy; empty `AUTH_URL` or `AUTH_SECRET` can break the build once the app exists.

## 4. After setup

1. Re-enable auto-deploy on `main` if it was turned off in step 3 of the Railway prompt.
2. Say "start". Claude begins [prompts/01-scaffold.md](../prompts/01-scaffold.md) on a branch and opens a PR.
3. After M0 merges, add the Railway pre-deploy command `pnpm db:migrate` (DEPLOY.md §2).

## Cost note

Railway's free trial is limited, and the Hobby plan is a paid subscription. Check current pricing on railway.com before adding payment details. Claude must never enter billing details.
