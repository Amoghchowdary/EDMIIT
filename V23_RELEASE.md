# EDMIIT V23 — modular Apps Script and focused diagnostics

Integrated source release based on V22. Frontend login design, transport, student/admin workspaces, directory, education catalogue, email templates, Google Apps Script URL, protocol 16, 16 Sheets tables, Script Properties, upload flag, existing records and roles remain intact. No schema migration or OAuth scope change.

## Architecture

The original 89,431-byte Code.gs has been replaced by a 34-line HTTP entry file. There are 15 independently named .gs files. The runtime executes exactly one selected handler through 33 method/path pairs with explicit role, onboarding and lock policies. Data-only catalogue and directory files are readable and separate. The inline logo is split into short contiguous chunks without changing its bytes.

| Module | Responsibility |
|---|---|
| Code.gs | doGet, doPost, protocol validation, rpc entry |
| Runtime.gs | per-request configuration, lifecycle, lock, timing |
| Router.gs | exact routes and authorization gates |
| Settings.gs | constants and unchanged sheet schema |
| Storage.gs | Sheets reads/writes, per-request snapshots, targeted lookup |
| Security.gs | validation, identity, session checking and audit |
| Auth.gs | individual account check, resend limits, generation, reservation, code validation, recovery and sessions |
| Mail.gs | email template, separate OTP and staff-alert dispatch |
| Student.gs | bootstrap, course requests, student checklist, tasks |
| Admin.gs | admin scope, status, checklist review, plans, fees |
| Intake.gs | onboarding, private documents, drafts, messaging |
| Enquiries.gs | public counselling and loan submission |
| Catalogue.gs | education catalogue and validation |
| Directory.gs | 132-university data |
| Diagnostics.gs | existing setup and eight independent admin-only checks |

## Actual latency changes

- GET /exec?ping=1 and protocol-16 POST path /api/ping method GET check configuration/release only: no Sheets, Drive or Mail calls. This is liveness, not full readiness. Default GET and /api/health (POST envelope with method GET) retain deep validation of all table headers, Drive and Mail permissions. Deployment gate checks GET ping followed by one POST deep health. Browser CORS uses lightweight ping.
- No lock-service call for genuinely read-only routes. Existing writes still serialize; OTP mail and public alerts still dispatch outside lock.
- Request-local sheet handles and configuration; fewer repeated service calls. Deep health avoids a separate getLastRow on every header.
- For Users, Sessions, OTP challenge verification and record-ID operations on tables above 250 rows, search the exact encoded key using Sheets TextFinder and transfer matching rows. Strict decoded equality, identity, role and expiry are checked; a negative or display-format mismatch falls back to the authoritative full-table read. Small tables retain one range read. Never cache OTP or session authorization across requests.
- OTP reservation intentionally retains an authoritative OTP-table snapshot so existing 24-hour, hourly, cooldown and duplicate protections remain valid, even if historical rows are sorted manually. No data deletion or risky rate-limit shortcuts.
- Wrong codes no longer calculate unnecessary deterministic session HMACs; eligible recovery still requires same request, same valid code and active session.
- Timings in accepted OTP start and verify replies include lock wait and backend durations. These do not measure browser response time or recipient inbox delivery.

## Individually runnable checks

Run from the Apps Script editor as EDMIIT administrator. No anonymous web route invokes them. Each check logs a structured result and elapsed server milliseconds, does not edit records and sends no email.

- checkRouting: count and validate handler references.
- checkDatabase: all 16 table schemas.
- checkOTP: Users/OTP table headers, secret configured, remaining MailApp quota, reserved OTP count in last 24 hours and application cap (60).
- checkSessions: Users/Sessions headers and secret configured.
- checkEmail: remaining MailApp quota, does not guarantee actual delivery.
- checkDocuments: Documents header and private Drive folder access; upload setting unchanged.
- checkChecklist: Checklist, Tasks and Plans header validation.
- checkBackendHealth: full readiness.

setupEdmiit is the existing admin-only initialization/schema validation, not a read-only check. Never run it expecting a new database if previously deployed storage properties are missing; restore them first.

## Verification

- PASS: 15 modules parse and initialize in both forward and reverse file order; 33 unique routes, 16 tables, 132 universities.
- PASS: V22 regressions for account creation, duplicate OTP/send recovery, wrong code, mail outside lock, verified login, authorization, admin, onboarding, checklist, private docs, public enquiries and loans.
- PASS: eight editor checks; unauthorized editor account denied; OTP check identifies an exhausted reservation cap; liveness no Sheets reads/locks/mail.
- PASS: synthetic large-table session/user lookup with 6060 row cells in full tables transfers 10 matched-row cells plus two TextFinder searches. This is simulated data transfer, not measured live latency. Large-table OTP verification tested, negative fallback and wrong-inbox denial retained.
- PASS: original schema, education catalogue, embedded logo and rendered OTP and staff notification HTML equal V22. Frontend static source and portal transport unchanged.
- PASS: local syntax, Node application regression, frontend build variants, auth state, media mapping.
- Pending: real V23 Apps Script deployment, TextFinder on real data, browser/CORS test (Chromium unavailable in the workspace), real inbox receipt and comparative latency benchmark. No claimed percentage or guaranteed sub-second response. Google Apps Script cold start, Sheets growth, mail service and DNS/network contribute separately.

## Deployment and recovery

Install ALL 15 .gs files together in the existing script project. Replace Code.gs and Directory.gs, then create the 13 remaining modules. Do not paste a new module into the old monolith or retain a second copy of its old functions. Keep existing project ID, deployed URL, properties, spreadsheet, Drive and unchanged OAuth manifest. Verify the exact version and readiness before the frontend deployment. See APPS_SCRIPT_DEPLOYMENT.md and GITHUB_PAGES_DEPLOYMENT.md for commands.

Rollback as a complete coherent pair if required: revert frontend commit, select the previous Apps Script deployment version, preserve all existing records. V23 introduces no data migration.
