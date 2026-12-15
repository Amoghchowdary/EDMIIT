# EDMIIT V19 — Apps Script backend update

Existing URL: https://script.google.com/macros/s/AKfycbwuzCAc6eEY-Cyph6BYoCmstsbHk9mCPEK4Z_PeoikZR6XCKOjsvvzg7_4YRmnVoqrhLQ/exec

Canonical site: https://www.edmiit.in/ • Administrator: edmiit.ind@gmail.com.

1. Back up the existing Apps Script revision, private Sheets and Drive data. Keep the existing `V14_SHEET_ID`, `V14_DRIVE_ID`, `V14_SECRET`, `V14_SEQ` and `V14_SITE` Script Properties. Do not create a new project or change the web app URL.
2. Replace Code.gs with the V19 file. Directory.gs and appsscript.json are unchanged; replace only if missing/mismatched. No HTML belongs in Apps Script. Save the project.
3. Run **setupEdmiit** in the editor as the admin. This is required: it adds `mobile_number` and `request_id` to the end of existing Enquiries and Loans sheets. Existing rows and all other tables remain intact; a mismatched non-V18 schema blocks the migration instead of overwriting it. Confirm execution success.
4. Deploy → Manage deployments → Edit the existing web app → New version. Execute as Me (the EDMIIT owner); Who has access Anyone. Preserve the `/exec` URL. The legacy verified-enquiry and account operations remain available during the rollout. The new frontend does not request enquiry OTP.
5. Open the existing `/exec?health=1` endpoint in an incognito browser. Expected JSON: `{"ok":true,"service":"EDMIIT V16 JSON OTP Sheets","protocol":16,"accountModes":18,"publicEnquiries":19}`. The existing service/protocol and account modes are retained; the new publicEnquiries marker is mandatory.
6. From the V19 source directory, run `npm run verify:apps`. Only after this succeeds run the deployment script. GitHub Actions also verifies real browser CORS before publishing.

Direct public enquiries require name, email, mobile number, consent and an idempotent request reference; the backend validates them and uses a honeypot, submission limits and duplicate protection. These controls are not proof of identity. Contact details are unverified; staff should confirm them before acting. Best-effort admin alerts are capped and preserve a mail quota reserve for OTP. No public enquiry OTP or verification email is sent to the submitted address. Student/admin OTP and account access restrictions remain mandatory. Existing student loans inherit the onboarding mobile number when available.

Acceptance: submit a test counselling enquiry and test education loan enquiry without OTP, confirm both mobile numbers in the existing Sheets and admin portal, test registration and onboarding with a controlled email, returning student sign-in and admin OTP. Ensure no real passport number or confidential file collection is enabled before approved privacy and security controls. Existing Sheets records are not application-level encrypted. Actual Google service calls and OTP mail delivery are not certified by local tests.

Rollback: retain the previous backend revision and Git commit. Revert frontend before rolling back backend; the added columns are compatible with the earlier prefix-based schema. Do not delete data or script properties.
