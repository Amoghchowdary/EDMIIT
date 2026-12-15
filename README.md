# EDMIIT V13 — GitHub-ready distribution

Start with [GITHUB_PAGES_DEPLOYMENT.md](GITHUB_PAGES_DEPLOYMENT.md). Both supplied URLs are configured. GitHub Pages hosts the public preview only; the secure Node gateway is still required for forms and portals.

# EDMIIT V13 — Apps Script integration package

**Cloud setup:** See [APPS_SCRIPT_DEPLOYMENT.md](APPS_SCRIPT_DEPLOYMENT.md). Run `npm run dev:apps` after configuring `.env` and deploying the Apps Script. `npm run dev` retains original local mode. No frontend design changes. This cloud adapter is a low-volume integration pilot, not a production-certified backend.

---

# EDMIIT V13 VIVO — onboarding and dated recommendation studio

## Current release: V13

Run on Windows in one PowerShell terminal after stopping V12 with Ctrl+C:

```powershell
$ErrorActionPreference = 'Stop'
Set-Location 'C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V13_VIVO'
npm install
if ($LASTEXITCODE -ne 0) { throw 'Installation failed' }
npm run check
if ($LASTEXITCODE -ne 0) { throw 'Syntax checks failed' }
npm test
if ($LASTEXITCODE -ne 0) { throw 'Exit controls failed' }
npm run dev
```

Node.js 22.13+ required, fixed port 8080, public `/`, student `/student`, private admin `/workspace/operations`. Demo admin: `admin@edmiit.test` / `LocalPreview!2026`. Local preview only; test data only.

### Changes

- Registration asks only for email and password. After authentication, an incomplete student is sent to three mandatory steps: personal information; academic and study preferences; review/consent. Only successful saving unlocks the student workspace. Returning students with completed onboarding go directly to the dashboard. Personal details can be updated from the portal using the same wizard. Mid-wizard entries are held in the current page and are not saved until confirmation.
- Destination is selected from nine countries in the 112-entry directory or Not decided. Institution selector filters by destination. Undecided university, programme and intake can be explicitly recorded. Selecting a university is not an application. All 13 requested intake fields are retained, with passport status, target university, programme and intake added. Middle name is optional, passport number is required only when a passport is available. The student display name and existing academic-profile summary are synchronized at confirmation. The older My profile tab is consolidated into Personal details.
- Server checks the encrypted completion marker before permitting student workspace requests, including loan requests and document access. Admins can view the saved destination and preferences through Student intake & documents. An existing V12 student without the new completion marker must confirm onboarding once; any previously stored personal data is prefilled.
- LOR formatting is based on the uploaded one-page reference: sender institution, department and address, centred title, right-aligned date in DD/MM/YYYY, addressee, destination university and country, subject, academic context, achievements, suitability, formal closing and recommender designation/signature placeholder. The letterhead is a clearly labelled EDMIIT guidance draft; no authentic university letterhead, seal, signature, named individual's private information or claims from the uploaded letter are reproduced. The sample uses fictional information. Date is chosen by the student, not automatically backdated. Official LOR must be independently approved and signed by the actual recommender. SOP, MOI request and MOS retained; student name, university and programme are prefilled in appropriate drafts when known. Standalone branded HTML downloads and browser Print/Save PDF remain supported.
- Homepage hero, academic login video, university carousel, 112 institution records, education loans, social URLs and existing workflows remain intact. No external media was newly collected in this release.

### Verification and migration

Node 22.16.0: `npm run check` and `npm test` passed. Tests cover mandatory onboarding gates, invalid/mismatched destination/institution, completion persistence, encrypted intake storage, previous backend regression and dated draft storage. Direct browser navigation was blocked; offline Chromium used inlined actual source with a test bridge to the real local API. Registration, onboarding, study preference screen widths at 390×844 / 820×1180 / 1920×1080, reopening the completed portal, LOR prefill, date display, draft save and sample download passed. Physical-device testing and printed PDF layout certification are pending. No external production service was tested.

Existing data is not copied automatically. Stop V12 before backup; preserve a consistent SQLite backup and its corresponding `data/intake.key` (or configured EDMIIT_KEY_FILE). Restore them together in V13 or configure EDMIIT_DB and EDMIIT_KEY_FILE to the copies. Never reuse a database with a different encryption key. Do not copy live WAL files inconsistently or expose the key. V13 stores onboarding fields within the existing encrypted intake record; the account display name and academic summary remain in the existing operational tables. Production use remains intentionally disabled pending production security controls, including MFA, TLS, key management, staff access governance, malware scanning and privacy compliance. Use fabricated test details only.

---

## Previous release history (older instructions below are archival)

# EDMIIT V10 VIVO — runway and institution media review

Built on V7. Existing quotation sequence, colour scenes, pendulum motion and country-filtered orbit are retained. The homepage navigation gains Education loans, with a four-link strip immediately below the hero for touch access. Dark lighting remains confined to the university carousel. The existing academic roadmap and portal features remain. V8 replaces the globe on login with a metallic pendulum-style tag, rotating messages, pointer-responsive lighting, pause/next controls and reduced-motion support. No globe assets are needed. The supplied original EDMIIT logo is cropped and saved losslessly; the editorial asset fetch requests 2400px source images, with viewport-adaptive remote fallback widths. External downloads were blocked during verification, so improved source resolution is requested but not independently verified. Authentic institutional logos and photos remain subject to verification and reuse review.

