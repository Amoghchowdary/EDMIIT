# V41 — Correct upload acceptance and simpler messages
- Corrected ambiguous Submitted substring browser-test selector that could match Not submitted too early.
- Explicit per-card saved state, hidden pending document actions, atomic and idempotent success rendering. Both Download and Remove verified before deployment test proceeds.
- Removed duplicate student conversation sidebar and repeated EDMIIT labels. One real logo, admissions header, clear sent/received bubbles and concise composer. Existing colours and responsive behavior retained.
- Unchanged overview, vault colours/icons/consent, admin messaging, public site, Apps Script V37, OCR and auth transport.
- Local regression passed. Browser binary missing in preparation environment; Windows and CI browser gates retained.
