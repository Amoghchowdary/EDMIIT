EDMIIT V39 | Original layout, full-colour brand cards
Frontend release 39, backend module/performance release 37 (unchanged).
Do not reinstall or upgrade Apps Script for this frontend-only release if V37 passes verify:apps.

Extract the ZIP and run from its EDMIIT_V39_LIVE folder in PowerShell:
Set-ExecutionPolicy -Scope Process Bypass -Force
.\Deploy-V39.ps1 -Repo "C:\Users\SarkshGroups\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"

Scope:
- Existing overview markup, tile ordering, metrics, grid, responsive layout and public website are retained.
- Full backgrounds use the existing public homepage story palette (14 different overview tile colours).
- All eleven document collection cards receive stable document-specific colours and vector icons. Personal details certificate scanner reflects the chosen type. Upload/consent, OCR and private storage behavior are unchanged.
- In Messages, both existing letter E avatars display the original EDMIIT logo asset.
- Top bar is deep brand navy; the logo retains its white backdrop and the message button uses amber. Workspace uses the public website's off-white.
- No new assets/dependencies, no new API calls.

The V38 loan checklist-only section is retained. If an approved generic education loan checklist is available, place it at static/education-loan-checklist.pdf before deployment (no student personal information).

Verification: syntax, student view regression, 14 exact overview tiles, unique 11 document icons and colours, primary foreground/background pair contrast >=4.5:1, Pages builds, SEO, OTP state, database/Apps Script simulation, OCR asset integrity, gate simulation and university media tests passed. Browser execution on the preparation machine remained unavailable because its Chromium executable is missing; the strengthened browser gate remains mandatory in the PowerShell deployment and GitHub Actions. No new live OTP/OCR or production deployment is claimed.

After GitHub Pages deploy:
npm run verify:published
npm run verify:seo
