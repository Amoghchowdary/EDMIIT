EDMIIT V44 — One-time document submission
========================================
Frontend release 44 | Apps Script module/performance release 44
The V43 layout, country filters, and all 132 universities are retained.

Policy
Each authenticated student can successfully submit each of the 11 document
types once. A successful upload is permanent within the student portal.
Existing accepted submissions are already locked. A failed upload does not
consume the slot unless the server actually accepted it. A lost response is
reconciled by reading the existing record. Concurrent/repeated requests
cannot replace the file: Apps Script checks under its mutation lock before
creating a Drive file, uses insert-only records, and rejects the legacy
delete endpoint. Local SQLite uses its unique (uid, kind) constraint and
insert-only behavior. Students cannot remove or replace files, even if an
admin requests a correction. Contact EDMIIT for exceptional cases.
There is no admin overwrite/delete workflow in V44.
Admins can privately download each student's original file and record review
status/notes. Students retain read-only access to their own saved certificate
for OCR re-scanning; the student vault has no manual download/replace/remove
button. Editable profile data and document-studio drafts are unchanged.
Message attachments and profile images are separate features and unchanged.

BACKEND IS REQUIRED BEFORE FRONTEND
1. Back up the existing Apps Script single Code.gs and production storage.
2. In the EXISTING Apps Script editor, replace Code.gs with apps-script/Code.gs
   from this ZIP. Retain appsscript.json if it matches the supplied manifest.
   Do not create a new spreadsheet/project, clear rows, or delete Drive files.
3. Save, run upgradeV44 as the editor administrator, then checkBackendHealth.
   Confirm moduleRelease:44, performanceRelease:44 and uploadsReady:true.
4. Deploy > Manage deployments > edit existing Web app > New version.
   Execute as Me; Who has access: Anyone (existing setting). Preserve the
   existing /exec URL in deployment.json. Review other old Web app deployments
   using this same production data; archive obsolete write-capable URLs so
   older backend code cannot circumvent the new document lock.
5. In Windows PowerShell extract under your EDMIIT desktop folder:
   Set-ExecutionPolicy -Scope Process Bypass -Force
   Set-Location "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\EDMIIT_V44_LIVE"
   npm run verify:apps
   .\Deploy-V44.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
   Use the actual cloned repository path if it differs. Do not bypass a gate.
6. Wait for GitHub Actions and verify:published. On a fictional test student,
   upload a new document once, revisit Document vault and Personal details,
   confirm the submitted choice is locked, test the admin download and check
   that the bytes match the test original. Never test using a real certificate.

LOCAL TEST RESULTS
PASS: syntax, student views and V44 shared vault/scanner locking; Apps Script
simulation (duplicate same/different content, delete from legacy client,
lock contention, identity isolation, review/OCR retention, admin download,
10 MiB limit and non-destructive migration); local server regression; OTP
state recovery; both Pages builds; SEO; publication contract and stale
release rejection; deployment guard; media manifest; 215 OCR assets.
BLOCKED: Chromium executable missing in this environment. Browser checks
remain mandatory in Deployment PowerShell and GitHub Actions. Live deployment,
real OTP delivery and production document access have not been exercised here.
