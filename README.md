# EDMIIT V24 — single-file backend and OTP recovery

Complete EDMIIT website, student portal, admin portal and Apps Script backend. V24 retains the existing production design and student workspace while improving the login/verification flow. No database schema migration.

- Exactly one Apps Script code file: `apps-script/Code.gs` (15 labelled functional blocks, 33 API routes, 8 read-only checks and one manual admin mail test).
- Single direct send request, attachment-free OTP mail outside the lock, active challenge resume, code-entry recovery after reload or lost response, bounded verification and same-request replay.
- Deployment: install the backend FIRST using APPS_SCRIPT_DEPLOYMENT.md. Then run Deploy-V24.ps1 using GITHUB_PAGES_DEPLOYMENT.md. Both sides must report release 24; the Apps Script API protocol stays 16.
- Local tests: `npm run check`, `npm run test:gas`, `npm run test:auth`, `npm run test:pages`, `npm test`, `npm run test:media`. `npm run test:auth:browser` requires Playwright and Chromium.

See V24_RELEASE.md for evidence, limitations and rollback. University media collection is separate; retain existing reviewed institution assets on deployment.
