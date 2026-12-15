# EDMIIT V13 — Apps Script persistence integration

## 1. Scope and architecture

This package is the original V13 website and portal frontend with its existing Node.js HTTP API, plus a signed Google Apps Script durable persistence service. It does NOT replace the Node.js API with a browser-direct Apps Script API. All existing V13 authorization and business rules remain in Node. The frontend still calls same-origin `/api/*` routes. The cloud gateway holds a temporary SQLite working database, encrypts the logical records with AES-256-GCM, and writes a versioned generation to Google Sheets via Apps Script. Uploaded documents and larger encrypted records are stored as encrypted files in a private Drive folder, indexed by the spreadsheet. The sheet contains table names, opaque record keys, ciphertext and private Drive file identifiers; it is not a plaintext operations dashboard.

On successful API POSTs, the cloud gateway waits for a successful Apps Script commit before returning success. The last committed generation is restored at startup, including the original intake encryption key sealed under the cloud data key. The signed bridge uses HMAC-SHA-256, short request timestamps, best-effort nonce replay detection, a single active gateway lease and revision checks under Apps Script LockService. No bridge or encryption secret is exposed to frontend JavaScript. A commit failure produces HTTP 503 and disables subsequent API traffic until gateway restart. A lost response can leave the outcome uncertain; check the admin portal after restarting before repeating an operation.

This is a **single-gateway, low-volume integration pilot**, not production certification. Each successful POST rewrites the encrypted record generation. The configured limit is 3,000 rows and 24,000,000 ciphertext characters, including up to 5 MiB per original document; actual Apps Script execution/response limits may be lower. Cloud mode can be slow and consumes Apps Script and Drive quotas. A prior revision is retained for recovery; older generations are removed from the spreadsheet and their Drive folders are moved to Trash on a best-effort basis. Deleted student documents can therefore remain in retained revisions or Drive Trash. Retention/deletion policies must be formalized before handling real data. The current local server binds to localhost and intentionally rejects `NODE_ENV=production` (as in V13). A public deployment will require a suitable Node hosting service, HTTPS, origin/host configuration, secure cookies, MFA, malware scanning, privacy/consent review, backup/key management, load testing and a production data architecture. GitHub Pages alone cannot run the Node gateway. Do not collect genuine passport or academic documents in this pilot.

## 2. Files

- `apps-script/Code.gs`: Google Apps Script implementation; run `setupEdmiit()` once in editor.
- `apps-script/appsscript.json`: V8 manifest, Asia/Kolkata timezone, required Google permissions.
- `cloud.mjs`: signed server-to-server bridge, encryption, state restore, commit-before-response.
- `server.mjs`: existing V13 API, with cloud mode option; default local mode retained.
- `Prepare-Cloud-Config.ps1`: generates two independent secrets and a non-default admin password into `.env` (does not overwrite).
- `.env.example`: configuration template; `.env` is ignored by Git.
- `test-cloud.mjs`: Apps Script source exercised locally against in-memory Google service doubles.
- `static/`: unchanged V13 frontend files, media, directory, social links, student onboarding, document studio and login animation.

## 3. Prepare locally (Windows / PowerShell)

Node.js 22.13+ required. Stop prior EDMIIT server (Ctrl+C). Extract the complete ZIP under your existing `Edmiit` folder.

```powershell
$ErrorActionPreference = 'Stop'
Set-Location "$HOME\Desktop\Edmiit\EDMIIT_V13_APPS_SCRIPT"
npm install
if ($LASTEXITCODE -ne 0) { throw 'Install failed' }
npm run check
if ($LASTEXITCODE -ne 0) { throw 'Syntax failed' }
npm test
if ($LASTEXITCODE -ne 0) { throw 'V13 regression failed' }
npm run test:apps
if ($LASTEXITCODE -ne 0) { throw 'Cloud simulator test failed' }
Set-ExecutionPolicy -Scope Process Bypass -Force
.\Prepare-Cloud-Config.ps1
```

