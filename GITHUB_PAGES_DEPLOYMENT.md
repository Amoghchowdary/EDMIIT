# V17 GitHub Pages deployment

Keep existing `https://www.edmiit.in/` domain and Hostinger DNS, and Pages source set to GitHub Actions. Repository `Amoghchowdary/EDMIIT`, main branch. Keep V16 Apps Script deployment URL and protocol 16; no new backend deployment is necessary.

1. Preserve the existing Git commit and V16 backend revision for rollback. Extract `EDMIIT_V17_LIVE` to `C:\Users\MYPC\Desktop\Edmiit`.
2. Use one PowerShell terminal:

```powershell
$ErrorActionPreference = 'Stop'
Set-ExecutionPolicy -Scope Process Bypass -Force
Set-Location 'C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V17_LIVE'
.\Deploy-V17.ps1
```

The script uses the existing `Deployment_Folder\EDMIIT` clone. It validates source, tests, live V16 API, installs the pinned browser tooling, collects public university images, verifies media manifest and both Pages builds, refuses dirty/divergent repository history, stages safely and pushes without force. Individual inaccessible image sources appear in the report; incomplete media does not block unrelated live website functionality. The script must stop on failed mandatory backend or mapping checks. Do not bypass live verification.

3. Open https://github.com/Amoghchowdary/EDMIIT/actions . The V17 workflow pins `ubuntu-24.04` and Playwright 1.66.0, instead of using an incompatible older release on `ubuntu-latest`. It verifies real browser API CORS from the production origin before publication, downloads remaining public university media, verifies local mapping and uploads the report and actual media as a workflow artifact. The build uploads only the public `dist` directory to Pages.
4. Confirm the deployment job succeeded. Verify https://www.edmiit.in/ , https://www.edmiit.in/student/ , the unlisted admin page https://www.edmiit.in/workspace/operations/ , both OTP inquiry forms, test student onboarding, and authorized admin login. Inspect the carousel and title-card media by country. Confirm actual OTP delivery and Sheets records using controlled test accounts. Never enter real passport/document data before production security approval.

Review the `university-media-review` artifact and `UNIVERSITY_MEDIA.md`. Partial media acquisition is possible; actual identity and usage permissions require review. If a mandatory browser/API check fails, leave the previous live Pages deployment in place; do not use no-cors or suppress the failure. If rollback is necessary, revert the V17 Git commit using normal Git history and rerun the previous workflow only after resolving its runner compatibility issue. No push or live acceptance was performed by the author.
