# EDMIIT V21 — production deployment

Existing repo: https://github.com/Amoghchowdary/EDMIIT, main. Existing Hostinger DNS and Pages custom domain www.edmiit.in stay unchanged. Pages source: GitHub Actions.

First complete the Apps Script backend update and redeployment in APPS_SCRIPT_DEPLOYMENT.md. Extract this ZIP into C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V21_LIVE. Use one PowerShell terminal:

```powershell
$ErrorActionPreference = 'Stop'
Set-ExecutionPolicy -Scope Process Bypass -Force
Set-Location 'C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V21_LIVE'
.\Deploy-V21.ps1
```

The script uses the existing Deployment_Folder\EDMIIT clone, checks that the working tree is clean, fast-forwards main, preserves the existing university cache and binaries, installs compatible Chromium, tries remaining institutional assets, validates local files and builds, and pushes without force. It aborts on failed mandatory checks. GitHub Actions runs on Ubuntu 24.04, performs live API/CORS verification, collects more public media and publishes only dist. The last job verifies the published release/commit and actual WebP responses at the canonical domain. A failed post-publication check means acceptance has not passed; investigate the Actions log and roll back if necessary. An incomplete media report is explicitly a warning, not an assertion that all media are complete.

After Actions succeeds, check https://www.edmiit.in/release.json (release 21, actual logo and photo counts) and run `npm run verify:published`. If release.json is absent or old, the current site is not serving V21; check Actions and CDN/cache before blaming UI. Open /student/ for the account choice screen, /student/sign-in/ for returning students, /student/register/ for new accounts, /workspace/operations/ for unlisted admin. Get Started links to registration. Both homepage forms contain required mobile numbers and submit directly; only login/registration/admin use OTP.

SEO settings, canonical service pages, sitemap, robots, structured data and social links remain unchanged. Verify Search Console separately. Actual onboarding and contact forms must be tested on the live domain with controlled test data. Do not bypass a failed pre-deploy health or CORS gate. Do not collect real passport numbers/files without approved security and privacy processes. No application-level encryption of Google Sheets in this deployment.

University photos and logos: see UNIVERSITY_MEDIA.md. Existing repo assets are copied back into the V21 source before collection; the ZIP itself has zero cached university binaries because external downloading was blocked in this environment. All downloaded candidates must be reviewed for identity, campus and reuse permission. Earlier GitHub cache inspection identified 47 logo and 24 photo entries; current production counts must be checked on release.json. No invented institutional media are included.

V21 acceptance: register a controlled test email, select each education level and its dependent choices, save onboarding, tick and untick a checklist item, verify it in admin, and test an authorized synthetic PDF download. Verify branded OTP in the real mail client. The account check reveals a limited registration-availability hint by design; cache throttling is best effort, not comprehensive anti-enumeration protection.
