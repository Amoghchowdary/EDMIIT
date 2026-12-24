EDMIIT V46 — client admission journey and passport information
============================================================
Frontend release 46 | Apps Script performance/module/journey release 46
Document policy: one-time-per-type-v1 | Auth release 25 | Transport protocol 16

CHANGES
- Document Vault: added/total and pending counts, plus 0/1 Pending or 1/1 Added
  for each document type. Only the selected type's card is visible.
  Eleven supported types, one immutable submission per type. Admin download
  and existing document review remain unchanged. No existing file is deleted.
- Action Plan: 18 chronological client milestones represented by an 18-segment
  status ring and matching Portal activity flow. Actual timestamps in IST;
  unavailable dates remain Not recorded. Progress categories are Completed,
  In progress, Pending and Not applicable (optional stages only).
- Login, onboarding, uploaded documents and application history use recorded
  events. The first known login is obtained from available audit records;
  a student's current session timestamp is a fallback. Partial document
  submission is In progress, and a counsellor may confirm the required set
  is complete without demanding every optional document. Loan enquiry alone
  is In progress, not proof of sanction. Visa refusal is a recorded outcome,
  not a visa grant. Counsellors update unsupported events in Admin Action Plans
  > select student > Student journey milestones. Recorded times indicate
  when the system captured or staff confirmed each milestone, not an assumed
  historical completion date.
- Personal Details: existing single editable form plus passport surname,
  given names, DOB, place of issue, issue/expiry dates and passport number.
  Select Available to display these fields. Passport OCR maps recognized
  labels into the relevant fields for student review and save. It remains
  dependent on document quality and extraction; unrecognized fields are not
  fabricated. Preserve private storage and review permissions.

STEP 1 — Existing Apps Script project
Back up the existing Code.gs, manifest and production spreadsheet.
Do not create a new project, secret, spreadsheet or Drive folder.
Replace the existing single Code.gs with apps-script/Code.gs, or the identical
Code.gs from the separate EDMIIT_V46_BACKEND_GAS.zip. Compare appsscript.json;
the manifest is unchanged from V45. Save.
Run upgradeV46 from the administrator's Apps Script editor.
Expected: ok:true, performanceRelease:46, moduleRelease:46, journeyRelease:46,
documentPolicy:"one-time-per-type-v1", uploadsReady:true, readyToDeploy:true.
On the first V45-to-V46 upgrade schemaChanged is true: the Plans header gets
one new trailing journey column. Existing rows, storage IDs and files remain.
A second upgrade reports schemaChanged:false if all headers match.
Do not run setup to create replacement storage or bypass the health check.
If blocked, run checkBackendHealth and checkDocuments in the existing editor.
Optional cloud OCR readiness is separate from private document submission.

STEP 2 — Deploy the actual Web app version
Deploy > Manage deployments > existing Web app > pencil/Edit >
Version: New version > Execute as Me > Who has access: Anyone > Deploy.
Copy the /exec URL. Editor saves alone do not activate the public version.
Use the same endpoint when possible. If changed, pass the actual /exec URL to
the verifier. Do not use the /dev URL.

STEP 3 — Frontend (Windows PowerShell)
Set-ExecutionPolicy -Scope Process Bypass -Force
Set-Location "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\EDMIIT_V46_LIVE"
node verify-live.mjs
If the URL changed:
node verify-live.mjs --url "PASTE_ACTUAL_EXEC_URL" --write-config
Only a successfully verified URL is persisted.
After both GET ping and POST deep readiness PASS:
.\Deploy-V46.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
If your actual clone path differs, supply that path. The script refuses dirty
repositories, mismatched backend versions, and failed regression/browser
checks. It preserves reviewed university media and the loan checklist.
Do not bypass or force push through failures.

VERIFICATION
Local syntax, backend simulated Sheets/OTP, immutable upload and authorization,
V46 additive schema migration, 18-stage flow, counselor updates, passport OCR
parser and validation, rendered UI, authentication state, local app,
pages and SEO, media mapping, OCR asset integrity, deployment gate and built
publication contract passed. Live Apps Script and live OTP/OCR acceptance
remain necessary. Chromium is unavailable in the build environment; the
full browser test is required on Windows and in GitHub Actions before publish.
