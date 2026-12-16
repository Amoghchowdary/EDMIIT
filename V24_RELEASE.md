# EDMIIT V24 — release evidence and exit controls

## Production observation before release (17 December 2026)

Read-only GET checks against `https://www.edmiit.in/release.json` and the configured Apps Script deployment's `?ping=1` returned frontend release **21** and backend performanceRelease **21**, protocol 16. The site's published release manifest reported 132 universities, 54 local logos and 32 local photos. This proves V22/V23 were not the versions serving those tested endpoints, not that all OTP failures have one specific cause. No production OTP was sent and no production code or records were edited.

## What changed

- One `apps-script/Code.gs`, 15 clearly named blocks. `appsscript.json` remains unchanged. The 33 exact routes, public/admin role guards, private file rules, database schema, 132-university catalogue, student workspace and operations functionality are retained. No new spreadsheet, Drive folder, trigger, OAuth scope or session storage is required.
- Plain-text OTP email uses a small dedicated sending function, no logo attachment or inline image; staff alert branding remains. Dispatch occurs after reservation and lock release. An ephemeral cache records provider acceptance, absence or uncertainty; it is not an inbox-delivery receipt. Provider error codes are sanitized. `sendAdminMailTest` is an editor-only controlled test and not a public route.
- A normal start request resumes an existing valid challenge; an explicit resend is subject to existing abuse caps. Same request ID cannot dispatch a duplicate. If the original challenge response is lost, an explicitly selected inbox recovery uses the latest active record for the same normalized email and purpose only. The code is still required, wrong attempts are counted against that same record, expiry and one-use semantics remain, and exact mismatching/expired challenge IDs do not fall back. Session recovery is restricted to the original verification request ID and correct code.
- Verification input is immediate, remains accessible during provider, throttle, busy and request errors; a clear `I already have a code` action handles page refresh and response loss. Browser-compatible UUID and timeout fallbacks; paste/autofill, short actionable error states, single-flight send/verify and cache-busted frontend script/CSS URLs. No OTP or session data persisted in browser storage.
- V21→V24 uses the direct OTP start rather than sequential account-check RPC, private targeted lookups on large sheets and no read-only locks. The operation count, not the source-file count, improves latency. First fresh OTP issuance retains the authoritative existing OTP snapshot and durable reservations. Google service/network latency and provider inbox-delivery delay are not controlled by the code; no live millisecond SLA is asserted.

## Local exit controls

| Command | Result |
|---|---|
| npm run check | PASS: syntax, exactly one .gs file, 15 blocks, 33 unique routes, 132 universities |
| npm run test:gas | PASS: account creation, login, admin, role isolation, OTP retries, same-inbox recovery, wrong attempts, limits, provider failure, resend, private records, all 8 read-only diagnostics and editor-only mail test |
| npm run test:auth | PASS: code input, duplicate suppression, lost response, paste, retry, refresh recovery, quota/rate/busy errors, compatibility fallback |
| npm run test:pages | PASS: both GitHub subpath and canonical-domain compilations, versioned static resources, backend source excluded |
| npm test | PASS: local server regression and access rules |
| npm run test:media | PASS: 132 mappings; 0 cached asset binaries in the ZIP, preserve existing reviewed assets during deploy |
| npm run test:auth:browser | BLOCKED here: Chromium executable missing from environment; real-browser acceptance retained as deployment gate |
| Production V24 health, CORS, OTP inbox delivery | NOT RUN: both live endpoints still reported V21. Run after deploying the matching V24 backend and frontend. |

Backend fixture demonstrates 10 row cells read rather than 6,060 for large-table session + user lookup; this is a simulated data-transfer measure, not real network timing. No proof of Gmail/Outlook or other provider inbox receipt until tested on production. The attached packages are candidates for deployment, not a claim of a completed production release.

## Required release acceptance

Follow APPS_SCRIPT_DEPLOYMENT.md and GITHUB_PAGES_DEPLOYMENT.md. Verify backend first (all V24 fields from ping and deep readiness). Run controlled non-OTP administrator mail test; verify actually received. Then frontend deployment with mandatory browser test and production CORS gate. Confirm release.json V24 and matching commit. Test registration, existing student login, admin login, lost start response, refresh, code entry, wrong code, email receipt, resend and student workspace. Keep the 5-minute OTP lifetime, five incorrect-code attempts, 60-second cooldown, three per inbox/hour and 60 per rolling day. Never attempt to bypass these caps. Monitor timings and quota; if provider delivery stalls after accepted send, investigate the sender's spam policy, quota and delivery configuration. Do not delete OTP tables or reset secrets.

Rollback: prior web-app version and corresponding Git commit; preserve data and properties unchanged.
