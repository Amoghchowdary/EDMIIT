EDMIIT V42 — Student profile, navigation, messages and OCR mapping
=================================================================
IMPORTANT: This release needs the included single apps-script/Code.gs
because profile photos and message attachments are new server features.

1. Back up the existing private spreadsheet and save the current Apps
   Script version. Do not create a new spreadsheet, Drive folder, or project.
2. Replace the contents of the existing Code.gs with apps-script/Code.gs.
   Keep the existing appsscript.json scopes and Drive advanced service (the
   included manifest is unchanged from V37). Save.
3. Run upgradeV42 as the EDMIIT editor administrator. Confirm all 17
   tables are true. This appends profile_photo to Intake and attachment /
   client_request_id to Messages; existing data is retained.
   Do not run upgradeV37: it resets the existing OCR proof flag.
4. Deploy > Manage deployments > edit the existing Web app deployment >
   New version, Execute as Me, access Anyone. Keep the same /exec URL.
5. In PowerShell, enter this extracted folder and run:
   npm run verify:apps
   Confirm V42 performanceRelease/moduleRelease, authRelease 25,
   protocol 16 and secure uploads readiness. Cloud OCR is optional
   when device OCR works. If necessary use the existing authorizeOCRV37
   and checkOCRV37 functions (fictional samples only).
6. Run Deploy-V42.ps1 with the path to your existing cloned EDMIIT repo:
   Set-ExecutionPolicy -Scope Process Bypass -Force
   .\Deploy-V42.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
   The script stops on a failed test; never skip or suppress a failed check.
7. After GitHub Actions succeeds, run npm run verify:published and
   npm run verify:seo. Check production release.json. Perform live student
   acceptance with fictional documents (not real personal data): login,
   rail expand/collapse, shared header, photo upload/removal, personal
   scan, edit/save/reopen, message attachment and staff reply/download.
   Confirm mobile layout and document Vault replacement.

V42 keeps homepage design, 14 overview metric cards and prior SEO pages.
Notifications and messages are in the common portal header; the bell shows
the existing incoming-message unread count. Student profile fields are one
form; only facts recognized from a document are suggested. Grade and
specialisation use editable suggestion lists to allow institution-specific
values. Existing confirmed fields are retained on page load. An explicit
scan can update corresponding fields, with user review and save required.
OCR supports PDF/JPG/PNG up to 10 MiB, at most first 20 PDF pages in device
OCR. Photos JPG/PNG up to 2 MiB; message attachments PDF/JPG/PNG up to 10 MiB.
No Drive link or raw file ID is returned from the new media endpoints.
No additional network request is needed for the header; the photo is
loaded once only when one has actually been saved.
