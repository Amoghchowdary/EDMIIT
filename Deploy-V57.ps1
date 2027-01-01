param([string]$Repo = '', [string]$AppsScriptUrl = '')
$ErrorActionPreference = 'Stop'
$Source = $PSScriptRoot
# Explicit -Repo works on any system; otherwise look for the adjacent existing clone.
if (-not $Repo) {
  $Parent = Split-Path -Parent $Source
  $Candidates = @(
    (Join-Path $Parent 'Deployment_Folder\EDMIIT'),
    (Join-Path $Parent 'Delpoyment_Folder\EDMIIT'),
    (Join-Path (Split-Path -Parent $Parent) 'Deployment_Folder\EDMIIT'),
    (Join-Path (Split-Path -Parent $Parent) 'Delpoyment_Folder\EDMIIT')
  ) | Where-Object { Test-Path (Join-Path $_ '.git') } | Select-Object -Unique
  if (@($Candidates).Count -ne 1) { throw 'Pass -Repo with the full path to the existing EDMIIT Git clone.' }
  $Repo = @($Candidates)[0]
}
$Repo = (Resolve-Path -LiteralPath $Repo).Path
function Check($Step) { if ($LASTEXITCODE -ne 0) { throw "FAILED: $Step" }; Write-Host "PASS: $Step" -ForegroundColor Green }
Set-Location $Source
if (-not (Test-Path "$Repo\.git")) { throw 'Existing cloned repository not found.' }
# Verify the live V56 backend immediately, before the lengthy frontend checks.
# Save a changed deployment URL only when the exact V56 release and policy pass.
if ($AppsScriptUrl) {
  node verify-live.mjs --url $AppsScriptUrl --write-config; Check 'V56 backend and verified URL'
} else {
  node verify-live.mjs; Check 'V56 backend preflight'
}
npm ci --ignore-scripts; Check 'NPM installation'
npm run check; Check 'Syntax'
npm test; Check 'V13 regression'
npm run test:gas; Check 'OTP and Sheets simulation'
npm run test:auth; Check 'Login state recovery'
npm run test:student; Check 'V57 student workspace and preserved legacy views'
npm run test:admin; Check 'V47 admin operations views and isolated assets'
npm run test:pages; Check 'GitHub Pages build'
npm run test:internships; Check 'Internship links, isolation and production assets'
npm run test:seo; Check 'SEO crawlability and geographic pages'
npm run test:media; Check 'Local university media manifest'
npm run test:ocr:assets; Check 'Self-hosted OCR integrity'
npm run test:gate; Check 'Independent deployment/OCR gate'
npm run verify:apps; Check 'Live Apps Script V56 readiness (student + internship + OTP)'
npm run verify:internships; Check 'Live internship API and access boundary'
Set-Location $Repo
$origin = git remote get-url origin; Check 'Origin lookup'
if ($origin -notin @('https://github.com/Amoghchowdary/EDMIIT.git','https://github.com/Amoghchowdary/EDMIIT','git@github.com:Amoghchowdary/EDMIIT.git')) { throw 'Unexpected repository origin.' }
$dirty = git status --porcelain; Check 'Working tree check'
if ($dirty) { throw 'Repository is not clean; preserve and reconcile your existing changes first.' }
git fetch origin; Check 'Fetch remote'
$remote = git ls-remote --heads origin main; Check 'Remote branch lookup'
if ($remote) {
  git switch main; Check 'Switch main'
  git pull --ff-only origin main; Check 'Fast-forward update'
  $local = git rev-parse HEAD; Check 'Local revision'
  $upstream = git rev-parse origin/main; Check 'Remote revision'
  if ($local -ne $upstream) { throw 'Local main differs from origin/main; reconcile before deployment.' }
} else {
  git symbolic-ref HEAD refs/heads/main; Check 'Initial branch'
}
# Carry forward already downloaded media rather than overwriting it with the empty ZIP cache.
# Source directory is a separate release; restore exact existing reviewed mapping and binaries if present.
if (Test-Path "$Repo\university-media-cache.json") {
  foreach ($File in @('university-media-cache.json','university-media-approved.json','university-media-report.json','static\university-media.js')) {
    if (Test-Path "$Repo\$File") { Copy-Item "$Repo\$File" "$Source\$File" -Force }
  }
  Get-ChildItem "$Repo\static" -File -Filter 'university-*.webp' | Copy-Item -Destination "$Source\static" -Force
  Set-Location $Source
  node merge-media.mjs; Check 'Merge expanded media directory'
  npm run test:media; Check 'Preserved university assets and mapping'
}
if ((Test-Path "$Repo\static\education-loan-checklist.pdf") -and -not (Test-Path "$Source\static\education-loan-checklist.pdf")) {
  Copy-Item "$Repo\static\education-loan-checklist.pdf" "$Source\static\education-loan-checklist.pdf"
}
Set-Location $Source
# Collect public university media on this PC before staging repository files.
npm install --no-save --package-lock=false --ignore-scripts playwright@1.66.0; Check 'Install compatible browser tooling'
npx --no-install playwright install chromium; Check 'Install Chromium'
npm run test:auth:browser; Check 'Login, student OCR, messaging and responsive UX'
npm run test:internships:browser; Check 'Internship browser workflow (admin publish, candidate apply, status and sharing)'
npm run verify:browser; Check 'Live API browser CORS'
npm run test:media:browser; Check 'Browser media decoding'
npm run assets:universities; Check 'University media collection (see report for unresolved entries)'
npm run test:media; Check 'Downloaded media integrity'
# Verify both project and canonical-domain builds with downloaded assets included.
npm run test:pages; Check 'Pages build with local media'
npm run test:seo; Check 'SEO after media merge'
node test-published.mjs; Check 'Canonical built release and publication contract'
Set-Location $Repo
robocopy $Source $Repo /E /XD .git node_modules data dist /XF .env .env.* *.sqlite* *.key *.enc .clasp.json .clasprc.json
if ($LASTEXITCODE -ge 8) { throw 'Copy failed.' }
@('Prepare-Cloud-Config.ps1','Deploy-GitHub.ps1','build-pages.mjs','test-pages.mjs','verify-apps.mjs','test-cloud.mjs','.env.example','Deploy-V14.ps1','Deploy-V15.ps1','Deploy-V16.ps1','Deploy-V17.ps1','Deploy-V18.ps1','Deploy-V19.ps1','Deploy-V20.ps1','Deploy-V21.ps1','Deploy-V22.ps1','Deploy-V23.ps1','Deploy-V24.ps1','Deploy-V25.ps1','Deploy-V28.ps1','Deploy-V29.ps1','Deploy-V30.ps1','Deploy-V31.ps1','Deploy-V36.ps1','Deploy-V37.ps1','Deploy-V38.ps1','Deploy-V39.ps1','Deploy-V40.ps1','Deploy-V41.ps1','Deploy-V42.ps1','Deploy-V43.ps1','Deploy-V44.ps1','Deploy-V45.ps1','Deploy-V46.ps1','Deploy-V47.ps1','Deploy-V56.ps1','apps-script/Portal.html','apps-script/Admin.gs','apps-script/Auth.gs','apps-script/Catalogue.gs','apps-script/Diagnostics.gs','apps-script/Directory.gs','apps-script/Enquiries.gs','apps-script/Intake.gs','apps-script/Mail.gs','apps-script/Router.gs','apps-script/Runtime.gs','apps-script/Security.gs','apps-script/Settings.gs','apps-script/Storage.gs','apps-script/Student.gs') | ForEach-Object { if (Test-Path $_) { Remove-Item -LiteralPath $_ -Force } }
git add -A; Check 'Stage source'
$staged = git diff --cached --name-only --diff-filter=ACMR; Check 'Inspect staged files'
$unsafe = $staged | Where-Object { $_ -match '(^|/)(\.env($|\.)|node_modules/|dist/|\.clasp(rc)?\.json$)' -or $_ -match '\.(sqlite[^/]*|key|enc)$' -or ($_ -match '^data/' -and $_ -ne 'data/.gitkeep') }
if ($unsafe) { throw 'Sensitive file detected in staging. Do not push.' }
git diff --cached --quiet
if ($LASTEXITCODE -eq 1) { git commit -m 'EDMIIT V57 - student action plan, fee and document tiles, public search visibility'; Check 'Commit' } elseif ($LASTEXITCODE -ne 0) { throw 'Unable to inspect commit diff' }
git push -u origin main; Check 'Git push'
Write-Host 'Git upload verified. GitHub Actions deployment and live OTP acceptance remain to be verified.' -ForegroundColor Yellow
