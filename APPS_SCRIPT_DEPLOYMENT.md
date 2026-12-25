# CURRENT: V47 admin operations backend upgrade

Follow README_V47.txt. Run **upgradeV47**, then activate **New version**. Release/module/adminOperations 47; journey 46; document policy one-time-per-type-v1. Older instructions below are historical.

# CURRENT: V46 backend upgrade

Follow README_V46.txt. Run **upgradeV46** in the existing project, then activate **New version**. The live gate requires release/module/journey 46 and documentPolicy one-time-per-type-v1. Older instructions below are historical only.

# CURRENT: V45 backend upgrade

Follow README_V45.txt. The required editor function is **upgradeV45** and the production deployment must be activated with **New version**. The supported live gate requires release/module 45 and documentPolicy one-time-per-type-v1. The older V44/V37 instructions below are historical only.

# EDMIIT V44 deployment — immutable document submissions

**Use the current V44 steps in README_V44.txt.** Install and deploy the V44 single Code.gs in the existing project before running Deploy-V44.ps1. Run upgradeV44 and checkBackendHealth; keep the existing production spreadsheet, private Drive folder and /exec URL. Optional OCR settings are retained. The following V37 notes are historical, not the current deployment commands.

# EDMIIT V37 — Student experience and local certificate recognition

## Installation
1. Back up the current Apps Script Code.gs and manifest. Do not delete the production spreadsheet or private document folder.
2. Use the existing Apps Script project: replace the single Code.gs with apps-script/Code.gs, and appsscript.json with the supplied manifest. Save. Run upgradeV37 as the editor administrator and authorize if prompted. It retains the existing storage and pauses optional unproven Google OCR.
3. Run checkDatabase and checkBackendHealth. Confirm all tables and uploadsReady are true. In Deploy > Manage deployments, edit the existing web app, select New version, execute as Me, access Anyone. Retain the current /exec deployment URL; if it changes, update deployment.json before running the script.
4. In Windows PowerShell from the extracted release folder:
   Set-ExecutionPolicy -Scope Process Bypass -Force
   .\Deploy-V37.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
   If your normal Desktop is not redirected to OneDrive, supply its actual cloned repository path. This script checks the Git origin and clean state, preserves existing university media, runs tests, verifies the live Apps Script, runs actual Chromium fixture tests and stops on failure before pushing. Do not bypass a failed gate.
5. Wait for GitHub Actions Pages deployment to pass. Verify real OTP and private file upload with an authorized, non-production test account; use fictional certificates for OCR acceptance. Do not upload actual student data into chat or logs.

## Student portal
- New student conversation layout, inline personal profile and certificate scanner, university search input plus existing dropdown/carousel and allowance checks.
- Action plan task review doughnut chart, actual recorded engagement chart by IST date: sampled section views, uploads, messages, submission updates and sign-ins. Data starts at deployment except prior recorded sign-ins; older document dates remain visible. No invented events.
- Fee section redesign, per-currency totals and receipts unchanged. Education loan preparation video is original EDMIIT-branded, silent, captioned on-screen, locally hosted.
- Public roadmap tiles widen on hover, highlight and lift. Keyboard focus and reduced-motion behavior supported.

## OCR
- Self-hosted Tesseract.js 7.0.0 + English model (WASM) and PDF.js 5.6.205 are lazy-loaded when scanning; no vendor CDN. Private file is saved using the existing protected upload; text extraction happens locally, and at most 200,000 characters of extracted text are sent to the authenticated EDMIIT parser. Backend saves structured proposed fields, not raw OCR text. Student must review/edit/save; OCR is not identity or certificate verification.
- JPG/PNG, text and scanned PDFs (up to first 20 pages), 10 MB file limit. English only; handwritten, blurry, rotated, complex marks tables and other languages may need correction. Optional Google Cloud OCR fallback is available only after live probe success. Device scanning does not depend on a Google OCR probe or Google Lens.
- The local engine read fictional image and raster PDF fixtures in V36; V37 additionally verified actual vendored PDF.js text extraction from page seven, extended text parsing, and the exact 10 MiB simulated upload boundary. The full Chromium test still could not run here (browser executable missing); Windows deployment and GitHub Actions require it. Cloud OCR live proof, real OTP delivery, live upload and deployment are still unverified.

## Test commands
npm run check
npm test
npm run test:gas
npm run test:auth
npm run test:student
npm run test:pages
npm run test:seo
npm run test:media
npm run test:ocr:assets
npm run test:gate
npm run test:auth:browser
npm run verify:apps

Optional cloud diagnostic commands: authorizeOCRV37, checkOCRAccessV37, checkOCRV37. Only run these if you intend to use Google cloud OCR. The normal release can proceed with cloud OCR paused, provided the browser OCR test passes.

## V37 homepage and enquiry updates
- Replaced three repeated photographs with distinct campus, library and airport photographs, bundled locally as WebP; retained the consultation image in an independent local asset.
- Removed visible illustrative tags in the four journey cards. Images are licensed stock imagery, not photographs of EDMIIT customers or partner institutions.
- Added preferred-country selector, live country-to-university filtering and the official LinkedIn link in the footer and Organization structured data.
- Added the Enquiries.destination column via a prefix-validated additive migration. Historical entries are preserved; older records may show Not recorded.
- Upload accepts 10 MiB per PDF/JPEG/PNG; the server envelope limit accounts for base64 overhead. OCR handles up to 20 PDF pages, up to 200,000 characters, at most four minutes per scan; progress and partial results are shown. Recognition is English and best-effort. No cloud OCR service is required for the browser path. Large or complex images and documents can take more time.
- New fictional seven-page PDF exercises recognition beyond the prior five-page limit. Real live file upload, OTP, full Chromium UI, and live backend must still pass the deployment gates.

## Stock image sources
- Campus: George Pak, Pexels https://www.pexels.com/photo/students-walking-by-an-university-building-7972502/
- Library: Tima Miroshnichenko, Pexels https://www.pexels.com/photo/students-studying-in-the-library-9572464/
- Airport: tim liao, Pexels https://www.pexels.com/photo/traveler-waiting-with-luggage-at-modern-airport-35421850/
- Consultation: existing Pexels image ID 3184291, https://www.pexels.com/photo/3184291/
