EDMIIT V40 | Compact Document Vault
Frontend release 40; V37 single-file Apps Script backend unchanged.
Only Document Vault presentation is revised. All 11 cards retain their V39 brand colours and icons.
Unsubmitted cards show the document name, icon, status, native file picker, required consent and Upload. One shared file-format and 10 MB guidance line replaces repeated copy. Samples and submission checklist links are no longer displayed in the upload cards; Document Studio sample functionality is unchanged. File name, real review notes, Download, Remove and Replace appear only after a submission. Uploads still use the same secure routes, OCR flow and 10 MB limit.

Extract the package and run from EDMIIT_V40_LIVE:
Set-ExecutionPolicy -Scope Process Bypass -Force
.\Deploy-V40.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"

All deterministic local checks, including compact card rendering, consent requirement, previous UI design, secure file handling fixtures, OCR tests and Pages/SEO build, passed.
Browser visual acceptance remains mandatory; the Chromium executable was unavailable here. No live production deployment or live OCR/OTP acceptance has been performed for V40.
