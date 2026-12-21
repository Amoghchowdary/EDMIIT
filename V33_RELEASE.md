# V33 — OCR recovery and Personal details

- One chosen certificate at a time. The scanner is at the top of the one
  editable profile; previous certificate records remain available, collapsed.
- Profile has identity, contact, passport, document details and a single
  save action. Existing verified email remains unchanged.
- Progress follows upload, preparation and review; unsuccessful OCR is
  distinguished from upload failure, with a retry using the saved file.
- Normalizes split labels, inline labels, board names, common SSC abbreviations,
  sentence-form certificates and grade rows. OCR suggests supported fields
  only; students review and save corrections.
- Uses private Drive conversion, plain-text export plus Docs fallback and
  bounded retrieval retries. Raw OCR text is not stored or returned.
- New editor-only checkOCRV33 uses a fictional SSC PNG to test real Drive OCR,
  checks key extracted fields, and records a non-sensitive pass/fail flag.
  verify:apps blocks release if this live probe hasn't passed.
- V32 main website, local SEO, authentication and portal operations retained.

## Validation
Passed locally: syntax, GAS simulated tests (including conversion failure,
empty/unmatched output, alternative text retrieval, delayed retrieval,
single-certificate parsing and live-probe logic), student render tests,
Pages builds, auth-state, media, SEO, local regression.
The fictional PNG was also read with local Tesseract; the resulting text was
parsed to name, DOB and GPA. This is not a Google Drive production OCR test.
The real Drive OCR probe must be run in the user's Apps Script.
Browser test was attempted but the Chromium executable is missing from this
environment. The PowerShell script requires the browser gate before push.

Actual scan quality depends on the original image, certificate format,
and Drive recognition. Use a clear, upright scan. If a particular layout
still fails, use a redacted sample with the same format to improve parsing.
