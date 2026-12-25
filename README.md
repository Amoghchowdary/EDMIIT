# Current production release: V47

Follow [README_V47.txt](README_V47.txt) for the admin-only upgrade.

# Current production release: V46

Follow [README_V46.txt](README_V46.txt) for the synchronized frontend and backend upgrade.

# EDMIIT V25 — integrated student workspace

Frontend, student/admin portal and single-file Google Apps Script backend. 39 exact API routes, 17 tables, 132 institution records. Existing production spreadsheet/Drive retained through append-only `upgradeV25` (mandatory). See APPS_SCRIPT_DEPLOYMENT.md and GITHUB_PAGES_DEPLOYMENT.md.

V25: application status dashboard, staff-approved assessment and server-side 1/3/5 university limits, counselor allotment, timeline and countdown, payment receipts and scholarships, personal profile without onboarding loop, academic vault, optional checklists, distinct education loan document categories based on supplied reference, document studio declaration/samples/drafts, unread messages at top, simplified returning-student email OTP and restored academic motion, branded lightweight HTML/plain-text OTP, one homepage CTA, public checklist resource, private routes noindex.

Local tests: npm run check; npm run test:gas; npm run test:auth; npm run test:student; npm run test:pages; npm test; npm run test:media. Browser gate: npm run test:auth:browser (requires Playwright + Chromium). Do not skip production health, actual inbox acceptance or browser/CORS before publishing. No credentials in this package. See V25_RELEASE.md for evidence and limitations.
