# EDMIIT V30
- Student nav: Overview, Messages, Personal details, Applications, Action plan,
  Fee records, Education loans, Document vault, Document studio. Standalone checklist removed;
  education-loan-specific preparation retained, as previously requested.
- Overview top right: notifications popover and Messages, with live unread staff-message count.
  Fixed sidebar and Welcome-only topbar preserved.
- Uploads: SSC, Intermediate, transcripts, CMM, provisional certificate and degree OCR runs
  as a separate authenticated request after saving the source file. PDF/JPG/PNG up to 5 MB.
  Google Drive conversion uses restricted storage, extracts structured fields, deletes the
  temporary Google Doc where possible, and does not save raw OCR text. Scan retries are
  deduplicated while running. The original file remains available if OCR fails.
- Personal details: detected name/date, school/college, board, qualification, year,
  roll number, CGPA, percentage, marks, grade, and supported subject rows are editable
  in the existing update form. No guessed values or automatic identity overwrites.
  Review existing identity and select the certificate name/date action when desired.
- Single backend Code.gs, two additive sheet columns, unchanged V16 protocol and V25 OTP.
  Manifest now requires Advanced Drive API v3 and Documents scope.
- Local checks: syntax, simulated Apps Script (OCR conversion mocked), auth state,
  student render, public build, media manifest and local regression passed.
  Actual browser launch blocked by missing Chromium executable in authoring environment;
  bundled browser acceptance test is mandatory on the deployment PC. Real OCR,
  production upload, email and latency are not independently verified.
