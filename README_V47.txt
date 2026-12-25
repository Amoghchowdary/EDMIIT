EDMIIT V47 — ADMIN OPERATIONS ONLY
=================================
Frontend release 47 | Apps Script performance/module release 47
Admin operations release 47 | Student journey release 46 | Auth 25 | Protocol 16
Document policy: one-time-per-type-v1

Public website and student portal preserved. The V46 and V47 canonical build
comparison covered 286 common files: only release.json and the operations HTML
changed. Two new admin-only assets are loaded only on /workspace/operations/.
No public or student layout, authentication, OCR or upload workflow was redesigned.

ADMIN OPERATIONS
- 29 blue clickable overview tiles, live from stored records. The same criteria
  are used for tile counts and drilldown results. Application status cards
  count applications; unique-student offer and enrollment cards count students.
  Recorded offer status is not proof that an actual offer PDF was supplied.
- Enquiries: day, month, calendar quarter, year, status and search; an anchor
  date chooses the period. All periods and timestamps use IST.
- Students: search by name, email, assigned student ID/internal record ID,
  university (applied or preferred), registration date and profile/assessment
  status. View the complete profile and passport, academic/work/test sections,
  stored document data, submissions, requests, assessments, journey, action
  plans, checklist, fees, and messages. Existing editing controls retained.
- ID: enter a unique 3–32-character code (letters/digits/hyphens). Admin may
  correct it, subject to uniqueness. It is not a login credential and does not
  appear in the unchanged student UI. Share the assigned ID via Messages.
- Applications: filter by name/ID/university/status/time; opening an application
  reveals existing recorded status history and follow-up fields. Save status
  updates manually. Clean overview/application lists refresh every minute; the
  chat refreshes every 20 seconds while idle. No university-provider feed is
  claimed or connected. No unsaved form is intentionally overwritten.
- Documents: filter by student/ID/university/document type/upload period/review
  status. Authenticated admin download and review only, with one immutable file
  per document type as before. No public Drive links or file IDs in the list.
- Education loans: public/student enquiries, period/status/search and guidance.
- Counsellors: directory create, activate/deactivate; allocate/reassign/unassign
  in student's record. Existing legacy counselor names retained until linked.
  Directory entries DO NOT grant administrator access. Deactivating prevents
  new allocations but preserves existing ones. Student-facing assignment name
  is synced through the existing Plans.counsellor field.
- Messages: search, conversation and secure attachment/reply workflow retained.
- Operations log displays recorded timestamps, status events, records and
  available historic staff audit records. Where no historic data was recorded,
  no event/time is manufactured. Some historic audit events lack a target ID.

BACKEND UPGRADE (do before frontend)
1. Back up the original Apps Script Code.gs, appsscript.json, spreadsheet and
   script properties. Use the EXISTING project and private Drive storage.
2. Replace Code.gs with apps-script/Code.gs (or standalone V47 backend ZIP).
   Compare appsscript.json; manifest unchanged from V46. Save.
3. Run upgradeV47 using the administrator account. The first upgrade adds two
   tables, StudentOps and Counsellors. Existing rows and files are preserved.
   Confirm ok:true, performanceRelease:47, moduleRelease:47,
   journeyRelease:46, adminOperationsRelease:47, uploadsReady:true and
   readyToDeploy:true. First upgrade schemaChanged:true; repeat false.
4. Deploy > Manage deployments > existing Web app > Edit > New version >
   Execute as Me > Who has access: Anyone > Deploy. Copy the /exec URL.
   A saved Apps Script file without a new deployed version is NOT sufficient.
5. Extract frontend ZIP to your EDMIIT folder. PowerShell:
   Set-ExecutionPolicy -Scope Process Bypass -Force
   Set-Location "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\EDMIIT_V47_LIVE"
   node verify-live.mjs
   If the URL changed, use node verify-live.mjs --url "ACTUAL_EXEC_URL" --write-config
   (only a verified new endpoint is saved).
6. After the GET and POST readiness checks pass:
   .\Deploy-V47.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
   If the repository path differs, use the actual clone path. Do not bypass
   failures or force-push. Deployment retains previously reviewed media.

LOCAL VERIFICATION
PASS: Code.gs syntax and exact routes, legacy app regression, simulated
Sheets/OTP/roles, V47 backend authorization and all metric drilldowns,
IST date boundaries, unique student IDs, filter/pagination, counselor
allocation, private documents, timestamped audit, migration, preserved student
views, new admin render tests, Pages/SEO/media/OCR asset checks, publication
contract and stale-version gate. Compared 286 common built files against V46.
Chromium executable is not installed in this build environment. Extended
browser tests (admin drilldown, ID assignment, counsellor creation/allocation,
document filtering, responsive checks plus V46 student regression) are required
by the deploy script and CI and have not yet executed here. Live Apps Script
and actual OTP acceptance remain pending until deployment.
