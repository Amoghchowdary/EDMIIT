# EDMIIT student portal UI update

Frontend update based on V25; existing V25 Apps Script remains required. Sidebar icon animation, focus and active navigation; EDMIIT logo in the student top bar; accessible announcement when unread messages increase while the student portal remains open. Existing 45-second foreground notification polling remains; this is not push notification when the portal is closed. Includes corrected 17-table browser fixture.

The supplied V25 code did not contain an Uplift Advisors label or a student header refresh control; no matching element could be removed or verified. Browser rendering and real admin-to-student delivery remain unverified.

Use Deploy-V25.ps1 from this folder after verifying V25 backend. The existing deployment script runs tests and pushes to the configured GitHub repository. Existing backend and data are unchanged.
