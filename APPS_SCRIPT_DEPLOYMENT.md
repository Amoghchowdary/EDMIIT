# V18 account-mode backend update — deploy first

Existing web app (unchanged): https://script.google.com/macros/s/AKfycbwuzCAc6eEY-Cyph6BYoCmstsbHk9mCPEK4Z_PeoikZR6XCKOjsvvzg7_4YRmnVoqrhLQ/exec
Production: https://www.edmiit.in/ — Admin: edmiit.ind@gmail.com.

1. Back up the currently deployed script revision, Sheets, Drive and script properties. Sign in to the Google account that owns the current deployment. Open the editor for the project owning the URL above.
2. Replace **Code.gs** with the supplied V18 Code.gs. Directory.gs and appsscript.json are unchanged from V16; replace only if absent or mismatched. Do not add Portal.html. Keep existing `V14_SHEET_ID`, `V14_DRIVE_ID`, `V14_SECRET`, `V14_SEQ`, and `V14_SITE` properties private and unchanged. No new schema, secret or storage is required. Run setupEdmiit only if health reports storage setup is incomplete; do not initialize a new project or erase records.
3. Deploy > Manage deployments > edit the existing web app > New version. Execute as Me (EDMIIT admin); Who has access Anyone. Preserve the /exec URL. The older student OTP purpose still works, so the earlier frontend remains compatible during this upgrade.
4. Open the /exec URL with ?health=1. Expected JSON contains `{ "ok":true, "service":"EDMIIT V16 JSON OTP Sheets", "protocol":16, "accountModes":18 }`. Protocol and service label are intentionally unchanged for compatibility. The accountModes marker is mandatory for V18. Run `npm run verify:apps` before the Git deployment. Browser CORS must pass separately in Actions.
5. After publication, use controlled test emails: create account, verify OTP, complete onboarding, sign out, sign in again; check duplicate registration is rejected after OTP; test both public forms and admin OTP. Confirm records in existing Sheets. Sign-in should not create an account for an unregistered email. Do not enable real passport/document uploads or accept sensitive data before privacy/security approval. Google mail quotas and OTP rate limits still apply.

Rollback: keep the prior revision and Git commit. Backend update is additive and retains earlier API behavior; if V18 frontend acceptance fails, keep the previous frontend active. Do not roll back the backend to V16 while serving V18, as V18 requires explicit account modes. Revert the frontend first if a backend rollback is needed.
