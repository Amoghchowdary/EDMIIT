# EDMIIT V32 deployment — backend first

Use the existing production Apps Script project and its current database, private
Drive folder and script properties. Back up the existing Code.gs and data first.
Do not reset the database or create a new /exec URL.

1. Replace the existing Code.gs with the single V32 Code.gs in apps-script/.
   Confirm the supplied appsscript.json manifest matches the project; the Drive
   API v3 advanced service and Google Docs scope are required for OCR. If using
   a standard Google Cloud project, ensure its Drive API is enabled.
2. Save and run upgradeV32 from the editor as the authorized EDMIIT administrator.
   This uses the existing V30 non-destructive schema upgrade; no new columns or
   tables are introduced. Accept authorization if requested.
3. Run checkBackendHealth. Expect ok:true, uploadsReady:true, ocrReady:true,
   protocol:16, performanceRelease:32, moduleRelease:32, authRelease:25.
   If it fails, diagnose with checkDocuments/checkOTP. Health does not prove that
   an actual OCR conversion or email will succeed.
4. Deploy > Manage deployments > Edit existing Web app > New version > Deploy.
   Execute as Me (administrator), access Anyone. Retain the existing /exec URL.
   This public endpoint enforces authenticated student ownership; the underlying
   files must remain private. Review permissions and retention independently.
5. Run Deploy-V32.ps1 in the extracted frontend folder, with -Repo if needed.
   Its tests and live health check must pass before Git push.
6. After Pages is published, run npm run verify:published. Use a fictional
   document first: Personal details > select document type > choose file >
   upload & scan. Confirm detected fields appear in the same editable form,
   review and save, reopen to verify persistence, and confirm the existing
   Document vault shows the file. Also verify vault-initiated scanning, retry
   after unsuccessful scanning, OCR accuracy, OTP delivery, CORS, and separate
   test accounts' document ownership. Remove test documents and values afterward.

OCR is best-effort, with no guarantee of recognizing every field or format.
Unknown fields remain editable rather than invented. The verified login email
is not changed by OCR. A scan suggests values; the student reviews and saves.
Upload is independent of OCR success; retry does not require uploading again.
