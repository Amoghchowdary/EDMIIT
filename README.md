# EDMIIT V20 — Student workspace & branded email

Production: https://www.edmiit.in/ — GitHub: Amoghchowdary/EDMIIT, main.

Separate integrated release based on V19. Existing homepage design, quotations, pendulum, university orbit, education loans, enquiry mobile fields, no-OTP public enquiries, academic login video, SEO, social links and all prior portal operations retained.

- Current education: four levels, dependent course/stream and specialization menus, custom exact titles, separate intended study level abroad. Same client/server catalogue; no database schema change. Legacy records can be edited without silently changing old qualifications.
- Sign In/Create Account: email eligibility check during typing; duplicate registrations stop before OTP, server checks again. Limited account-existence disclosure and best-effort cache throttling are a privacy/abuse tradeoff.
- OTP and staff notification: branded HTML with original EDMIIT logo embedded as CID PNG, plain text fallback, sender display name and reply-to. Actual mail delivery and From address need live acceptance.
- Checklist: persistent checkbox ready/unready, independent admin review, verified items locked from student changes. Admin documents: protected byte downloads, audit trail and no exposed Drive file identifiers. Existing upload flag preserved; real documents must not be collected without approved privacy/security processes. If uploads disabled, vault hides unavailable controls.
- University assets: unchanged V19 collection system; existing repository files preserved. ZIP has no downloaded university image binaries. Complete asset identity, reuse and retrieval still outstanding. Current published counts are visible in release.json after deployment.

Deployment order: Apps Script `Code.gs` → `setupEdmiit` → new version of existing deployment → health (`studentWorkspace:20`) → `Deploy-V20.ps1` → GitHub Actions → live account, OTP and admin acceptance. See APPS_SCRIPT_DEPLOYMENT.md, GITHUB_PAGES_DEPLOYMENT.md, EDUCATION_CATALOG.md and UNIVERSITY_MEDIA.md.

Verification: local Node syntax, V13 regression, V20 GAS simulator (including catalogue parity, account checks, OTP HTML, checklist persistence, admin file download/isolation), Pages builds for canonical and project paths, media manifest test. Offline Chromium exercised the compiled homepage direct forms, account choice, all four dependent selectors, signup duplicate check, checklist, admin download of a synthetic PDF and review, and checked account/home widths 390×844, 820×1180, 1920×1080. No live Google deployment, real email delivery, actual device tests, production push or production security certification. Existing Google Sheets records are not application-level encrypted. Do not enable confidential data collection without reviewed controls.
