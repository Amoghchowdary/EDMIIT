# EDMIIT V17 — frontend media and deployment compatibility release

Production: https://www.edmiit.in/ · GitHub: https://github.com/Amoghchowdary/EDMIIT · branch main.

V17 is derived from the V16 release. The Apps Script endpoint, protocol 16, Code.gs, Directory.gs, manifest, OTP transport and database schema are unchanged. **Do not create a new Google deployment or reinitialize Sheets for this release.** The V16 API must still pass live GET/POST and browser CORS acceptance. The public site, student and hidden administrative routes remain on the EDMIIT domain. Existing security restrictions on sensitive onboarding/document uploads are unchanged.

The reported failure was caused by Playwright 1.51.1 on Ubuntu 26.04. The new workflow pins `ubuntu-24.04` and `playwright@1.66.0`, retains the browser CORS gate, and runs an offline browser image-decoding fixture. Official-site media discovery attempts all 112 records. Accepted downloads are rasterized to WebP, locally cached, associated with source URLs and checksums, and copied into the Pages artifact. See UNIVERSITY_MEDIA.md for details, collection rules and review requirements.

Extract to `C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V17_LIVE` and run `Deploy-V17.ps1` in PowerShell. The script installs browser tooling, verifies the unchanged backend, collects university media on your network, validates the manifest, and pushes the existing clone only after checks. Read GITHUB_PAGES_DEPLOYMENT.md. `npm run dev` is a local Pages preview on 8080, not a second production API.

**Incomplete media:** No institution image binaries could be retrieved in the author's restricted network environment; the distributed ZIP starts with 0/112 local logos and 0/112 local photos. Existing official-source references are retained in the seed file. Asset collection on an internet-enabled computer or Actions runner is required. The collector does not guarantee 112/112 because institutions may serve logos via CSS, deny scraping, redirect, or provide photos without campus-specific labels. Review candidate identity and rights before claiming completion. No generated or substitute image is represented as a real institution photo.

Verified locally: syntax, V13 regression, simulated V16 Sheets/OTP, both Pages paths, media selection fixtures, offline Chromium HTML extraction and image decoding, unchanged backend checks. Live runner installation, actual acquisition, OTP email delivery and production browser acceptance remain unverified in this environment. No push or Apps Script modification performed.