The PowerShell utility asks for your real admin email and writes `.env` once. Keep both generated secrets and the admin password in a secure vault. Do not paste them into ChatGPT, commit them, share them, or use identical bridge/data secrets. The admin password is used for initial cloud state only; changing the environment password later does not reset an existing account.

## 4. Google Apps Script editor configuration

1. Open your intended Apps Script project. For an existing project, back up its code and confirm it is intended for EDMIIT before replacing anything. Prefer a new standalone script dedicated to the pilot.
2. Paste `apps-script/Code.gs` into `Code.gs`.
3. In Project Settings, enable **Show "appsscript.json" manifest file in editor**. Copy the provided manifest contents into that file.
4. In Project Settings > Script Properties add `EDMIIT_BRIDGE_SECRET`, using the exact corresponding value in local `.env`. **Do not** put `EDMIIT_CLOUD_DATA_KEY` or admin password in Apps Script.
5. In the editor choose and run `setupEdmiit`; authorize Sheets and Drive scopes. It creates a private spreadsheet and private Drive folder, and records their IDs in Script Properties. Repeat runs return the existing IDs without creating additional resources. Inspect Drive sharing and ensure only specifically authorized staff have access; do not share by link. Keep the Apps Script project restricted to trusted editors.
6. Deploy > New deployment > Web app. Select Execute as Me, access Anyone (anonymous caller allowed) if your Workspace policy permits. The gateway authenticates through the HMAC signature; public GET returns service identity only. Google may block anonymous deployments in managed accounts; do not bypass organizational policy. Copy the **deployment /exec URL**, not the editor or /dev URL.
7. Edit only `EDMIIT_APPS_SCRIPT_URL` in local `.env` to that URL. Confirm the generated bridge secret matches the script property exactly. Keep the data key safe; loss makes the cloud state unrecoverable.
8. Start the gateway:

```powershell
npm run dev:apps
```

The server stays on port 8080. Cloud mode does not fall back to the local database if the Google connection fails. For the existing standalone local V13 preview, `npm run dev` is still available, but it uses a different local database and preview credentials. Use the cloud command to test the Google backend.

## 5. Portal URLs and live acceptance checklist

- Public website: http://localhost:8080/
- Student portal: http://localhost:8080/student
- Hidden admin portal: http://localhost:8080/workspace/operations
- For cloud mode, use the administrator email and password in local `.env`, not the old demo login.

Use fictional test records only. Check registration, mandatory onboarding, country and university filter, document vault upload/download, LOR draft, chatbot navigation, two-way messaging, application and loan requests, fees and action plans. Confirm the admin receives data and that a second student cannot access it. In the private Google spreadsheet verify new revision tabs and opaque ciphertext rows; in the Drive folder verify encrypted attachments. Stop the gateway, restart, and verify the test records are still present. A second simultaneous gateway must be rejected. If the Google service is unavailable, API writes must not report success. Check response times/quotas. Do not rely on the local simulator as evidence of live Google deployment.

## 6. Repository handoff and migration

This ZIP is source-ready; the repository URL, intended branch, Apps Script editor/project URL, and deployed `/exec` URL have not been supplied. No repository push or live Apps Script deployment has been made. Do not commit `.env`, local databases, real student documents, keys or credentials. Confirm whether the repository hosting runs Node.js (not just GitHub Pages). The new Apps Script data store starts fresh; existing local SQLite records are not automatically migrated. Preserve the original V13 database and matching `intake.key` if you want a controlled migration later. Never overwrite or delete existing cloud state to fix a connection issue without a verified backup.

## 7. Verification performed for this package

- Original V13 local regression suite: passed.
- JavaScript / Apps Script source syntax: passed.
- Actual Apps Script source executed under local Google service doubles: signed request handling, rejection of invalid signatures, exclusive gateway lease, encrypted Sheets/Drive records, commit-before-response, restart restoration of document bytes and encryption key, wrong-key rejection, fail-closed commit errors.
- Live Google Apps Script deployment, real Sheets/Drive service calls, browser end-to-end cloud mode and public hosting: **not performed**. These require your deployment and account access.