## Start on Windows

Node.js 22.13+ required (22.16 tested). Extract the ZIP into `C:\Users\MYPC\Desktop\Edmiit`. Stop V9 with Ctrl+C. Use one PowerShell terminal:

```powershell
$ErrorActionPreference = 'Stop'
Set-Location 'C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V10_VIVO'
npm install
if ($LASTEXITCODE -ne 0) { throw 'NPM installation failed' }
npm run check
if ($LASTEXITCODE -ne 0) { throw 'Syntax checks failed' }
npm test
if ($LASTEXITCODE -ne 0) { throw 'Backend checks failed' }
npm run dev
```

Fixed port 8080: `/`, `/student`, `/workspace/operations`. Preview credentials: `admin@edmiit.test` / `LocalPreview!2026`. Loopback-only local review, not production-ready. Use test information only.

## Education loans

Public visitors can submit a preliminary funding enquiry (country, funding range, admission stage, contact details and consent). Signed-in students can create and track account-linked enquiries under Education loans; staff can review the public and student requests in the separate Education loans admin tab, record guidance and set New/Contacted/Guidance provided/Closed. Ownership comes from the authenticated session. Public requests are not automatically linked to a student account. No bank API, credit checks, sanctions, guaranteed approval, lending or payments are implemented. No sensitive financial documents are requested. The funding ranges and statuses are proposed defaults for management review. General context: https://sbi.co.in/web/personal-banking/loans/education-loans (not an EDMIIT partnership).

## Data and existing features

All 112 institution records, nine country groups, checklist, academic profiles, counsellor plans, tasks and fees are retained. V8 adds a loan_enquiries table. The ZIP contains no live database. For existing V7 records, stop V7, create a consistent SQLite backup (including WAL if needed), use a separate backed-up copy via EDMIIT_DB, and preserve V7. Default startup creates a fresh local database. No document upload, payments, email delivery, production TLS/MFA or production hosting is included. No bank or university partnership is asserted. The local footer includes verified internal navigation, guidance disclaimers and preview notices; legal policies, actual contact details and production SEO must be approved before publishing.

## Verification

- `npm run check` and `npm test` passed, covering legacy flows, new public and student funding requests, consent, validation, admin review and cross-student isolation.
- Chromium offline rendering checked phone 390x844, tablet 820x1180, desktop 1920x1080. Homepage and login had no document horizontal overflow at these sizes. Country selection, login message selection, presence of the loan form and no globe canvas checked. Live HTTP navigation blocked by browser policy; API tests ran separately. These checks are not physical device or Safari/Firefox certification.
- npm package install without network scripts checked separately. `npm install` attempts external media retrieval; `npm run assets` and `npm run assets:universities` retry. External photos and complete institution asset verification remain outstanding.

## V9 social links

Public footer contains the four exact URLs provided by EDMIIT, with accessible platform icons and labels, new-tab navigation, and noopener/noreferrer. The public homepage also declares these URLs using Organization sameAs JSON-LD. No changes were made to the hero, portal workflows or database schema. Existing local data is not automatically copied; use a consistent backup and EDMIIT_DB as described above. The preview server intentionally remains noindex/nofollow; production indexing and reciprocal links on the social accounts require separate configuration. Profile reachability and ownership could not be independently confirmed.

- X: https://x.com/edmiit
- YouTube: https://www.youtube.com/@EDMIIT
- Instagram: https://www.instagram.com/edmiit.in/
- Facebook: https://www.facebook.com/profile.php?id=61597289234641

## V10 — student login and media

The public homepage hero and all twelve quotes, carousel, roadmap, loans and exact social URLs are retained. Student login and registration now use a procedural 3D aircraft rendered on Canvas 2D using projected mesh geometry. The 24-second loop has runway acceleration, takeoff, gear retraction, climb, cruise, descent, gear extension, touchdown and rollout. It is a stylized educational brand animation, not a flight simulator or a photorealistic aircraft model. Pointer movement adjusts the viewing angle; pause and restart are available, and reduced motion is respected. Admin login retains its previous pendulum. No new npm dependencies.

### Institutional media

