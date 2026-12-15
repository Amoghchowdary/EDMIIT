# EDMIIT V21 — Apps Script update

Existing web app URL: https://script.google.com/macros/s/AKfycbwuzCAc6eEY-Cyph6BYoCmstsbHk9mCPEK4Z_PeoikZR6XCKOjsvvzg7_4YRmnVoqrhLQ/exec

Canonical site: https://www.edmiit.in/ • Administrator: edmiit.ind@gmail.com.

1. Back up the existing Apps Script revision, private Sheets and Drive data. Preserve `V14_SHEET_ID`, `V14_DRIVE_ID`, `V14_SECRET`, `V14_SEQ`, `V14_SITE` and any approved document-collection configuration. Do not create a new project or reset storage.
2. Replace `Code.gs` AND `Directory.gs` with V21. The new 132-institution directory must match the frontend. `appsscript.json` is unchanged. No HTML belongs in Apps Script.
3. Run `setupEdmiit` in the editor under the designated admin account; confirm the existing spreadsheet and folder IDs. This release introduces no new schema columns. Current qualification, course/stream and specialization are stored in the existing intake fields. Legacy V19 submissions still work while the deployment rolls out. Existing historical free-text education records are not silently reclassified; the student can select the proper categories when editing.
4. Deploy → Manage deployments → Edit existing Web app → New version. Execute as Me (EDMIIT owner); Who has access Anyone. Preserve the same `/exec` URL. The API remains JSON-only. No new Google OAuth scopes are required by the added email and lookup logic.
5. Open `/exec?health=1` in an incognito window. Expected JSON: `{"ok":true,"service":"EDMIIT V16 JSON OTP Sheets","protocol":16,"accountModes":18,"publicEnquiries":19,"studentWorkspace":20,"performanceRelease":21,"universityCount":132}`.
6. Run `npm run verify:apps` from the V21 directory. Only deploy frontend if this succeeds. GitHub Actions also checks browser CORS.

## Account and mail behavior

The public account hint endpoint checks a syntactically valid email for Sign In/Create Account after a short debounce. It returns only an availability boolean and a message, never names, IDs or student records. The server also checks again at OTP start and verification, so duplicate registrations do not send OTP. This intentionally discloses limited account existence information: cache-based global and email-specific throttling is best effort, not comprehensive protection against account enumeration. Consider a stronger abuse-control gateway before high-volume rollout. Student/admin authentication still requires OTP (5-minute expiry, 5 attempts, resend interval). The EDMIIT administrator allowlist is unchanged. Public counselling/loan forms remain direct with mandatory mobile numbers and no OTP. Staff alerts remain bounded; no unsolicited OTP is mailed to enquiry addresses.

OTP messages use `MailApp.sendEmail` with a branded HTML template, embedded PNG logo via CID, visible six-digit code, plain text fallback, expiry warning, EDMIIT sender display name, and official website/support links. The actual From address is determined by the deploying Google account and MailApp. Verify rendering and delivery in the real inbox; simulation does not send real mail. Mail quota remains limited by Google and existing app limits.

## Checklist and documents

Students tick a checklist item to submit it as Ready for review. Unticking before review returns it to Not started. Staff verify or request corrections separately. A student cannot uncheck Reviewed or Not applicable items or write admin review status.

Admin → Student intake & documents → Select student → Download document. Downloads use authenticated API calls and a browser Blob, not public Drive links; admin download events are audited. Existing files can be retrieved even while uploads are disabled. The API never exposes raw Drive IDs to the frontend. Existing document collection flag is preserved. If not enabled, the vault now says secure uploads are not enabled and hides the upload controls. **Only after approving privacy, malware scanning, private access, retention and storage controls**, the owner may set Script Property `V14_UPLOADS_ENABLED` to `YES` (remove or change it to disable). That existing flag also permits backend passport-number collection; the V20 frontend does not request passport numbers. Never collect real confidential files until the operational process is approved. Google Sheets is not application-level encrypted. File type and size checks are not malware scanning. Downloads tested using synthetic files only. Test on actual Google Drive before production acceptance.

Rollback: retain previous revision and Git commit; revert frontend before backend. Never delete existing Sheet or Drive data. V21 local tests use a Google-service simulator, not real Google calls.
