# EDMIIT V13 — GitHub Actions + Apps Script deployment

## Fixed project links
- Repository: https://github.com/Amoghchowdary/EDMIIT
- Git remote: https://github.com/Amoghchowdary/EDMIIT.git
- Branch: main
- Apps Script deployment: https://script.google.com/macros/s/AKfycbzrXse41fValmofSB3vibWAUUPkjeNN9loZZV9If2sj6UbKgbBIfiA1OQqlJAisVYzc/exec
- Expected default Pages URL after successful publication: https://amoghchowdary.github.io/EDMIIT/

The exact URLs are in deployment.json, the Apps Script URL is the default in cloud.mjs, and the config generator uses it automatically. Do not change the deployment ID unless Google issues a new one. The URL itself is public configuration, not an authentication secret.

## Architecture and current acceptance boundary
GitHub Pages publishes only the public website via the `dist/` artifact. It cannot run Node.js, SQLite or the existing authenticated V13 APIs. Apps Script in this project is a signed persistence service, NOT a public browser API. Student registration/login, private admin, document uploads, counselling and education loan submissions require the Node gateway. Do not put the HMAC key, encryption key or admin credentials in a Pages artifact or frontend JavaScript.

The public Pages build is functional for brand animations, university browsing, country filters, university overlays and external social links. Until a separately hosted HTTPS gateway is configured, submission forms are replaced by an explicit unavailable-service message and student links point to that message. This is intentional fail-closed behavior, not a complete production portal. When a gateway origin is configured, forms become links to the gateway's same-origin forms and student links route to its `/student` page. The public profile guidance action carries the selected public university ID; no personal information is collected in Pages or placed in a URL. No admin links appear in the public build. All the full V13 features remain in the Node application, unchanged in layout. The gateway itself is still a restricted test-data pilot, not approved for public real student records.

## 1. Prepare and verify locally
Use Node.js 22.13 or higher and Git for Windows. Extract under `C:\Users\MYPC\Desktop\Edmiit` and run from the new folder:

```powershell
Set-Location 'C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V13_GITHUB_READY'
npm ci --ignore-scripts
npm run check
npm test
npm run test:apps
npm run test:pages
npm run build:pages
```

`npm run assets` attempts to cache the public stock photos; failures preserve their existing online fallbacks. Institutional media remains incomplete and unverified.

## 2. Configure the actual Apps Script deployment
Read `APPS_SCRIPT_DEPLOYMENT.md` for the original backend design, encryption, operational limits and setup. The supplied URL has already been filled into this package. Run `npm run verify:apps` to check the live read-only health response. Expected JSON: `{"ok":true,"service":"EDMIIT V13 persistence","protocol":1}`. This checks service identity, not signed writes, storage setup or security.

The `/exec` URL is not an editor link. Open the Apps Script project editor yourself. Back up any existing script, copy `apps-script/Code.gs` and `apps-script/appsscript.json` into the intended project, and deploy a new version of the existing deployment if it is the same EDMIIT project. Do not replace unrelated scripts. Run `Prepare-Cloud-Config.ps1` once in PowerShell to generate a local `.env` with two different secure keys and non-demo admin credentials. If this deployment was already initialized, use the existing matching bridge secret and data key instead; never regenerate a key for existing encrypted data. Set only `EDMIIT_BRIDGE_SECRET` in Apps Script Project Settings > Script Properties; keep `EDMIIT_CLOUD_DATA_KEY` and admin credentials exclusively with the gateway. Run `setupEdmiit()` in the editor, authorize it, verify the new sheet and folder are private, and use Manage deployments > Edit > New version to publish. Configure execution as the owner and access as required for the server-to-server signed requests (if Workspace policy allows). Re-run `npm run verify:apps`, then `npm run dev:apps` and run fictional-record acceptance checks. No secrets should be shared in chat or committed to GitHub.

## 3. Initial Git upload
At the time the connector was inspected, the public repository had size 0 and default branch main. The included `Deploy-GitHub.ps1` performs an initial-only upload, checks the remote is empty, reruns regression and Pages tests, stages files with exclusions, checks for sensitive paths and pushes without force. It requires Git authentication and Git author configuration on your PC. Do not run the initial-only script against a repository with existing commits.

```powershell
Set-Location 'C:\Users\MYPC\Desktop\Edmiit\EDMIIT_V13_GITHUB_READY'
Set-ExecutionPolicy -Scope Process Bypass -Force
.\Deploy-GitHub.ps1
```

No commit or push was made remotely during preparation. The public repository must never contain `.env`, databases, uploaded documents or keys. Inspect `git status` before any future commits. The initial script refuses to overwrite existing local or remote Git history.

## 4. Configure Pages
In repository Settings > Pages > Build and deployment, select GitHub Actions as Source. If the first push ran before Pages was enabled, use the Actions tab to manually run the `EDMIIT V13 Pages` workflow on main. The included `.github/workflows/pages.yml` checks syntax and regression suites, builds the public artifact, then deploys it. Pull requests run tests/build only. Verify the deployment job actually succeeds and inspect the `github-pages` environment URL. The build gets the base URL from `actions/configure-pages`, so both `/EDMIIT/` project paths and custom-domain root paths are supported. Custom domains are configured in repository Settings > Pages, not by a hardcoded CNAME in the Actions artifact. Follow the GitHub Pages DNS instructions for the domain you provide and enable HTTPS. Once domain ownership, content and media are approved, set repository Actions variable `EDMIIT_ALLOW_INDEXING=true` and redeploy; the default public preview has a noindex meta tag. This does not guarantee indexing.

## 5. Gateway origin (not yet hosted)
The gateway requires a separate Node host. For a restricted HTTPS test pilot only, the server supports `EDMIIT_PILOT_ORIGIN=https://<your-workspace-host>` (no trailing slash), `EDMIIT_PILOT_ACK=TEST_DATA_ONLY`, and `npm run dev:apps`. It binds to loopback and expects the reverse proxy to preserve the exact configured Host and forward HTTPS requests. Protect this test host using a private access layer; enforce TLS, do not expose port 8080 directly, and keep secrets in the host's private environment. Production mode is deliberately still rejected. The reverse proxy and pilot mode have not been verified on a real host. Do not publish a gateway link until it is actually accessible to intended pilot testers and verified. The eventual production service needs MFA, malware scanning, privacy/consent, secure key management, backups, production architecture and load testing before accepting real passport or academic data.

Once the gateway is independently verified, set the non-secret repository variable `EDMIIT_GATEWAY_ORIGIN` under Settings > Secrets and variables > Actions > Variables to its HTTPS origin. Run the Pages workflow again. This variable is not the Apps Script /exec URL. Leave it unset until the gateway is operational. Private admin access is on the gateway at `/workspace/operations` and never linked from Pages. The exact custom domains have not yet been supplied.

## 6. Verification actually performed
- GitHub connector metadata: public repo, empty size, main default, push permission available.
- Exact URL config, Node syntax, V13 regression, Apps Script service-double simulation, static build for project path and custom domain: passed.
- Offline Chromium public site smoke check at 390×844, 820×1180, 1920×1080: country filter, profile overlay, disabled submission forms: passed. Live navigation was blocked by the environment, so this does not prove deployed path behavior.
- Live `npm run verify:apps`: fetch failed in this environment. No deployment or Google storage mutation was performed. Live Google authentication, Google service calls, GitHub Actions execution, DNS, real gateway hosting and production acceptance remain pending.
