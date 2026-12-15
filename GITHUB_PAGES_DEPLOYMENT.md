# EDMIIT V18 production deployment

Existing repository https://github.com/Amoghchowdary/EDMIIT, main. Existing Hostinger DNS and Pages custom domain www.edmiit.in remain unchanged. Pages source must be GitHub Actions.

Deploy the V18 backend update first (APPS_SCRIPT_DEPLOYMENT.md). Extract this ZIP into C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V18_LIVE, then use one PowerShell terminal:

```powershell
$ErrorActionPreference = 'Stop'
Set-ExecutionPolicy -Scope Process Bypass -Force
Set-Location 'C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V18_LIVE'
.\Deploy-V18.ps1
```

The deployment uses the existing Deployment_Folder\EDMIIT clone. It runs syntax/regression/Sheets/account-mode/Pages/media and live backend checks, fast-forwards clean repository history, preserves existing verified cached images, installs browser tooling, attempts remaining asset downloads, verifies mappings, copies source, checks for secrets and pushes main without force. No push on failed mandatory checks. The GitHub workflow retains Ubuntu 24.04 and Playwright 1.66.0, browser CORS checks, and uploads only the dist directory.

SEO: canonical production pages index by default. If the GitHub Actions variable EDMIIT_ALLOW_INDEXING is explicitly false, remove it or set true. The project-path preview and account/admin routes are noindex; the sitemap lists only canonical public pages. Search Console must be configured and ownership verified by EDMIIT. Submit https://www.edmiit.in/sitemap.xml after the workflow succeeds; inspect homepage and service URLs. Indexing and ranking are not guaranteed. No analytics IDs, business address, testimonials or partnerships have been invented.

Live acceptance: verify https://www.edmiit.in/, /student/, /student/register/, /study-abroad-counselling/, /education-loan-guidance/, /privacy/ and the unlisted /workspace/operations/ route. Check Get Started routes to registration, new and returning account OTP, both public enquiries, student onboarding and admin data. Verify on actual devices. Retain backup commit and prior script revision. Do not bypass a failed live health or browser CORS test. Review image acquisition report and usage rights; production security approval remains outstanding.
