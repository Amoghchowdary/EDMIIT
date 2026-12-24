EDMIIT V43 — Document Vault & Country-aware Applications
=======================================================
FRONTEND RELEASE 43 | EXISTING BACKEND MODULE 42 | AUTH 25 | PROTOCOL 16
This complete source package includes the V42 publication verifier hotfix.
The V42 single Code.gs and Apps Script configuration are retained unchanged.
Do not redeploy Apps Script for this frontend-only release if V42 is live.

Changes
- Document vault initially displays only the document picker. Choose a document
  to reveal one colour-coded, overview-style tile and its upload controls.
  Clear the picker to hide the card; the same selection is preserved after
  a vault redraw during replacement or removal. Consent, review notes, private
  downloads, scan handoff and the existing 10 MB upload limit are unchanged.
- Every university card uses EDMIIT's dark navy palette. Selection uses an
  amber outline. The carousel and application-form country and name filters
  are synchronized. Select a country to restrict both lists; changing country
  clears the old name search and any incompatible university selection.
  Existing application limit and duplicate-request controls are retained.
- All 132 directory entries in 10 country groups are preserved. The application
  carousel uses explicitly reviewed locally cached photos, then reviewed logos,
  then a neutral initials tile. Broken image responses fall back safely. No
  remote hotlinks, invented campus photos or new unapproved image downloads.
  Existing media cache files in your Git clone are preserved. The existing
  collector may collect source candidates, but the student carousel will not
  display them until the corresponding media has been reviewed for reuse.
  See UNIVERSITY_MEDIA.md for the review process.
- Overview, profile, global header, OTP, SEO and backend functionality unchanged.
- Prepublication and live publication verification expect frontend release 43
  and backend module 42, and check the real V43 markers.

Deployment (Windows PowerShell)
1. Extract the complete ZIP under your EDMIIT folder.
2. Run in the extracted release directory:
   Set-ExecutionPolicy -Scope Process Bypass -Force
   Set-Location "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\EDMIIT_V43_LIVE"
   .\Deploy-V43.ps1 -Repo "$env:USERPROFILE\OneDrive\Desktop\EDMIIT\Delpoyment_Folder\EDMIIT"
   Use the actual Git clone path if your directory spelling differs.
3. Wait for all checks and Git push; check GitHub Actions for publication.
   The deployment script deliberately stops if any acceptance gate fails.
4. Once Actions finishes, run npm run verify:published from the release
   directory and manually validate the authenticated portal on phone/desktop.

Local validation
PASS: syntax; original and V42 student view; V43 all countries, all 11 vault
choices, actual shared filter event handler fixture, reviewed media fallback;
both Pages builds; canonical publication contract and negative cases; SEO;
media manifest (0 locally cached media); GAS simulator; auth recovery;
deployment gate; 215 packaged OCR assets; server regression.
BLOCKED: local end-to-end Chromium (system Chromium wrapper has no binary).
The Windows deployment and GitHub workflow retain browser acceptance gates.
Live Apps Script, actual OTP delivery, deployed image coverage and production
publication remain to be verified after deployment.
