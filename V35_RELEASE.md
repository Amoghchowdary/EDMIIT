# V35 — core release independent from unverified OCR

V34 production logs showed no readable text and explicit conversion failure.
The HTTP status zero indicates no response recorded, not an HTTP server code;
the exact cause requires authorization diagnostics. V35 adds a targeted
administrator OAuth authorization function and safe REST access diagnosis.

Core release no longer requires the optional OCR probe; secure upload, manual
profile, copied certificate text and UI remain usable. Backend and frontend both
enforce the automatic OCR capability flag. An unverified engine cannot be used
by students. The existing Vision engine awaits explicit project/API/billing
configuration; no private Google Lens endpoint or third-party scraping is used.
Students can optionally paste independently copied text from Lens/device OCR.
The text is not kept verbatim, only supported field suggestions; it is labeled
user-provided and doesn't enable OCR proof. A failed paste preserves old values.

Tests: syntax, simulated backend permissions, OCR pause, safe text preparation,
cross-student denial, unsuccessful paste recovery, core vs strict deployment
exit codes, profile rendering in both modes, Pages build, SEO, auth, media and
local regression all passed. The browser acceptance test includes both modes
but the Chromium executable was unavailable here. The real Apps Script
project/Cloud Vision test, browser execution and GitHub push remain pending;
V35 is a release candidate with automatic OCR paused, not proof that the live
Google API itself has been repaired.
