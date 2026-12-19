# Personal Code0 assessment log

Eshwar Chowdary T should complete 3–5 activities personally in the Frigga Code0 VS Code extension. These are proposed prompts. No Code0 interaction is claimed. Open this folder in VS Code, select the relevant files, provide the prompt in Code0, review the diff, and record what actually happened. Keep .env and real application data out of prompts. Reject suggestions you cannot justify. Use a separate commit for each accepted change.

## 1. Request validation review

Files — `shared/schema.js`, `server/src/applications.js`, `server/src/auth.js`, `server/tests/api.test.js`

> Trace register, login, create and partial-update inputs from Express to Mongoose. Compare the actual accepted types, URL schemes, optional empty strings and byte limits. Identify any inconsistencies and propose the smallest tested change that preserves the UI contract. Explain each proposed rejection.

The goal is consistent input handling. Check the schema directly, including attempts to write owner and history. Run `npm run test:unit -- server/tests/api.test.js`. Edit a real demo row and clear a previously saved optional field.

**Actual outcome (date, findings, decision, verification and commit)**

____________________________________________________________

## 2. Analytics edge cases

Files — `shared/logic.js`, `client/src/pages/Reports.jsx`, `client/src/components/Plot.jsx`, `server/tests/logic.test.js`

> Use hand-calculated examples to audit metrics and activity for repeated interviews, a return to Saved, an offer without an interview, missing sources and a range spanning February 29. Preserve documented denominators. Suggest a regression test for the most surprising case.

The goal is to explain why a conversion counts a record once. Write down expected totals before running any generated code. Run `npm run test:unit -- server/tests/logic.test.js` and compare Analytics with manually counted records in a filtered workspace.

**Actual outcome (date, findings, decision, verification and commit)**

____________________________________________________________

## 3. Accessible component refactor

Files — `client/src/components/ui.jsx`, `client/src/components/Editor.jsx`, `client/src/pages/Account.jsx`, `client/src/forms.test.jsx`

> Review the shared Field component for keyboard and screen-reader use. Suggest a small refactor to associate each validation message with its control while retaining React Hook Form refs, different input types and password visibility. Include tests using accessible names and descriptions.

The goal is accessible reuse. Verify Tab order, password toggle state and focus after invalid submission, including a field inside a disclosure. Inspect the accessibility tree and run `npm run test:unit -- client/src/forms.test.jsx`.

**Actual outcome (date, findings, decision, verification and commit)**

____________________________________________________________

## 4. Query and index review

Files — `server/src/models.js`, `server/src/applications.js`, `server/src/reports.js`, `server/src/seed.js`

> Map our owner-scoped default list, status filter, substring search and calendar query to current indexes. Suggest explain('executionStats') examples on sample data. Discuss write overhead and avoid proposing an index without a measurable benefit. Do not change data or drop indexes.

The goal is to distinguish useful indexes from speculation. Run `npm run seed` on a local development database. Use the printed demo ID as an ObjectId owner in MongoDB Compass Explain. Compare examined keys, documents and returned counts. A 25-record dataset alone cannot establish production performance. Recheck cross-user tests after any change.

**Actual outcome (date, findings, decision, verification and commit)**

____________________________________________________________

## 5. Additional regression tests

Files — `server/tests/api.test.js`, `server/tests/logic.test.js`, `e2e/workflows.spec.js`, `server/src/reports.js`

> Add small deterministic tests for two tabs marking the same reminder read, rescheduling a read event to a new day, and a near-midnight interview seen from two time zones. Use the existing isolated test setup. Explain what each assertion would catch and avoid sleeps or changes to production data.

The goal is confidence under schedule edits and concurrent actions. Check that read receipts remain unique and a changed timestamp has a new key. Review each assertion, repeat `npm test` twice, then run `npm run lint` and `npm run build`.

**Actual outcome (date, findings, decision, verification and commit)**

____________________________________________________________
