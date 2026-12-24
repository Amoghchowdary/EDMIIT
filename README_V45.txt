EDMIIT V45 — coordinated production upgrade
==========================================
Frontend release 45 | Apps Script performance/module release 45
Document policy: one-time-per-type-v1 | Auth release 25 | Transport protocol 16
The V43 design, university filters, 132 university records and V44 immutable
document behavior are retained. No unrelated design change or data reset.

Why the previous deployment was blocked:
The /exec endpoint served release/module 42 while the V44 frontend required 44.
The gate was correct to stop. Saving editor code or running a function does
not activate a newly saved Apps Script web app version.

STEP 1 — Upgrade the EXISTING Google Apps Script project first.
Make a backup of its Code.gs and appsscript.json. Do NOT create a new Apps
Script project, spreadsheet, secret, or Drive folder. Preserve script properties.
Replace all of the existing Code.gs with apps-script/Code.gs from this package
(or the matching V45 backend ZIP). The supplied appsscript.json matches the
V44 manifest; compare and retain it if identical. Save.
Select and run upgradeV45 from the editor using the administrator account.
Authorize existing scopes if prompted. The execution log must include:
  "performanceRelease": 45
  "moduleRelease": 45
  "documentPolicy": "one-time-per-type-v1"
  "uploadsReady": true
  "readyToDeploy": true
  "ok": true
On a previously compatible database, schemaChanged is false. If older headers
require adjustment, the migration only adds missing supported columns/tables.
If storage is missing, STOP and open the original configured project instead.
If uploadsReady is false, use the editor's checkDocuments diagnostic; ensure
the authorized private Drive folder is restricted and uploads are enabled.
Optional Google cloud OCR remains independent of document upload readiness.

STEP 2 — ACTIVATE the new Web app version.
Deploy > Manage deployments > select the existing Web app > Edit (pencil).
Select Version: New version, Execute as Me, Who has access: Anyone.
Click Deploy. Copy its Web app URL ending /exec, NOT the /dev testing URL.
If there are obsolete separate web app deployments pointing to the same
production data and exposing the older mutable upload routes, archive only
those obsolete deployments after confirming the new endpoint works.
Do not archive/delete the current production deployment or its data.

STEP 3 — Extract this frontend ZIP and check the exact public URL.
PowerShell (the user's current OneDrive Desktop path):
  Set-ExecutionPolicy -Scope Process Bypass -Force
  Set-Location "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\EDMIIT_V45_LIVE"
  node verify-live.mjs
The existing configured URL is retained by default. If /exec still reports
42 or 44, check Step 2 carefully. If the deployment URL changed, use:
  node verify-live.mjs --url "PASTE_ACTUAL_EXEC_URL" --write-config
Replace the placeholder with the copied URL. This saves the new endpoint only
if GET ping AND POST deep health both confirm V45 and private uploads.
The same verifier is bundled in the standalone backend ZIP.

STEP 4 — Deploy frontend after preflight PASS.
  .\Deploy-V45.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
If the actual clone path differs, use that path. Optional:
  .\Deploy-V45.ps1 -Repo "YOUR_CLONE_PATH" -AppsScriptUrl "PASTE_ACTUAL_EXEC_URL"
The script verifies the backend before running the long local checks, checks
it again before modifying/pushing Git, preserves reviewed media and existing
loan checklist, requires a clean existing clone, tests Chromium, and does
not bypass failures. GitHub Actions repeats its acceptance checks and verifies
the published release. It does not automatically deploy Apps Script.

LOCAL VERIFICATION:
PASS: syntax; 45 registered routes; 132 institutions; immutable upload/delete
and admin original file downloads; authorized/non-destructive upgrade;
exact GET and POST release/policy/endpoint preflight; existing OTP recovery;
student views; all 11 single-use documents; 10 country groups; server
regressions; both Pages builds; SEO; media manifest; 215 packaged OCR assets;
canonical publication contract; stale release and mismatched policy rejected.
Chromium could not launch here because the system executable is missing.
Browser acceptance remains mandatory. No live Apps Script deployment, real
OTP delivery, or public production push was performed from this workspace.
