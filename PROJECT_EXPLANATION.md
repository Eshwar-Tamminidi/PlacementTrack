# PlacementTrack interview guide

## A short introduction

A student can apply to dozens of roles in one month. A spreadsheet can show the current stage but often loses the journey. For example, an interview that turned into an offer disappears from a simple count of current interviews. PlacementTrack keeps both the current stage and a timestamped history. This makes the board useful today and makes conversion reports meaningful later.

A good demo starts with **Explore demo**. Open a role, drag it to Interview, and then move it to Offer. Reload the page. Open the role again to show its history. Explain why the dashboard's current interview count and Analytics' interview conversion can differ.

## The four parts of MERN

- **MongoDB** stores documents. Each application has a link to its owner and a small list of past statuses.
- **Express** receives requests such as GET /api/applications. It runs checks, calls a handler and sends JSON.
- **React** turns the current data into pages and reusable controls. Updating state makes affected parts of the screen render again.
- **Node.js** runs the Express server and the JavaScript that communicates with MongoDB. Mongoose translates model methods into database operations.

The browser never needs the MongoDB connection string. It calls the same site's API. Vite forwards those requests in development. In production Express serves both the API and the built browser files.

## A reading path through the source

1. Start at `client/src/main.jsx`. It mounts React, the router and reduced-motion support.
2. Read `client/src/App.jsx`. It loads the optional session, chooses public or signed-in routes and stores rows, reminders, modal state and feedback. React context makes common actions available to nested components. The theme is the only application preference stored in localStorage.
3. Follow a button in `components/Layout.jsx` into `components/Editor.jsx`. Shared controls in `components/ui.jsx` standardize fields, dialog behavior and status colors. React Hook Form collects values and the Zod resolver checks them.
4. Follow `client/src/api.js`. Its fetch helper supplies JSON headers, a custom request header and the browser time zone. Same-origin requests automatically carry the cookie. The helper returns the data inside the response or throws an error that the UI can display.
5. Open `server/src/server.js`. It starts listening after configuration and the database connection succeed. `app.js` installs security headers, CORS, cookie and body parsing, write checks, routes and central error handling.
6. Read `auth.js`, `applications.js` and `reports.js` for the handlers. `models.js` describes persistence. `shared/schema.js` checks user inputs, and `shared/logic.js` contains functions that both environments can run.
7. Look at `client/src/pages`. Applications manages filters in the URL. Pipeline provides the board. Schedule builds the month and agenda. Reports presents statistics and analytics. Account contains registration, login and settings. Landing presents an interactive preview.

## The database in plain language

A **User** has a name, normalized unique email, password hash for registered accounts and a session version. A demo instead has a random internal email and an expiry. The API sends a small public profile.

An **Application** belongs to one user. It keeps a company, job title, date, status, priority, optional job and recruiter details, scheduling fields, notes and history. Each history item stores a status and time. Changing the current stage and appending the entry in the same document makes a single save sufficient. Mongoose timestamps describe document creation and modification. A user-entered application date can be earlier than either.

A **Notification** document records a read receipt. The server derives relevant events from application dates and looks for matching receipts. A unique owner and event key prevents repeated reads from creating multiple receipt documents. Demo users, applications and receipts have TTL indexes. MongoDB periodically removes expired records, so authentication also checks expiry.

Useful indexes put owner first because almost every query starts with the signed-in account. The owner/date/id index supports newest-first listing with a stable tie-breaker. A separate index includes status. Substring searches are escaped as literal text and can still scan many records within one account.

## Authentication and security

Registration validates the full name, email, password and confirmation. bcrypt generates a salted hash with cost 12. The app enforces bcrypt's 72-byte input limit. The unique email index handles even two registrations arriving together. Login calls bcrypt.compare and uses one generic error for incorrect credentials.

After successful authentication Express signs a JWT. Its subject identifies the user. The token also carries a version and expiration. Signing lets the server detect altered claims. A token's contents can be read by someone holding it, so it contains no password. The browser keeps it in an HttpOnly cookie called pt. Normal page scripts cannot read that cookie. Secure is enabled in production, SameSite is Lax and the path is /. A regular session lasts seven days. A demo lasts up to one day.

The server verifies the signature, expiration and allowed algorithm. It loads the matching account and version and stores the trusted account on the request. Password changes increment the version and replace the current cookie. Other devices then have old versions. Logout clears the current cookie. A copied token could remain usable until expiry or version change.

