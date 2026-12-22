# EDMIIT V36 — Student experience and local certificate recognition

## Installation
1. Back up the current Apps Script Code.gs and manifest. Do not delete the production spreadsheet or private document folder.
2. Use the existing Apps Script project: replace the single Code.gs with apps-script/Code.gs, and appsscript.json with the supplied manifest. Save. Run upgradeV36 as the editor administrator and authorize if prompted. It retains the existing storage and pauses optional unproven Google OCR.
3. Run checkDatabase and checkBackendHealth. Confirm all tables and uploadsReady are true. In Deploy > Manage deployments, edit the existing web app, select New version, execute as Me, access Anyone. Retain the current /exec deployment URL; if it changes, update deployment.json before running the script.
4. In Windows PowerShell from the extracted release folder:
   Set-ExecutionPolicy -Scope Process Bypass -Force
   .\Deploy-V36.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
   If your normal Desktop is not redirected to OneDrive, supply its actual cloned repository path. This script checks the Git origin and clean state, preserves existing university media, runs tests, verifies the live Apps Script, runs actual Chromium fixture tests and stops on failure before pushing. Do not bypass a failed gate.
5. Wait for GitHub Actions Pages deployment to pass. Verify real OTP and private file upload with an authorized, non-production test account; use fictional certificates for OCR acceptance. Do not upload actual student data into chat or logs.

## Student portal
- New student conversation layout, inline personal profile and certificate scanner, university search input plus existing dropdown/carousel and allowance checks.
- Action plan task review doughnut chart, actual recorded engagement chart by IST date: sampled section views, uploads, messages, submission updates and sign-ins. Data starts at deployment except prior recorded sign-ins; older document dates remain visible. No invented events.
- Fee section redesign, per-currency totals and receipts unchanged. Education loan preparation video is original EDMIIT-branded, silent, captioned on-screen, locally hosted.
- Public roadmap tiles widen on hover, highlight and lift. Keyboard focus and reduced-motion behavior supported.

## OCR
- Self-hosted Tesseract.js 7.0.0 + English model (WASM) and PDF.js 5.6.205 are lazy-loaded when scanning; no vendor CDN. Private file is saved using the existing protected upload; text extraction happens locally, and at most 20,000 characters of extracted text are sent to the authenticated EDMIIT parser. Backend saves structured proposed fields, not raw OCR text. Student must review/edit/save; OCR is not identity or certificate verification.
- JPG/PNG, text and scanned PDFs (up to first 5 pages), 5 MB file limit. English only; handwritten, blurry, rotated, complex marks tables and other languages may need correction. Optional Google Cloud OCR fallback is available only after live probe success. Device scanning does not depend on a Google OCR probe or Google Lens.
- The local engine read a fictional SSC image and a rasterized PDF in isolated WASM testing. The full Chromium test could not run here (browser executable missing); Windows deployment and GitHub Actions require it. Cloud OCR live proof, real OTP delivery, live upload and deployment are still unverified.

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

Optional cloud diagnostic commands: authorizeOCRV36, checkOCRAccessV36, checkOCRV36. Only run these if you intend to use Google cloud OCR. The normal release can proceed with cloud OCR paused, provided the browser OCR test passes.
