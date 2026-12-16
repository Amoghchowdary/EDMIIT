# EDMIIT V24 — one Apps Script file

Install into the EXISTING EDMIIT Apps Script project, using the configured administrator account (edmiit.ind@gmail.com). Deployment URL remains the existing `/exec` URL from deployment.json. Do not create a new project or database.

## 1 — Back up and install

1. Back up the existing deployed source and private spreadsheet/Drive data. Keep all Script Properties, particularly V14_SHEET_ID, V14_DRIVE_ID, V14_SECRET, V14_SEQ, V14_SITE and V14_UPLOADS_ENABLED. Do not change, reset or regenerate them.
2. REPLACE the ENTIRE contents of the editor's `Code.gs` with the supplied `apps-script/Code.gs`. All 15 functional blocks are already inside that single file.
3. If you installed any prior EDMIIT scripts, back them up then remove their redundant copies: Directory.gs, Admin.gs, Auth.gs, Catalogue.gs, Diagnostics.gs, Enquiries.gs, Intake.gs, Mail.gs, Router.gs, Runtime.gs, Security.gs, Settings.gs, Storage.gs, Student.gs. These functions are now contained within Code.gs. Do not remove unrelated scripts. The supplied appsscript.json is the unchanged manifest, not another code file.
4. Save. Run `checkRouting`, `checkDatabase`, `checkOTP`, `checkSessions`, `checkEmail`, `checkDocuments`, `checkChecklist`, `checkBackendHealth` from the Run dropdown under the administrator. These do not send email. Each should report `ok: true`. If a property or existing table is missing, investigate the existing project and restore the existing data rather than initializing a new database. `setupEdmiit` is for setup only; routine V24 replacement does not require running it.
5. Optionally run `sendAdminMailTest` ONCE under the authorized administrator. This sends one non-OTP test message only to the configured administrator inbox. Inspect the inbox/spam and Execution log. `Accepted by MailApp` is not proof of inbox delivery. `MAIL_QUOTA` indicates an exhausted provider quota; `MAIL_PERMISSION` indicates authorization or policy issues; `MAIL_UNCONFIRMED` is an ambiguous provider failure. Do not share OTPs or credentials in logs or screenshots.

## 2 — Redeploy the same Web app

Deploy → Manage deployments → Edit the existing Web app → New version → Deploy. Execute as: Me (the EDMIIT owner); Who has access: Anyone (anonymous visitors must be able to call the API). Keep the existing `/exec` URL. Saving an editor file does NOT update the deployed web app.

Open `/exec?ping=1` and `/exec?health=1`. Both must show `ok:true`, `protocol:16`, `performanceRelease:24`, `authRelease:24`, `moduleRelease:24`, `universityCount:132`. The first mode is `ping`, the second `deep`. Then run `npm run verify:apps` from the frontend. Do not proceed on a failure.

## 3 — Complete frontend deployment

Follow GITHUB_PAGES_DEPLOYMENT.md and Deploy-V24.ps1. Frontend and backend must both be V24. The production site reported V21 before this build. Release/source editing alone does not deploy either application.

## 4 — Controlled production OTP acceptance

Use an authorized test inbox and account. Test both student registration and existing student sign-in, and the authorized admin sign-in. Confirm receipt in the selected inbox, not only MailApp acceptance. The code input should appear instantly; paste the six digits. Reload and use **I already have a code** without sending another email. Repeat-click Send and Verify; a new OTP should not be generated until an explicit eligible resend. Verify wrong/expired codes are rejected. After a delivery failure, wait for the resend action and use the latest code. Verify student workspace opens and permissions remain intact. Test one more authorized external inbox if available, allowing for existing hourly/daily limits.

The OTP service retains 5-minute validity, 5 incorrect attempts, 60-second send cooldown, 3 reservations per inbox/hour, 60 reservations per rolling day. `checkOTP` reports quota and reservations; do not bypass abuse protection or manually erase challenges. Timing metadata separates server reservation, lock and mail time; real inbox delivery time is external and must be observed.

Rollback: redeploy the previous Apps Script version and restore the corresponding frontend commit. Keep Sheets, Drive and existing Script Properties intact.
