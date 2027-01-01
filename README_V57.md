# EDMIIT V57 — student presentation and public SEO

V57 is a frontend-only release. The working V56 Apps Script URL, single Code.gs,
manifest, authentication, internship APIs, student document policy, and Sheets schema
are retained. The bundled backend source is a reference copy of V56. Do not replace
or redeploy the Apps Script project for this version.

## Client changes
- Overview, Messages, Personal Details, Applications, Education Loans and admin
  and candidate functionality are preserved.
- Action Plan: a status-distribution doughnut uses actual application records.
  The dated account/document graph uses account creation, profile completion,
  current session login, and actual saved-document upload timestamps in IST.
  It does not infer historical logins or country-specific milestones. The previous
  universal portal activity and journey flow are removed from the student presentation;
  assigned guidance, application timeline and tasks remain available.
- Fee Records: fee totals (separate currencies), fee details and recorded receipts
  use the original Overview tile palette. No payment or student receipt-upload
  mechanism has been introduced.
- Documents Vault: select a document type. Only the selected pending upload
  is shown; uploaded document tiles remain visible and locked (one file per type).
  Added/pending summaries match Overview cards. OCR, admin download, private storage
  and consent remain unchanged.

## Deployment (Windows PowerShell)
Extract the archive into the existing EDMIIT releases directory.
Use the existing clean main-branch clone; adjust paths if needed. Node >= 22.13,
Git and a working browser download/network connection are required.

```powershell
Set-Location "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\EDMIIT_V57_LIVE"
Set-ExecutionPolicy -Scope Process Bypass -Force
.\Deploy-V57.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
```

The script explicitly verifies live backend release/module 56 before local tests,
merges the current reviewed university media and loan checklist, and stops on any
failed test. Browser gates verify prior student/admin/OTP and internship flows.
The script pushes only after all pre-push gates pass. GitHub Actions must then finish
building, publishing and verifying the canonical public deployment. If a gate fails,
share the full output; do not bypass it. V56 backend reference files must not be
uploaded again. Keep the same existing Apps Script deployment.

## Search visibility
V57 has 18 canonical public sitemap pages, unique titles/descriptions and headings,
crawlable internal links, accurate Organization/WebSite and service structured data,
a new internship guidance page and destination pages. No private student,
candidate or admin route is in the sitemap. Duplicate preview builds remain noindex.
The SEO verifier expects frontend V57 and backend V56, not the stale V47 release.

Before this change the live www homepage returned HTTP 200, had a self-canonical
and indexable robots directives, and exposed a sitemap with 17 URLs. This is not
evidence that Google indexed them. No claim is made about the current Search
Console coverage or Google's ranking. The release improves crawlable public
information and brand metadata; it does not guarantee indexing or rankings.

### After GitHub Actions succeeds
1. In Google Search Console, open or verify the domain property edmiit.in.
   If unverified, use the DNS TXT value Google provides in your domain DNS host.
   Never replace unrelated DNS records. Alternatively use an existing URL-prefix
   property. The build accepts an optional EDMIIT_GSC_VERIFICATION token for the
   canonical homepage; it must be the real token from Search Console.
2. Submit https://www.edmiit.in/sitemap.xml under Sitemaps.
3. URL Inspection: https://www.edmiit.in/ — Test Live URL; if indexing is allowed,
   Request Indexing. Inspect /about-edmiit/, /study-abroad-counselling/,
   /internship-guidance/ and /study-destinations/ as well.
4. Review Pages > Not indexed > specific reason, and inspect any affected URL.
   If still not indexed, retain the inspection result and the Google-selected
   canonical so the actual reason can be investigated.
5. Confirm after publication: `npm run verify:published` and `npm run verify:seo`.
   These checks verify site delivery and crawlability, not the Google index.
   Google determines when and whether it indexes a URL.

## Validation and limitations
Local syntax, general, GAS simulation, auth state, student, admin, page build,
internship, SEO, media, OCR asset integrity, gate and published-contract tests passed.
The browser executable was unavailable here and its download was blocked; actual
Chromium tests and live app acceptance must pass on the deployment PC and in CI.
Use controlled test accounts; do not create fake vacancies or upload genuine
student identity documents for testing.
