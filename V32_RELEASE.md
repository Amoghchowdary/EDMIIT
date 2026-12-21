# V32 — unified personal details and direct OCR

- Single editable student personal-details form, with scanner at its top.
- Direct upload and scan from Personal details and automatic scan from the vault.
  Both use the same stored document and do not redirect the student.
- All eleven document types can be scanned. Recognized identity, contact and
  certificate-specific fields are proposed from any one file; student review
  and save remain necessary. Source-specific marks and subjects are retained.
  Retry existing files without reupload; verified login email stays unchanged.
- Homepage duplicate post-hero navigation removed; main navigation retained.
- Six existing career-roadmap tiles animate sequentially when visible, with
  a reduced-motion alternative.
- V31 SEO content, canonical routes and indexing safeguards preserved.

## Verification
Passed: syntax, local regression, Apps Script simulation (including all eleven
scan types and SSC/passport fixtures), login-state tests, student view tests,
Pages build at both origins, 16-page SEO checks, university media checks.
The expanded browser acceptance test is included, but Chromium could not
launch in the build environment because its executable was missing. The
PowerShell deployment runs the browser gate before push.
Actual production Drive OCR, OTP and backend readiness are not verified here.
Install the V32 backend and verify live readiness before frontend deployment.

OCR recognizes supported labels and patterns, not arbitrary document content.
Results depend on the document quality and OCR conversion. The source file
is retained if conversion fails, with a retry and manual correction path.
