# EDMIIT V16 — production frontend

Canonical domain: https://www.edmiit.in/ (custom domain must already be configured in GitHub Pages). Repository: https://github.com/Amoghchowdary/EDMIIT, main branch. Settings > Pages > Source: GitHub Actions. Keep the existing DNS and HTTPS settings. Workflow builds for the exact custom domain root. No new CNAME or port settings are required.

Deploy the JSON-only Apps Script backend first and pass its live health check (APPS_SCRIPT_DEPLOYMENT.md). The previous V14 HTML portal will no longer be served by the updated backend; coordinate the deployment as a controlled change with rollback available.

Extract EDMIIT_V16_LIVE into C:\Users\MYPC\Desktop\Edmiit. Run in one PowerShell terminal:

```powershell
$ErrorActionPreference = 'Stop'
Set-ExecutionPolicy -Scope Process Bypass -Force
Set-Location 'C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V16_LIVE'
.\Deploy-V16.ps1
```

The script verifies dependencies, syntax, regression tests, simulated Sheets and OTP API, custom domain build and live GET/POST Apps Script health before copying source into the existing Deployment_Folder\EDMIIT clone. It refuses a dirty or divergent repo, uses fast-forward-only updates, excludes private files and pushes main without force. GitHub Actions repeats tests and health checks before publishing. Check https://github.com/Amoghchowdary/EDMIIT/actions for completion. No direct Git push or production deployment was performed by the build author.

Public routes: https://www.edmiit.in/ (including inline OTP counselling and loan forms), https://www.edmiit.in/student/ (student OTP and onboarding). Private administrative entry: https://www.edmiit.in/workspace/operations/ (not in public navigation, admin OTP only). Apps Script returns JSON, with no HTML redirect or iframe. Browser cross-origin calls use simple text/plain POST and follow Google's response redirect. A Node health check does not establish browser CORS compatibility; perform actual live OTP and form tests on the custom domain. If the browser fails to read the response, do not retry submissions blindly or replace with no-cors. Review logs, confirm whether the record was saved, and roll back or use a hosted proxy if required. 

Public home defaults to noindex unless the Actions variable EDMIIT_ALLOW_INDEXING=true is configured; student/admin pages always noindex. Admin route is not linked, but URLs and frontend code are public by design; backend authorization is mandatory. Preserve the V14 backend deployment revision and previous Git commit for coordinated rollback.

V16 additionally checks real Chromium CORS from the canonical production origin inside GitHub Actions before publishing. This check is a health-only request (not OTP delivery). If it fails, the existing Pages deployment should remain published; do not bypass it. Actual email delivery and account onboarding must be verified with controlled test accounts after successful publication.
