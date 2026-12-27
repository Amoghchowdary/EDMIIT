# EDMIIT V56 — unified production release

This is an additive upgrade to the existing EDMIIT V47 live Apps Script/Sheets system with the V55 internship frontend. Do not deploy the previous local candidate server or any local SQLite data. The website remains one landing page and GitHub Pages remains the static frontend.

## 1. Existing Apps Script only (backend first)
1. Back up the production spreadsheet and the existing Apps Script code/manifest. Use the existing EDMIIT project, not a new project or new spreadsheet. Do not clear any script properties, change existing Drive folder sharing or delete existing sheets.
2. Replace the full contents of the existing **Code.gs** with `apps-script/Code.gs` in this release. There must be only one application Code.gs. Under Project Settings enable "Show appsscript.json manifest file in editor", then copy `apps-script/appsscript.json`. Keep the Drive advanced service and existing cloud configuration. Save.
3. From the function selector run **upgradeV56**. Authorize if prompted using the existing administrator. The migration only adds missing sheets/columns and retains existing user, document, application and settings data. Its report must have ok=true, readyToDeploy=true, moduleRelease=56, performanceRelease=56, internshipRelease=56, internshipsReady=true and uploadsReady=true. Existing optional cloud OCR is unchanged; if paused, do not enable it unless the separate OCR proof succeeds.
4. Run **checkDatabase**, **checkInternshipsV56**, **checkBackendHealth**. All should pass. Four internship sheets appear: InternshipProfiles, InternshipPosts, InternshipApplications, InternshipEnquiries. checkInternshipsV56 reports 19 routes and 94 private role templates. Existing 19 tables remain.
5. Deploy > Manage deployments > edit the existing Web app (pencil) > Version: New version > Deploy. Execute as Me; access Anyone. Copy the exact /exec URL. Saving code and running upgradeV56 do not update a versioned Web app. Keep the existing deployment URL when possible so V47 live users retain service.
6. Preflight from extracted V56 folder. If the URL changed:
   `node verify-live.mjs --url "YOUR_EXISTING_WEB_APP_EXEC_URL" --write-config`
   Then `npm run verify:internships`. These are read-only. They do not send OTPs or create jobs/applications.

## 2. Frontend and Git deployment
Open a PowerShell terminal in the extracted EDMIIT_V56_LIVE folder. Node >=22.13 and Git are required. Make sure the existing EDMIIT main clone is clean.
```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
.\Deploy-V56.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
```
If using a different clone path, adjust -Repo. If using a new verified /exec URL, add `-AppsScriptUrl "https://script.google.com/macros/s/.../exec"` with the real URL. The script verifies the backend before copying, checks source, API simulation, existing student/admin/SEO/media/OTP/OCR, both browser workflows, and checks real browser CORS. It preserves existing university assets and education-loan checklist. No push happens on failure. It copies source and pushes main only after successful gates. GitHub Actions builds and deploys dist, then verifies the published release and SEO routes. Inspect Actions status rather than assuming a successful push means publication.

## 3. Acceptance after deployment
- Homepage Get Started => study abroad or internships. Candidate route /internships/ offers sign in and create account. Study abroad remains /student/. Admin remains /workspace/operations/ and has Internships in the sidebar. Use the existing authorized email. No separate candidate administration account is created.
- Use a controlled candidate test account; verify actual EDMIIT OTP receipt, code screen, sign-in, and profile save. The same email may hold independent candidate/student identities. One account cannot read the other's private records. Test student sign-in and existing document download/upload flow as well.
- In Admin > Internships > Job posts create a draft, choose a sector and template (or custom), edit the description, responsibilities, eligibility, location, mode, duration, compensation and deadline. Do not publish fake vacancies. Publish only an approved real job; check the public homepage, candidate Explore internships, and the public link /internships/jobs/?job=... . Test native share, WhatsApp and copy-link. Draft/closed/expired jobs never appear as open. Job details are revision-checked.
- Apply from the candidate portal, inspect the application and profile in the admin portal, update its status and verify it in My applications. Reopen candidate tab or return focus; while visible, list and overview refresh within a 60-second polling cycle. Detail forms refresh on opening and reject outdated posting revisions when submitting. No WebSocket/push delivery is claimed.
- Internship enquiries enter admin Internship enquiries; education-loan enquiries enter the existing admin loan queue. Confirm status history and recheck the student side, which is intentionally separate from internship applications.
- For scale: existing OTP reservation cap is 60 starts per rolling 24h, shared across portals, plus Google mail quotas. Current Apps Script/Sheets design is not a high-concurrency database. Monitor actual server latency and quotas; do not increase caps without adjusting mail capacity and abuse protection.

## 4. Validation performed and boundaries
The single Apps Script parsed and initialized in a Node VM with 68 exact routes, 23 schemas, 16 blocks and 132 universities. Actual backend source was executed with simulated Apps Script services, including additive migration, same-email isolated identities, admin permissions, publish/edit/close, candidate profile and application, duplicate protection, revisions, enquiry, and status propagation. Existing student, admin, OTP, OCR parsing, SEO, media integrity, deployment gate, both Pages builds and built publication contract passed. Chromium executable in the preparation environment was incomplete, so the existing and newly added live-style browser tests must pass on your PC/CI (not marked as completed). Apps Script endpoint, Google mail delivery, Drive/OCR and real production publication were not tested or changed in the live environment. Actual job posts start empty; no fictional local jobs/companies are imported.
