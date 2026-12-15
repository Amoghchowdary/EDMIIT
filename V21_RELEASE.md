# V21 release
- Retains V16 protocol and URL; install Code.gs AND Directory.gs then run setupEdmiit and redeploy the existing deployment. Existing sheet and Drive IDs unchanged. Health must include performanceRelease:21 and universityCount:132; studentWorkspace stays 20.
- No cross-user or persistent client caching. Read-only RPCs avoid the global write lock; request-local snapshots may reflect concurrent writes until refreshed. Mutations are locked; lock contention fails quickly. In-memory 20-second tab cache invalidates on every write or auth change. No automatic mutation replay.
- Student bootstrap bundles identity, intake and overview data in one request; administrative tab endpoints avoid reading unrelated tables. All navigation shows progress, failed reads offer retry, writes display a nonblocking activity indicator. Normal right-click remains available; no disabling context menu or browser developer tools.
- 20 US entries, 132 total across 10 countries. Interpret SUU as Southern Utah University, Martin as UT Martin and SMU as Southern Methodist University; confirm with EDMIIT. South University campus unspecified. No verified partnership/admission claims.
- Media binaries: existing repository cache preserved, expanded mapping and official brand-page seeds. External downloads unavailable in authoring environment. Review candidates and usage rights before treating as verified institutional assets.
- Target 1–2 seconds for warm tab navigation, 5 seconds for fresh workspace reads; actual Apps Script network/cold start and Sheets latency not certified. 15-second timeout on standard API calls, 45 seconds on document transfer. No changes to upload enablement or real-data security policy.

## Verification performed
- Node syntax checks; full V13 Node regression; Sheets/OTP simulator including previous V20 features; both Pages builds; media manifest checks.
- Simulator counted 10 table reads for an onboarded student bootstrap, 3 for admin overview, with no read locks; legacy full admin query retains compatibility. This is an operation count, not a network timing benchmark.
- Offline Chromium using compiled frontend and simulated backend: forced failure, loading indicator, retry, refresh, right-click and subsequent navigation, USA onboarding, existing OTP, checklist, synthetic file download/review, three viewport widths. No page errors in the executed fixture.
- Existing repository manifest inspection: 47 logos, 24 photos; 0 reviewed flags. These are candidate counts, not verified actual published images.
- No production push or Apps Script deployment performed. External DNS resolution failed for university sources. Live timing, email, CORS, quota behavior and actual photos/logos remain pending.
