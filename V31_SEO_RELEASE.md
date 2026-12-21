# EDMIIT V31 — on-page & geographical SEO
Date: 19 December 2026. Frontend 31, existing backend/module 30, authentication 25, protocol 16.

## Before: live V30 observed
- Canonical homepage https://www.edmiit.in/ returned HTTP 200, index,follow and self-canonical.
- Apex HTTPS, HTTP apex and GitHub project URL ended at the canonical HTTPS www homepage.
- robots.txt returned 200, Allow: / and the canonical sitemap location.
- sitemap.xml returned 200 with four public routes. /study-abroad-counselling/ returned 200 and index,follow.
- release.json returned release 30, 132 institutions, 54 cached logos and 34 cached photos.
- Screenshot supplied by owner shows Google Search Console with 0 indexed and 2 not indexed; the actual exclusion reason and affected URLs were not shown. Cannot conclude that Google has blocked the site or that noindex is the issue.
- No access to private Search Console inspection/report data was established. No indexing claim inferred from HTTP status alone.

## After: V31 local build (not yet deployed)
- 16 public, indexable canonical URLs: homepage, three existing service/guide pages, India planning guide, destination hub, ten destination-specific guides.
- Ten country guides for UK, USA, Canada, Australia, Germany, France, Netherlands, Spain, UAE and New Zealand. Each includes course and application considerations, funding planning, links to relevant existing institution sites, and links to further EDMIIT guidance. Institution directory entries are not asserted to be independently verified partnerships.
- India-focused content in titles, meta descriptions, English-India HTML language and site structure. No invented local branches, street address, reviews, geo-coordinate tags or guaranteed ranking claims.
- Crawlable links in the existing homepage footer and shared guide footer; navigable breadcrumbs on public information pages; all sitemap pages reachable by anchor links from homepage.
- Unique titles/descriptions, canonical URLs, existing social metadata, Organization/WebSite/WebPage/BreadcrumbList and relevant Service JSON-LD. No fake LocalBusiness markup.
- XML sitemap generated from the public page registry; privacy/account/operations excluded. Preview builds remain noindex and intentional index opt-out remains supported.
- Optional GitHub Actions repository variable EDMIIT_GSC_VERIFICATION supports a supplied Google HTML meta verification token on the canonical homepage only. No token invented or changed.
- Authentic institution media preservation, OTP, OCR, student/admin design, existing database and Apps Script untouched. Code.gs identical to V30.
- Automated SEO checks: unique metadata and H1, canonical and noindex policy, sitemap exactness, structured data parsing, reachability link graph, all 132 institution references, preview and opt-out handling. Production SEO verification checks published HTTP 200, canonical, index directive and sitemap.
- Local syntax, server regression, Apps Script simulation, auth, student view, page build, media mapping, SEO tests passed. Chromium executable unavailable here; browser checks remain mandatory on deployment PC and GitHub workflow. Actual ranking and indexing are not confirmed.

## Deployment
Extract EDMIIT_V31_SEO.zip. Run in that folder (edit path only if your repo differs):
```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
.\Deploy-V31.ps1 -Repo "C:\Users\SarkshGroups\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
```
The script can also detect an adjacent Deployment_Folder or Delpoyment_Folder clone if exactly one exists. No Apps Script changes or migration required. Keep existing /exec and backend release 30. Preserve existing university media and perform all mandatory tests before push. GitHub Actions checks publication and SEO.

After the workflow succeeds, run:
```powershell
npm run verify:seo
```
Expected: sixteen public URLs respond on canonical www domain, indexable markup, sitemap matches. This verifies crawlability, not Google index coverage.

## Search Console actions (owner must perform)
1. Select the edmiit.in Domain property (or canonical HTTPS www URL-prefix property). Confirm DNS ownership if needed. Do not remove existing verification.
2. In Indexing → Pages → Why pages aren't indexed, open each reason and examples. Record reason, affected URL, last crawl. If examples are student/login/private pages then noindex is intentional. If homepage or public guides are excluded, inspect the exact reason.
3. Sitemaps: submit https://www.edmiit.in/sitemap.xml after V31 is published. Confirm status Success and discovered URLs. Do not submit account or operations URLs.
4. URL Inspection: inspect https://www.edmiit.in/, https://www.edmiit.in/study-abroad-from-india/, and https://www.edmiit.in/study-destinations/. Test Live URL and request indexing if allowed. Verify Google-selected canonical when data becomes available.
5. Monitor Pages and Performance reports. An indexing request and sitemap are discovery hints, not guarantees of inclusion or ranking. Recrawling may take days to weeks. No paid indexing or mass URL submissions needed.
6. For city-level/local SEO, supply actual EDMIIT office/service area, customer-facing hours, official phone and verified address if applicable. An eligible Google Business Profile must represent real operations. If the business is online-only, use India-focused organic SEO rather than creating an invented location. Add city pages only when they have genuine locally useful information and service availability.

Reference: Google Search Central, Ask Google to recrawl URLs (https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl), crawling/indexing FAQ (https://developers.google.com/search/help/crawling-index-faq), managing multi-regional sites (https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites/).