- BCU Curzon building photo from https://www.bcu.ac.uk/about-us/maps-and-campuses/city-centre-campus/map-and-directions . BCU logo resource: https://styleguide.bcu.ac.uk/styles .
- Teesside main campus Curve building photo from https://www.tees.ac.uk/sections/teessidelife/campus.cfm and black logo from https://www.tees.ac.uk/depts/srm/visual_style.cfm .
- Teesside London logo from https://www.tees.ac.uk/london/about/visual_style.cfm (separate from main campus).
- Hertfordshire agent toolkit: https://www.herts.ac.uk/international/agent-and-partner-toolkit . Obtain permission and approved logo from the university.
- Current source references: 4/112 logo, 5/112 photo. These are review references, not authorization for commercial reuse. External DNS/downloads failed in this environment. No remote institutional media binaries are bundled. A failed image gracefully falls back to institution initials or a link to official campus information.
- `npm install` attempts curated media only, so it does not overwrite the display with unreliable scraped images. `npm run assets:universities` discovers candidate URLs across the 112 directory records and saves `university-media-candidates.json` without automatically publishing them. Inspect identity, campus, image quality and permission. `university-media-report.json` reports every entry.
- To approve an asset, edit `university-media-approved.json` using the institution ID, kind (`logo` or `photo`), and fields `url`, `source`, `reviewed: true`. Use an HTTPS image URL or a local file matching `/static/university-ID-kind.jpg` (also PNG/WebP). Run `npm run assets:universities -- --seed-only` to apply and cache. Do not copy unreviewed V9 caches; those may contain award graphics incorrectly labeled as logos. Keep approved files backed up.

### V10 verification

Node 22.16: npm install --ignore-scripts --offline, npm run check, npm test passed. API regression includes authentication, role isolation, checklists, fees, action plans, loan enquiries and social URLs. Offline Chromium: login at 390×844, 820×1180 and 1920×1080 without horizontal overflow; canvas dimensions, pause/restart, reduced-motion default and flight-state calculations checked. BCU profile source and fallback checked at desktop. Live browser navigation blocked; HTTP server separately returned 200. Full 24-second visual continuity, physical devices, external media loading, exact realism, document uploads, payments and production readiness are not certified. Database schema unchanged from V9; use a consistent backup via EDMIIT_DB if retaining existing data.

## V11 — Academic Motion Edition (current)
V11 supersedes only V10's student login/registration flight animation. Public homepage hero, all quotes, university carousel, education loans, four exact social links, admin login, and existing operational flows are retained. No schema changes. The original white-outline academic motion graphic is bundled as `static/academic-motion.mp4`: 1440×1080, H.264, 30 FPS, 10 seconds, 300 frames, no audio. It reveals 32 subject symbols sequentially, accumulates them across the frame and resets with a brief fade; local glows rather than full-screen strobes. A still poster is supplied for reduced-motion preferences and playback fallback. Pause/replay controls and muted inline playback are implemented. Node serves MP4 byte ranges for browser seeking. The optional source renderer in `tools/` is a build-time utility only; no Python or FFmpeg is needed for npm startup. 

Start with `npm install`, `npm run check`, `npm test`, `npm run dev` (Node 22.13+, fixed port 8080). University media references and unresolved licensing/downloads remain unchanged from V10. This is a local review build, not a production deployment.

## V12 — Student intake and document studio

New student tabs: Personal details (13 requested fields), Document vault (Passport, SSC, Intermediate, Degree, LOR, SOP, MOI), Document studio (LOR, SOP, MOI request, MOS motivation statement), and Messages. EDMIIT Guide is a deterministic local navigation assistant; it does not use an external AI model or provide admissions decisions. Messages are persisted and can be replied to in the hidden admin portal. No email or external notification service is configured.

The editor displays an animated, branded document preview next to the input form (stacked on smaller screens). Save drafts, download self-contained HTML drafts/samples, or use the browser Print / Save PDF command. Passport and academic records have downloadable submission checklists rather than imitations of official documents. MOI is a request to the issuing institution, not a certificate; LOR is for independent recommender review and signature. MOS is provisionally interpreted as a motivation statement. Samples use fictional details. All drafts and samples are marked as guidance, not official documents.

Uploads accept PDF/JPEG/PNG by file signature, maximum 5 MiB per file, one active file per document category. The server authenticates access and restricts student retrieval to the student's own files. Admins can review, download and request corrections. Replacement resets review; removal deletes the active record, but backups/WAL may retain older encrypted data. The new intake fields, file content and metadata, drafts and messages are AES-256-GCM encrypted at rest. Review notes and pre-existing V11 operational data are not encrypted by this module. The local key is generated in `data/intake.key`; do not commit it. Back up the key securely and separately. If migrating a V12 database, preserve its matching key or encrypted content cannot be read. Stop the server before copying a SQLite database; follow existing backup guidance. V11 data schema remains compatible via additive tables; no automatic migration or transfer of local data is performed.

Local review only: use fabricated/test personal information and documents. Production launch is blocked intentionally by the existing server guard. TLS, MFA, least privilege, malware scanning/quarantine (file signatures alone are not a security scan), consent/retention/deletion policy, managed secrets, audit controls, staff access policy and backup validation remain necessary before collecting actual identity documents. No real passport details should be used in the review environment.

Validation: `npm run check` and `npm test` pass, including upload authorization, file signatures, encrypted storage checks, download, review, student isolation, draft save, messages and delete. Offline Chromium checks used mocked API responses to exercise the actual portal DOM at 390×844, 820×1180 and 1920×1080; backend integration was separately tested. Browser Print/Save PDF physical output and real-device rendering are not certified. External institution media completeness remains outstanding. Existing public homepage, academic video, directory, loans, social links and other V11 workflows are preserved.
