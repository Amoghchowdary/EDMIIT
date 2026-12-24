# University media — V21 (preserved V19 pipeline)

Directory: `static/universities.json` (132 campus/institution records). All IDs and country assignments retained.

Collection: `npm run assets:universities` (requires Playwright installed and Chromium downloaded). On the local deployment machine, `Deploy-V21.ps1` installs those tools and performs collection automatically before copying to Git. GitHub Actions repeats collection to fill remaining gaps; the generated public Pages artifact contains actual local WebP assets, not external logo/photo hotlinks. Local deployment collection is committed to Git; CI-only additions are included in the deployment artifact and downloadable `university-media-review` artifact, not automatically committed to Git.

Files:
- `university-media-seed.json`: previously sourced institutional references; no claim of reuse permission. Existing candidate-only seed URLs are not automatically selected.
- `university-media-approved.json`: explicit human-reviewed overrides, keyed by directory ID and `logo` or `photo`. Example format below (replace example URLs with actual verified source URLs).
- `university-media-cache.json`: generated local media paths, source, original asset URL, SHA-256, dimensions, evidence, review flag. The build regenerates the browser manifest from the cache, verifies hashes and includes the actual files. The collector retains matching valid cached files to avoid unnecessary downloads.
- `static/university-media.js`: frontend manifest. Only local WebP images are displayed. No fallback to remote `photo_url`.
- `university-media-report.json`: report for all 132 records, successes, missing assets, source references and errors. Initial offline report has no embedded university binaries. On inspection, the existing GitHub main-branch cache manifest contained 41 logos and 17 photographs; all were marked unreviewed candidates. Preserve the actual files in the repository.
- `university-media-candidates.json`: automated source-selection records and errors, kept out of public Pages build. Not automatically committed.
- `static/university-<id>-logo.webp` and `static/university-<id>-photo.webp`: actual downloaded images, created only after browser decoding and minimum-size validation.

Automatic source selection is conservative but not a substitute for human verification. It checks named organization structured data, official header identity, explicit campus caption/location and filters awards, accreditation badges, unrelated marks, icons and illustration descriptions. Campus-specific branches need matching locality and institution identity. V19 expands extraction to identity-labelled inline masthead SVGs, responsive srcset/lazy-image sources, figure captions and explicitly campus-labelled social previews. CSS-only branding and ambiguous photos may still require manual review. Some universities have several campuses or different branding; do not use a main-campus photo as a substitute for a branch. Candidate assets remain labelled in the UI and report; ensure permission and correct institution/campus identity before using them in production. No guarantee of complete media coverage.

Example manual override structure (not a real source):

```json
{
  "5": {
    "logo": {
      "url": "https://example.edu/approved-logo.svg",
      "source": "https://example.edu/brand-resources",
      "reviewed": true
    },
    "photo": {
      "url": "https://example.edu/campus-photo.jpg",
      "source": "https://example.edu/campus",
      "reviewed": true
    }
  }
}
```

When replacing an already-cached asset, remove its local WebP and rerun collection (so the newly reviewed override takes effect). `npm run test:media` validates the mapping and hashes. `npm run test:media:browser` runs a synthetic offline fixture, never representing the fixture as institution media. `npm run test:pages` confirms mapped local files are included under both the repository and custom-domain base paths.

To collect separately from deployment:

```powershell
npm ci --ignore-scripts
npm install --no-save --package-lock=false --ignore-scripts playwright@1.66.0
npx --no-install playwright install chromium
npm run assets:universities
npm run test:media
```

Review `university-media-report.json` and the downloaded files. If Actions collects additional assets, download the `university-media-review` artifact, inspect its contents and merge reviewed files/manifests into the local project before the next controlled deploy. Do not treat successful mapping validation as 132/132 media coverage. Missing assets fall back to institution initials and a direct institutional campus link, not fabricated logos or generated campus pictures.

After deployment, https://www.edmiit.in/release.json reports the actual local logo/photo count included in the published artifact. `npm run verify:published` checks that the deployed V19 routes and each mapped WebP respond; it does not certify identity, image rights, or completeness.

V21: prior cached files are decoded to detect blanks and unsuitable dimensions. A manually reviewed replacement takes priority. To exclude an incorrect asset, set `rejected: true` for that institution and asset kind in university-media-approved.json; the file will no longer be mapped. A correctly reviewed replacement must supply `reviewed: true`, `url` and `source`. Existing cache counts are candidates, not proof of correct logos or licensing.

## V43 student application carousel
The student carousel displays a locally cached photo or logo only when its
corresponding `photoReviewed` or `logoReviewed` flag is true. Human approval
must establish both correct campus identity and reuse permission before
setting `reviewed: true` in the override file. Unreviewed candidates remain
available for review but are not displayed in these application cards.
A missing or broken photo falls back to the reviewed logo, then neutral
initials; this does not assert the initials are an official mark. Existing
public-site image behavior and the media merge pipeline are otherwise unchanged.
