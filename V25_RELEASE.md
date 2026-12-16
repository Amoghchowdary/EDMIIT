# EDMIIT V25 — release evidence
17 December 2026 (IST). Base: existing V24 release. V25 is a coordinated upgrade, not a database reset.

## Changes
- Single Apps Script file: 15 organized function blocks, 39 exact API routes, 17 tables, 132 university records. Append-only schema upgrade via upgradeV25.
- Returning-student email sign-in: debounced automatic send for a stable valid address; account gate, in-flight duplicate suppression, safe OTP recovery/expiry and resend rules; registration and administrator send remain deliberate. EDMIIT sender display name, reply-to and compact HTML/plain-text message. Actual From is the authorized deployment account (Google controls delivery).
- One primary homepage CTA; responsive login polish, existing academic animation restored, reduced-motion support. Student overview now uses application-state cards and counselor allotment; top-level unread inbox indicator.
- Assessment and approval enforced server-side: one distinct university before assessment approval, three total after approval, five total when assigned counselor assistance is recorded through authorized staff. Historical/closed requests count, duplicates rejected, historical records preserved. No separate counselor credential role added.
- Optional checklists/takeaways; action history, follow-ups, deadlines and countdown; fee/scholarship/paid balances by currency and receipt-reference records; education loan request unchanged, categorized readiness checklist added from the expanded description of QFAACT's supplied YouTube reference (not a full audio transcript).
- Personal details shows completed profile rather than re-entering onboarding; requested vault categories; studio declaration, SOP, LOR, MOI, MOS drafts with centered sample/draft watermark. Student-entered signatures not certified digital signatures; genuine institutional documents require actual issuer approval/signature. Vault upload remains restricted by the existing secure upload setting. Receipts are recorded as date/amount/reference, not scans or payment collection.
- Public application checklist resource with internal linking, public sitemap/canonical/metadata; private portals noindex. No external backlink placement or search rank/indexing guarantee.

## Exit control
PASS — npm run check (single Code.gs syntax and initialization; 15 blocks, 39 distinct routes).
PASS — npm run test:gas (mocked Apps Script services; auth, exact routes, email reservation/deduplication/recovery, role isolation, 1/3/5 caps, approval, deadline/status history, fees, receipts, messages, document flows).
PASS — npm run test:auth (client state, OTP recovery, in-flight click guard, resend/error handling, paste, debounced returning student).
PASS — npm run test:student (rendered student view assertions).
PASS — npm run test:pages (both GitHub Pages project base and canonical custom domain; compiled frontend; backend excluded from public output).
PASS — npm test (existing local regression suite using test fixtures).
PASS — npm run test:media (132 mappings, reviewed source fixtures; source ZIP has zero downloaded university media; deployment script preserves existing reviewed media and refreshes data).
UNVERIFIED — actual browser visual/interaction test: Chromium launcher exists but its binary is missing in the local execution environment. Browser test is included in release; must pass on deployment PC.
UNVERIFIED — real inbox arrival/From address, production V25 & measured network latency. Current public metadata and Apps Script ping confirmed V24 at review time: 132 universities, public metadata with 53 local logos and 33 local photos. Live V25 not deployed.

Google Apps Script/Sheets cold starts, service calls and delivery time remain external constraints; no claimed milliseconds or inbox delivery guarantee. The V25 login flow avoids unnecessary extra client steps and preserves V24's exact-row authentication, short mail and optimized routing. New workspace data involves additional table reads; measured deployed performance is pending.
Production acceptance steps are in APPS_SCRIPT_DEPLOYMENT.md and GITHUB_PAGES_DEPLOYMENT.md. Back up existing project, spreadsheet, Drive and Script Properties; run upgradeV25 before redeploying existing URL; do not replace original IDs or secrets.