A browser can send cookies automatically, which creates a cross-site request forgery risk. Writes require a custom header and reject unexpected browser origins. CORS permits the configured origin, and ordinary cross-origin HTML forms cannot supply the custom header. Additional defenses include Helmet, a 40 KB JSON body limit, auth rate limiting, strict schemas and HTTP(S) URL validation. Secret values stay in the server environment. Production hosting still needs HTTPS, correct proxy settings, backups and access controls.

## What happens when I add a job?

Suppose a signed-in student adds a frontend internship at Maple.

1. The student selects Add application. The app opens a native dialog.
2. The editor starts with today's date, Applied and Medium priority. The student enters Maple and Frontend Intern.
3. The form checks the current rows for a similar company and title. A warning permits a valid repeat application.
4. React Hook Form collects values. Zod checks required text, enums, dates, email and links. An optional local interview time becomes an ISO timestamp.
5. App.save calls the fetch helper with POST /api/applications. The browser attaches the signed cookie.
6. Express parses the JSON and checks request headers. Authentication finds the signed-in user.
7. The route independently validates the body. Unknown fields including owner and history are rejected.
8. It adds the trusted owner, any demo expiry and the initial history entry. Mongoose validates and inserts the document in MongoDB.
9. Express replies with HTTP 201 and the saved record, including its database ID. The client adds it to state, sorts the rows, refreshes reminders and closes the dialog.
10. The table, dashboard, charts and board derive their values from the updated records. Refreshing the browser retrieves the document from MongoDB. If saving fails, the form stays open so the student can fix the issue.

## Reading, editing and deleting

GET requests return only the user's rows. The API supports filters and pagination. React fetches pages of 100, then shows ten records per table page for fast changes between small personal views. Selecting a row opens its already-loaded details. A dedicated GET endpoint can also retrieve a single application.

PATCH applies validated changes. The owner and ID are checked together. If the status is different, the route adds one history entry. The application model uses optimistic concurrency, which can reject overlapping saves. A stale browser form submitted after another edit finishes can still overwrite fields because there is no client version precondition.

DELETE requires confirmation in the interface. The API finds the owned record, deletes it and removes its read receipts. The UI removes the row after success. The two database deletes are separate operations. A failure between them could leave an unused receipt.

## Board, calendar and reminders

DnD Kit registers each card as draggable and each stage as a drop target. The grip activates after a small pointer movement. DragOverlay follows the pointer. Dropping on another stage asks App.move to show the new status immediately and call the status endpoint. The saved document replaces the temporary row. If the server rejects the request, the previous row is restored and a toast explains the failure. The select control uses the same path for mobile and keyboard users.

A deadline on March 3 is a calendar day. Storing it as YYYY-MM-DD avoids an unwanted change to March 2 in a different time zone. A video call happens at an instant. The app converts a local datetime input to UTC and formats it back in the viewer's zone. A monthly grid groups events by local day. Mobile users can pick a date or use the agenda. Open the role and edit Dates & interviews to reschedule.

The reminder list is recalculated after changes and every minute while signed in. Interviews, assessments and preparation appear up to three calendar days ahead. Follow-ups appear on the due date. A date-only task becomes late on the following day. Reading a reminder persists a receipt. Changing its timestamp or moving into the overdue state creates a new event key. Clearing a date removes the corresponding event. Rejected and withdrawn roles are excluded.

## Analytics example

Imagine four rows.

| Role | History | Current stage |
| --- | --- | --- |
| A | Saved | Saved |
| B | Applied | Applied |
| C | Applied, Interview, Rejected | Rejected |
| D | Applied, Interview, Interview, Offer | Offer |

There are four records, one active application and three submitted applications. C and D each reached Interview once for conversion purposes, even with a repeated entry. Interview conversion is 2 / 3 or 66.7%. Offer conversion is 1 / 3 or 33.3%. Current interviews are zero. A direct offer can skip Interview, so funnel stages are independent milestones.

The activity chart counts submitted records by application date and fills missing days with zero. Date filters include both endpoints. An empty denominator produces 0%. Missing sources and work modes are grouped as Unspecified. The dashboard's weekly comparison measures dated cohorts grouped by their current stage. It cannot reconstruct a historical snapshot of every card's state. Smart insights count things like overdue deadlines and roles still Applied for a week without a scheduled follow-up.

