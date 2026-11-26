# MyVol Admin

The staff control centre for the MyVol app: dashboards, analytics, moderation, content, members,
security and system health. Next.js 16 (App Router, JavaScript), plain CSS with the app's tokens,
Recharts for charts, lucide icons.

## Run it locally

```bash
npm install
# the MyVol API must be running (myvolapp_backend, default http://localhost:3000)
npm run dev            # http://localhost:3002
```

Point it at another API with `API_ORIGIN`:

```bash
API_ORIGIN=http://localhost:3005 npm run dev     # PowerShell: $env:API_ORIGIN='http://localhost:3005'; npm run dev
```

Sign in with a MyVol account that has the **Reviewer** or **Admin** role. The first admin is made on the
server: `npm run user:role -- <username> ADMIN` (in `myvolapp_backend`). After that, admins give roles
from **Staff & roles**. With the e2e seed (`npm run db:seed:e2e`), `e2e_admin` / `Volunteer@2026` works.

## How it talks to the API

The browser only ever calls this app. `next.config.mjs` rewrites `/api/v1/*` and `/uploads/*` to
`API_ORIGIN`, so:

- no CORS setup is needed on the API;
- the API's refresh-token cookie (HTTP-only, path `/api/v1/auth`, SameSite=Strict) is first-party, so a
  page reload signs you back in (`POST /auth/refresh`);
- the access token lives only in memory (`lib/api.js`); a 401 triggers one shared refresh, then a retry.

The admin endpoints are documented in `myvolapp_backend/README.md` → "Admin panel API" and decision D83.

## Pages

| Section | Page | Who |
|---|---|---|
| Dashboard | Overview (`/`): waiting work, key numbers, impact, 30-day trend, causes, top posts/volunteers, newest members, latest reports, recent staff actions | staff |
| | Analytics (`/analytics`): 7 days–1 year, growth, audience, content & impact, retention cohorts, safety; CSV export | staff |
| Moderation | Review queue, Reports, Ripple checks, User feedback (bug reports & ideas) | staff (suspend: admin) |
| Content | Posts & reels (table/grid, filters, detail page), Comments, Stories, Hashtags | staff |
| Engage | Announcements (`/announcements`): write a message with an optional picture (drag and drop) and a live phone preview, pick everyone or a group (city, causes, staff, new / active / inactive members) with a live reach count, send a test to yourself, send now or schedule; history with open rates; send early, cancel, withdraw, use again | admin |
| People | Members (search, filters, full profile, account tools), Staff & roles | admin |
| System | Security log, Audit log, System health | admin |
| Support | How to use (a plain-language guide for the team) | staff |

Every action goes through a confirm dialog that explains what will happen and asks for a reason
(with ready-made choices). Filters live in the URL, so a filtered list can be shared with a colleague.
Light/dark mode is in the top bar.

## Layout

```
app/
  layout.js            fonts, AuthProvider, FeedbackProvider (toasts + confirm dialog)
  login/               sign-in page
  (panel)/             everything behind sign-in (Shell = sidebar + top bar)
    page.js            Overview
    analytics/ moderation/{review,reports,ripple,feedback}/ content/{posts,comments,stories,hashtags}/
    users/ staff/ security/ audit/ system/ help/
components/
  Shell.js             sidebar (role-aware, live counters), top bar, AdminOnly
  ui.js                cards, stats, badges, tables, pager, search, tabs…
  charts.js            trend/bar/donut/sparkline wrappers around Recharts
  actions.js           every staff action (approve, reject, suspend…) + media viewer
  ReportCard.js        one report with its target and buttons
  feedback.js          toasts and the confirm-with-reason dialog
lib/
  api.js auth.js useApi.js useCursorList.js format.js
```

## Deploy

`output: 'standalone'`, so the Dockerfile builds a small Node image:

```bash
docker build -t myvol-admin .
docker run -p 3002:3002 -e API_ORIGIN=https://api.myvol.org myvol-admin
```

Environment:

| Variable | Default | Meaning |
|---|---|---|
| `API_ORIGIN` | `http://localhost:3000` | The MyVol API (no trailing `/api/v1`). Read at **build time** by the rewrites, so set it for `next build` too |
| `NEXT_PUBLIC_SITE_URL` | `https://myvol.org` | Public site, for "Public page/profile" links |

Suggested host: `admin.myvol.org`, behind HTTPS. Because it is staff-only, consider also limiting it by
IP or putting it behind Cloudflare Access. The panel sends `X-Robots-Tag: noindex`.
