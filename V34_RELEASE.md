# V34 OCR recovery and production gate

The V33 production log showed text_unavailable, meaning conversion returned no
usable text. The exact cause (empty export vs empty Docs body vs authorization)
was not visible from that single log.

V34 changes:
- Direct authenticated Drive text export, native Docs fallback and explicit
  Drive v2 multipart conversion with convert=true and ocr=true.
- Separate Cloud Vision DOCUMENT_TEXT_DETECTION backend for PNG/JPEG and scanned
  PDFs, enabled only by an administrator setting an approved Cloud project.
  No API keys, no raw OCR text persisted, no public Drive files.
- Conservative daily reservation limit (100 units by default, configurable).
- Clear, sanitized engine/error/HTTP outcome in editor diagnostics.
- Real embedded PNG and raster PDF acceptance gate, tied to configured engine
  and project. Both must pass before Git push/Pages deployment.
- V33 single certificate Personal details, UX and V31 SEO retained. Partial
  multi-page PDF recognition is flagged in the student review interface.

Local tests: backend simulation including exact multipart byte transport,
explicit fallback, cleanup, separate Vision image/PDF requests and response
parsing, auth/permission failure, quota, PDF partial pages and proof binding;
syntax, student rendering, frontend builds, authentication state, media,
SEO and local regression. Fixture PNG and raster PDF also read by local Tesseract,
retained as a parser test; not equivalent to real Cloud Vision.
Production Google API calls still require the administrator's real account and
authorization. No live production deployment or real Vision/Drive probe was
performed here. Chromium launch was unavailable in this execution environment;
the deployment script and Actions require its acceptance before publication.