CSV export quotes each field, doubles embedded quotes and prefixes possible spreadsheet formulas with an apostrophe. This matters because job descriptions and notes can contain pasted text.

## Failure handling and tests

A central error handler converts validation problems into 400 responses, missing authentication into 401, missing owned documents into 404 and conflicts into 409. Unexpected failures get a general message. The UI distinguishes loading, empty results, submission errors and expired sessions. It offers a retry when initial loading fails.

- Logic tests check empty denominators, history conversion, calendar boundaries and CSV safety.
- Supertest runs the actual Express middleware and handlers using a random local test database. It checks ownership by signing in two independent agents.
- React Testing Library renders forms and lists in a simulated browser. It checks visible feedback and user actions.
- Playwright starts separate servers and opens Chrome. It checks persistent edits, pointer dragging, rollback, authentication, exports and responsive navigation. Run npm test to run all four layers.

The main trade-off is simplicity versus very large account sizes. One React context and local calculations make a small personal workspace easy to understand. A much larger system could page views on the server, aggregate analytics in MongoDB, synchronize tabs, model several interview rounds and use shared rate limits across replicas.

## 25 likely interview questions

1. **Why pick this project?** A job seeker needs to know both what to do next and which applications progressed. That makes it possible to demonstrate CRUD, scheduling and measurable reporting in one workflow.
2. **Why use React?** It lets one set of application records drive the board, calendar and charts. Reusable components keep controls consistent.
3. **What is Vite doing?** It runs the development server, proxies API calls and bundles the production files.
4. **Why React context?** Several distant components need the same user and actions. Context avoids passing every action through each intermediate component.
5. **What is a protected route?** The browser shows workspace pages only after loading a session. Express checks credentials independently on private endpoints.
6. **Why validate twice?** Browser validation gives quick feedback. Someone can call the API directly, so server validation enforces the actual rules.
7. **How are duplicate emails prevented?** The app trims and lowercases emails. A unique MongoDB index enforces uniqueness even during concurrent requests.
8. **What does bcrypt do?** It stores a salted, deliberately expensive password hash. Login compares the submitted password with that stored hash.
9. **What is inside the JWT?** A user ID, session version, issue time and expiration. The server verifies its signature before trusting those claims.
10. **Why an HttpOnly cookie?** The browser sends it automatically, and page scripts cannot directly read the token. The application also needs CSRF defenses.
11. **How does a password change end older sessions?** The database version increases. Tokens containing the old version fail the next authentication check.
12. **How do you prevent one student reading another's application?** The database query includes both the requested ID and the owner from verified authentication.
13. **What is mass assignment?** It happens when arbitrary request keys become database fields. Strict schemas and server-supplied owner and history fields prevent it here.
14. **Why embed status history?** It belongs to one application and is normally read with it. MongoDB can save the stage and history together.
15. **What is the difference between POST and PATCH?** POST creates a record. PATCH changes specified fields on an existing record.
16. **How do you keep pagination stable?** The default ordering uses the application date and then the unique ID to break ties. Concurrent inserts can still shift offset-based pages.
17. **What happens after a failed drag?** The UI restores the previous row and displays the error. A Chrome test forces a 503 to check that path.
18. **How can someone use the pipeline without dragging?** Every card has a stage selector that calls the same update function.
19. **Why separate dates from timestamps?** A deadline belongs to a local day while a scheduled call must represent one instant across time zones.
20. **How are repeated reminders avoided?** Each event has a stable key and a unique owner/key receipt. Refreshes reuse that receipt.
21. **Why could conversion be high with zero current interviews?** The conversion checks whether the stage was ever reached. The current count only measures roles in that stage now.
22. **How is demo data isolated?** Each demo creates a separate owner and fresh documents with a 24-hour lifetime. It never loads an existing user's private records.
23. **What is the risk of CSV downloads?** A spreadsheet can evaluate formula-looking text. The exporter neutralizes formula prefixes as well as escaping ordinary CSV punctuation.
24. **How do you know data really persists?** The Playwright test changes status and reloads the page, forcing a new read. Supertest separately checks the stored history and access restrictions.
25. **What would you improve first at larger scale?** Measure list and reminder queries, move large reports to database aggregation and fetch only the records needed for each view. Then address synchronization and shared rate limiting.
