EDMIIT V38 | Student experience and branded SEO
Frontend release 38, backend module/performance release 37 (unchanged).
Do not reinstall or upgrade Apps Script for this frontend-only release if V37 passes verify:apps.
Extract the ZIP, use PowerShell, then run:
Set-ExecutionPolicy -Scope Process Bypass -Force
.\Deploy-V38.ps1 -Repo "C:\Users\SarkshGroups\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"

Education loan PDF: place the approved checklist at static/education-loan-checklist.pdf before deployment. Only publish a blank generic checklist, no student personal information. Without an approved file the portal shows an honest pending state, not a broken button. PDF is public downloadable content. The student loan page contains no enquiry, video, or interactive checklist. Public loan guidance and admin workflow remain intact.

After GitHub Pages deploy:
npm run verify:published
npm run verify:seo
Search Console: select the edmiit.in Domain property (DNS TXT verification if required), inspect https://www.edmiit.in/ and /about-edmiit/, use Test Live URL, check Google-selected canonical and indexing status, request indexing only after correct live results, submit https://www.edmiit.in/sitemap.xml. Inspect the specific reason if a page is excluded. Ensure EDMIIT_ALLOW_INDEXING is not false. Google decides when/if pages are indexed; sitemap submission is not a guarantee.

Validation: syntax, local functional suite, Apps Script simulator, OTP state, rendered pages, SEO (17 public routes), media mappings, OCR resource integrity, and release gates. The existing browser gate is retained and must pass on Windows before Git staging; Chromium binary was unavailable in the preparation environment. Real OTP, OCR and production changes are not claimed to have been verified in this release.
