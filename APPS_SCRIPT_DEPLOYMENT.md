# EDMIIT V30 deployment — backend first

Use the existing production Apps Script project. Back up Code.gs, appsscript.json,
the private Sheets workbook and Drive configuration. Do not recreate the project,
change the /exec URL, clear Script Properties, or make student files public.

1. In Apps Script, Project Settings > enable "Show appsscript.json manifest file in editor".
   Replace Code.gs with apps-script/Code.gs and appsscript.json with apps-script/appsscript.json
   from this release. Save both. The manifest adds Drive API v3 and the Google Docs scope.
   Check that Drive API (v3) is listed under Services; if using a standard Google Cloud project,
   enable the Google Drive API there as well. Do not add a second service with the same symbol.
2. Run upgradeV30 from the editor as the authorized EDMIIT admin. Accept the newly requested
   Google authorization. This appends Intake.academic_records and Documents.ocr columns
   without deleting existing records, enables uploads only for restricted storage,
   and checks the Drive API. Confirm uploadsReady:true and ocrReady:true.
3. Run checkBackendHealth. Expected: ok:true, uploadsReady:true, ocrReady:true,
   protocol:16, performanceRelease:30, moduleRelease:30, authRelease:25.
   If not, resolve the actual problem before proceeding. checkDocuments and checkOTP
   help diagnose storage and auth readiness. A live OCR conversion is not tested by health.
4. Deploy > Manage deployments > Edit the existing Web app > select New version > Deploy.
   Execute as Me (EDMIIT administrator), access Anyone. Retain the original /exec URL.
   The public web app enforces authenticated per-student document access; Drive must remain
   restricted to authorized people. Review explicit file/folder permissions, retention,
   and malware handling; a general-access check alone is not a complete privacy audit.
5. In extracted frontend folder run npm run verify:apps. Only proceed if it passes.
   Run Deploy-V30.ps1, which runs local checks, live verification and Chromium tests before Git push.
6. After Pages is published run npm run verify:published. Test using the supplied fictional
   qa/ocr-sample.png before any real certificate. From Document vault select SSC, upload
   the sample, wait for the saved status and then detected-details status. Open Personal details,
   compare the OCR fields with the sample and change a value. Save, leave and reopen the page,
   and check that the saved value persists. Confirm staff messages and unread notification count.
   Remove the sample from the vault after testing and remove the test profile's sample values.
   Verify actual OTP email delivery, real CORS and private file access on two authorized test accounts.

OCR is best-effort Google Drive conversion, not certification or guaranteed recognition.
Academic document scans appear in the corresponding certificate record. Existing verified identity
is not overwritten; use the certificate-name/date action and review before saving. Document upload
succeeds independently of scanning; failed scans can be retried or manually entered.
