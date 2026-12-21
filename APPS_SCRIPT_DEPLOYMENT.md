# EDMIIT V35 — core deployment independent from optional OCR

Keep the existing Apps Script project, spreadsheet, restricted Drive folder,
script properties and Web app deployment URL. Back up Code.gs and manifest.
No database migration or student-record deletion is required.

## A. Safely publish the website and portal now

1. In Apps Script > Project Settings, display appsscript.json. Replace BOTH
   Code.gs and appsscript.json using the V35 backend package. Save.
2. Run upgradeV35 as the EDMIIT administrator. Accept authorization prompts.
   This resets OCR proof to PENDING but retains private upload and core portal.
3. Run checkBackendHealth. Expect ok:true, uploadsReady:true,
   performanceRelease:35, moduleRelease:35, authRelease:25, protocol:16,
   ocrEnabled:false. OCR may remain paused without blocking core deployment.
4. Deploy > Manage deployments > Edit existing Web app > New version > Deploy.
   Execute as Me, access Anyone. Preserve the existing /exec URL.
5. From the extracted frontend package run Deploy-V35.ps1 -Repo "<existing clone>".
   npm run verify:apps verifies core health; warning about paused OCR is
   intentional and exit 0. It does not skip the normal syntax, browser, security
   and Git checks. GitHub Actions also verifies the core backend before Pages.
6. Once Pages is published, npm run verify:published. Test signup/login/OTP,
   private upload, document details, student/admin messages, saving and
   reopening Personal details with a test account.
   If the Git working tree is dirty, stop and inspect git status; preserve
   unrelated changes, do not force-push or reset production.

With OCR paused, students see Upload certificate and manual editable fields.
Optional saved-certificate text import accepts text they independently copied
using device OCR such as Google Lens. It is clearly labeled user-provided;
the portal does not submit a document to Lens. No raw copied text is retained;
only recognized field suggestions are persisted. Review and save remains required.

## B. Restore automatic scanning separately

Run authorizeOCRV35 in Apps Script to request the precise Drive/Docs/UrlFetch
scopes (also Cloud Vision scope if selected), then checkOCRAccessV35.
Expected Drive REST response is driveHttp:200. A zero status with
authorization_required indicates missing authorization; ensure the manifest
was updated, authorize and rerun. Do not reveal OAuth tokens.
Then run checkOCRV35. This processes actual fictional PNG and raster PDF.
Both must return ok:true. Successful result enables OCR through Script
Properties; failed result leaves it paused. No second Git push is needed
when the installed V35 backend passes and students reload the page.
If required, pauseOCRV35 disables automatic scanning immediately, without
deleting uploaded documents. npm run verify:ocr is the strict separate check.

## C. Independent Google Cloud Vision (recommended after Drive failures)

Google Lens is a user-facing feature. For automatic integration, use Google's
document-text OCR API (Cloud Vision). It requires a Google Cloud project with
Vision API enabled and billing configured; usage can incur charges. No API
key is required in website files. Administrator authorizes server calls.

1. Open Google Cloud Console and choose the existing linked standard Cloud
   project if available. Enable Cloud Vision API and Google Drive API; link
   billing and set a budget/alerts and API quota. If linked to a default
   Apps Script project, using a standard project may be necessary.
   Switching from a default project is irreversible, requires reauthorization,
   and may affect deployed services: plan the change before modifying live.
   Configure the OAuth consent screen and re-enable required APIs.
   https://developers.google.com/apps-script/guides/cloud-platform-projects
   https://cloud.google.com/vision/docs/setup
2. Ensure the executing administrator can consume services on the Cloud
   project (serviceusage.services.use, e.g. Service Usage Consumer role).
3. Apps Script Project Settings > Script properties:
   EDMIIT_V34_VISION_PROJECT = your real Cloud project ID (not number).
   The V34 property name is retained deliberately for continuity. Leave
   absent/empty to use Drive. Optional EDMIIT_V34_VISION_DAILY_UNITS defaults
   to 100 worst-case reserved units/day UTC (1 for image, 5 for PDF).
   This is not a guarantee of total Cloud project spend.
4. Run authorizeOCRV35, checkOCRAccessV35, checkOCRV35. Expect mode:vision
   and both checks engine:cloud-vision, ok:true. The gate is tied to the
   selected engine/project. A 403 usually requires checking IAM, API, billing
   or scopes. 429 indicates quota/rate limit. Do not blindly retry.
   https://cloud.google.com/vision/pricing
5. Run npm run verify:ocr and test the supplied fictional PNG/PDF in the
   live portal. Vision synchronous PDF reads the first five pages; partial
   scans are flagged when more pages are reported. Remove test values/files
   afterward. Review permissions and retention before using real documents.

Raw OCR text is not stored. OCR is best effort, not proof of authenticity.
No actual student data should be sent to unapproved external OCR providers.
