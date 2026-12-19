# PlacementTrack

A personal workspace for tracking job and internship applications from a saved role to a decision.

**Author** Eshwar Chowdary T

Job seekers often split a single opportunity across a spreadsheet, calendar and email thread. PlacementTrack keeps the role, recruiter, important dates, notes and status history together. The dashboard highlights where action is due and which applications progressed.

![PlacementTrack landing page](docs/screenshots/landing.png)

## Try it

Open [the local app](http://localhost:5173) after setup. **Explore demo** creates a temporary private workspace with 25 fictional applications. Drag the grip on a pipeline card, check its history and refresh. Register a separate account for an empty persistent workspace. Log out before switching workspaces. Demo company names and marks are illustrative. Example meeting links point to example.com.

## What works

- Registration, sign-in, cookie sessions, password changes, profile editing and logout
- Application search, sort, pagination, combined filters, duplicate warnings, editable details, history and confirmed deletion
- Seven pipeline stages, pointer dragging, keyboard-friendly selectors, optimistic moves and rollback
- Local calendar, mobile agenda, meeting links, preparation, assessment and follow-up deadlines
- In-app reminders with read receipts, activity windows, status distribution, funnel and CSV downloads
- Responsive layout, light and dark themes, reduced motion, native dialogs and global search with Ctrl/Command + K

![Overview with relative-date demo data](docs/screenshots/dashboard.png)

[Pipeline](docs/screenshots/pipeline.png) · [Dark theme](docs/screenshots/dark.png) · [Tablet](docs/screenshots/Overview820.png) · [Phone](docs/screenshots/Overview390.png) · [Mobile applications](docs/screenshots/Applications390.png)

These are browser captures of the running application. Test runs regenerate them and dates can change.

## Stack and architecture

React 19 and Vite 7 use JavaScript, Tailwind CSS 4 and CSS design tokens with locally served Inter. React Router manages routes. React Hook Form and Zod validate input. Lucide, Framer Motion, Recharts and DnD Kit provide icons, animation, charts and dragging. The API uses Node, Express 5, Mongoose 9, MongoDB, bcrypt, JWT, Helmet, CORS and express-rate-limit. Testing uses Vitest, React Testing Library, Supertest and Playwright.

```mermaid
flowchart LR
  Browser[React routes and forms] --> Client[Central fetch client]
  Client -->|JSON and HttpOnly cookie| Express[Express API]
  Express --> Guard[Origin check and authentication]
  Guard --> Routes[Account, application and report handlers]
  Routes --> ODM[Mongoose]
  ODM --> DB[(MongoDB)]
  Shared[Shared Zod schemas and business rules] --> Browser
  Shared --> Routes
```

Development uses a Vite proxy. Production uses Express to serve the built client and API from one origin. The client retrieves owned records in pages of 100 and uses the same calculation functions as the reporting APIs. Successful changes update React state and refresh reminders.

```text
client/
  public/mark.svg          Product mark
  src/
    App.jsx, api.js        Routing, account state and network requests
    components/            Shell, editor, shared controls and charts
    pages/                 Landing, accounts and workspace views
    styles.css             Tokens, responsive styles and motion
server/
  src/                     Configuration, models, auth, REST routes and startup
  tests/                   Supertest, logic tests and browser-test server
shared/                    Validation, date and reporting rules, sample generator
e2e/                       Playwright workflows
docs/screenshots/          Actual browser screenshots
```

### Data design

| Collection | Stored data | Indexes and ownership |
| --- | --- | --- |
| users | Name, normalized email, bcrypt hash for registered users, token version, optional demo expiry | Unique email and TTL on expiresAt |
| applications | Owner, company, title, status, priority, dates, optional role and contact fields, embedded history | Owner, owner/date/id, owner/status/date, demo TTL |
| notifications | Read receipts with owner, application and event key | Unique owner/key, demo TTL |

Mongoose timestamps track writes. A status and its new history entry are saved together. Optimistic concurrency detects overlapping document saves. Requests derive ownership from the authenticated user. Foreign application IDs return 404. Demo records expire after 24 hours, with asynchronous TTL cleanup.

### Business rules

- Total counts all records. Active means Applied, Assessment or Interview. Stat changes compare the number of records dated in the latest seven local calendar days and the preceding seven by **current** status. They appear when the previous period has data.
- Application dates and deadline days use YYYY-MM-DD. Interviews are UTC instants displayed in local time. The client sends an IANA zone in X-Time-Zone for server reminders. The API defaults to UTC for calendar events when absent.
- Analytics uses inclusive application-date filters. A record counts as submitted once it has any non-Saved status. A role that returns to Saved still counts. Set the application date to the actual submission date when promoting a bookmark. Activity counts submissions by that field. The activity window ends at the selected end date or today.
- Interview and offer rates count distinct submitted records that reached each respective stage, divided by submitted records. A direct offer can skip interview. Rates are zero for an empty denominator. Sources, monthly totals, employment and work modes use submitted records. Empty categories appear as Unspecified. Status breakdown includes bookmarks.
- Follow-ups notify on the day. Other scheduled events notify from three calendar days ahead. A date-only task becomes overdue after its day ends. Past interviews leave reminders. Rejected and withdrawn applications leave the calendar. Clear completed deadlines in Edit. A receipt belongs to one application, event type, timestamp and due/late state. Reminders refresh every minute and after edits.
- CSV contains application fields, with doubled quotes, quoted cells and an apostrophe prefix for formula-like content. Settings exports all records. Analytics exports its selected date range.

## Setup

Use Node 22.13+ or 24+ with npm, MongoDB 8 locally or a MongoDB Atlas database, and Chrome for browser tests. The recorded run used Node 25.9.0, npm 11.21.3 and MongoDB 8.0.21 on macOS. Run commands in the project root. The dependency manifest is shared by client and server.

```sh
npm install
# For a fresh checkout only, create .env with a unique secret
node --input-type=module -e "import fs from 'node:fs'; import {randomBytes} from 'node:crypto'; fs.writeFileSync('.env',fs.readFileSync('.env.example','utf8').replace('JWT_SECRET=', 'JWT_SECRET='+randomBytes(48).toString('hex')),{flag:'wx',mode:0o600})"
```

The command refuses to overwrite an existing .env. This workspace already has one. For reproducible clean installs use `npm ci` with the lockfile.

| Variable | Development value or requirement |
| --- | --- |
| MONGODB_URI | mongodb://127.0.0.1:27017/placementtrack |
| JWT_SECRET | Unique random secret, at least 32 characters. Generate separately per environment. |
| APP_ORIGIN | http://localhost:5173 with no trailing slash. Match the URL in the browser exactly. |
| PORT | 4100 for Express, also read by the development proxy |
| NODE_ENV | development locally, production for HTTPS deployment |

### MongoDB options

**Local** — Use an existing local MongoDB service on 27017, or start a dedicated process in a separate terminal from this directory. Only start one process on that port.

```sh
mkdir -p .data
mongod --dbpath "$PWD/.data" --bind_ip 127.0.0.1 --port 27017 --nounixsocket
```

Keep it running. The local configuration assumes a private development machine. Never expose this unauthenticated listener to the network.

**Atlas** — Create a cluster, give a dedicated database user read/write access to placementtrack, allow only the application's outbound IPs, and copy the driver connection string into MONGODB_URI. Include the database path and percent-encode credentials. For example, use `mongodb+srv://USER:PASSWORD@HOST/placementtrack?retryWrites=true&w=majority` with your own values. Keep all credentials outside Git. Automated tests always use a separate local MongoDB server on 27017 even if development uses Atlas.

### Start

```sh
npm run dev
```

Visit [localhost:5173](http://localhost:5173). The [health endpoint](http://localhost:5173/api/health) reports the MongoDB connection. If startup fails, check the URI, listener, credentials, IP allowlist and ports. Restart development after changing environment settings.

```sh
npm run seed
```

Seeding is optional. It creates an isolated, expiring sample user and 25 applications for database inspection and prints the owner ID. There is no shared demo password. The browser's Explore demo action independently runs the same generator for a new account on each visit. Neither path touches registered users.

## REST API

All paths below start with `/api`. Success uses `{ "data": ... }`, errors use `{ "error": "..." }`. CSV is a file response. Send JSON, the session cookie, and `X-PlacementTrack: 1` on mutations. The server rejects an unexpected browser Origin and allows credentialed CORS only for APP_ORIGIN. Login, registration, demo creation and password changes share a 40-request per IP limit over 15 minutes.

| Method | Path | Input or result |
| --- | --- | --- |
| GET | /health | Database connectivity |
| POST | /auth/register | name, email, password, confirm |
| POST | /auth/login | email, password |
| POST | /auth/demo, /auth/logout | Create isolated account or clear cookie |
| GET | /auth/session, /auth/me | Optional session or required authenticated profile |
| PATCH | /users/profile, /users/password | name or current, password, confirm |
| GET | /applications | items, page, limit, pages, total |
| POST | /applications | company, title, date, priority, status plus optional fields in shared/schema.js |
| GET, PATCH, DELETE | /applications/:id | Read, partially edit or remove one record |
| PATCH | /applications/:id/status | status |
| GET | /applications/export | Filtered CSV |
| GET | /dashboard/summary, /analytics | Counts, distribution, conversion and grouped data |
| GET | /dashboard/activity | days of 7, 30 or 90 and optional end date |
| GET | /calendar/events, /notifications | Calendar or actionable reminders |
| PATCH | /notifications/:id/read, /notifications/read-all | Persist read receipts |

List parameters include q, status (including Active), priority, mode, type, source, from, to, page, limit (1–100), sort (date, company, title, priority, status, updatedAt) and order (asc or desc). Example — `GET /api/applications?status=Interview&sort=date&order=desc&page=1&limit=10`. Calendar notification IDs should be URL-encoded. Clients receive 400 for invalid input, 401 for missing credentials, 403 for a rejected origin, 404 for a missing record, 409 for conflicts and 429 for rate limits.

## Verification

```sh
npm run lint
npm run build
npm run test:unit
npm run test:e2e
npm test
```

The last command runs both suites. Use Chrome or install Chromium with `npx playwright install chromium` and set `PW_CHANNEL=chromium`. Keep ports 4199 and 5199 free. Tests create randomly named pt_test_ databases on the local loopback instance and drop those test databases on teardown. They need permission to create and drop test databases. No production URI is used.

| Check executed on 19 December 2026 | Result |
| --- | --- |
| npm run seed | 25 records created |
| ESLint | Passed |
| Vite production build | Passed. Rollup reported ignored annotations in Zod. |
| Vitest | 20 passed across 3 files |
| Playwright in Chrome | 4 passed |

Browser coverage includes demo CRUD, dashboard counts, refresh persistence, a physical pointer drag, forced rollback, notification read state, registration, login, logout, scheduling, CSV download, mobile preview and expired-session recovery. Desktop, tablet and phone checks included widths of 1440, 820, 390 and 360 CSS pixels. Firefox, Safari, hosted deployment and Atlas connectivity were not tested.

## Publishing and deployment

Review the assessment's sharing rules before choosing repository visibility. Create an empty GitHub repository and replace the placeholder remote. The current local workspace is already initialized on main.

```sh
git status --short
git check-ignore .env node_modules/ .data/ client/dist/
git add .
git diff --cached --stat
git commit -m "Build PlacementTrack with MongoDB and browser tests"
git remote add origin https://github.com/YOUR_ACCOUNT/YOUR_REPOSITORY.git
git push -u origin main
```

For deployment, use a Node web service with the repository root as working directory, Atlas with restricted access and a TLS-terminating HTTPS endpoint. Set NODE_ENV=production, APP_ORIGIN to the exact public HTTPS origin, a fresh JWT_SECRET and MONGODB_URI in the service's secret settings. Use the platform's PORT. Build with `npm ci --include=dev && npm run build` and start with `npm start`. Express serves client/dist, including deep links. Check /api/health, secure cookies, account isolation and a refresh after editing. Use a trusted proxy configuration appropriate to your provider before relying on per-client IP limits behind a proxy. Do not run Vite in production.

## Limitations and next steps

The UI loads a user's full history in batches, suitable for personal job searches. Large accounts would benefit from server-driven views and aggregation. Other tabs require refresh for application changes. Notifications are in-app only and each role has one date per event type. Read receipts are generated on demand. Logout clears the browser cookie. Password changes invalidate earlier session versions. Production scaling would need shared rate-limit storage, deployment-specific proxy handling, monitoring, database backups and measured query plans. Future work could include multiple interview rounds and calendar integrations.

## AI development experience

Codex assisted with the implementation, shared schemas, UI, test authoring, debugging, local execution, screenshots and documentation. During verification, an incompatible testing dependency was pinned, the Calendar test was scoped to the intended navigation link, and chart code was split out of the initial bundle. The dashboard uses explicit rules, with no model inference.

**Frigga Code0 — to be completed personally by Eshwar**

Code0 has not been used in this implementation. Follow [CODE0_TASKS.md](CODE0_TASKS.md) and add dates, actual prompts, accepted or rejected advice, validation and relevant commits here after completing the activities.

[Interview walkthrough and 25 questions](PROJECT_EXPLANATION.md)
