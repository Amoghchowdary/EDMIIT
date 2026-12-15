# Initial upload only; refuses to overwrite a nonempty remote or existing local Git history.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Run-Git {
    & git @args
    if ($LASTEXITCODE -ne 0) { throw "Git failed: $($args[0])" }
}
$Remote = 'https://github.com/Amoghchowdary/EDMIIT.git'
if (Test-Path '.git') { throw 'Existing Git history found. Inspect it and use normal Git pull/push; no automatic overwrite.' }
& git --version
if ($LASTEXITCODE -ne 0) { throw 'Install Git for Windows first.' }
$Heads = & git ls-remote --heads $Remote
if ($LASTEXITCODE -ne 0) { throw 'Unable to verify remote repository access.' }
if ($Heads) { throw 'Repository now contains branches. Refusing to overwrite remote history.' }
& npm ci --ignore-scripts
if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
foreach ($Test in @('check','test','test:apps','test:pages')) {
    & npm run $Test
    if ($LASTEXITCODE -ne 0) { throw "Exit control failed: $Test" }
}
Run-Git init -b main
Run-Git remote add origin $Remote
Run-Git add -A
$Staged = & git diff --cached --name-only
if ($LASTEXITCODE -ne 0) { throw 'Unable to inspect staged files.' }
$Unsafe = $Staged | Where-Object { ($_ -match '(^|/)\.env($|\.)' -and $_ -ne '.env.example') -or $_ -match '\.(sqlite[^/]*|key|enc)$|(^|/)node_modules/|(^|/)dist/|(^|/)\.clasp(rc)?\.json$' -or ($_ -match '^data/' -and $_ -ne 'data/.gitkeep') }
if ($Unsafe) { throw 'Unexpected sensitive or generated paths are staged. Inspect git status before committing.' }
Run-Git commit -m 'EDMIIT V13 website, Apps Script bridge and Pages deployment'
Run-Git push -u origin main
Write-Host 'PASS: Git push returned success. Verify the GitHub Actions run separately.' -ForegroundColor Green
