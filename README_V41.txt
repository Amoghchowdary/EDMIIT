EDMIIT V41 - Upload state correction and minimal Messages
Frontend release 41, V37 Apps Script backend unchanged.

V40 deployment problem: browser test used a case-insensitive substring match for Submitted, which can also match Not submitted. V41 waits on a saved-state marker emitted only after the server upload acknowledgement and both document action controls are rendered. It additionally checks exact Submitted text, action visibility, unique Download/Remove and the Replace control. No gate is bypassed. The saved action row has explicit hidden state and an idempotent update. A replacement cannot duplicate buttons.

Messages student page: removed duplicate contact sidebar, retained one actual EDMIIT admissions logo in the conversation header, shortened labels, single conversation column with brand colours, compact composer. Admin conversation and secure messaging backend unchanged.

Extract the new V41 ZIP alongside the previous versions and run:
Set-ExecutionPolicy -Scope Process Bypass -Force
.\Deploy-V41.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"

Recommended quick preflight on existing Windows Playwright installation, within V41:
npm install --no-save --package-lock=false --ignore-scripts playwright@1.66.0
npx --no-install playwright install chromium
npm run test:auth:browser

All deterministic tests passed, including VM saved-card state/action regression, existing Apps Script simulator, OCR and OTP, Pages/SEO. Actual Chromium test was attempted but could not start in the preparation environment (browser executable missing). Browser acceptance and live deployment remain pending. Do not skip or disable the gate.
