# Run in the extracted EDMIIT V13 Apps Script folder. Generates a private .env once.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (Test-Path '.env') { throw 'Existing .env found. Refusing to overwrite credentials.' }
function New-HexSecret {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    return ([System.BitConverter]::ToString($bytes)).Replace('-', '').ToLowerInvariant()
}
$bridge = New-HexSecret
$dataKey = New-HexSecret
$adminPassword = (New-HexSecret).Substring(0,32)
$adminEmail = (Read-Host 'Enter the real EDMIIT administrator email').Trim().ToLowerInvariant()
if ($adminEmail -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$' -or $adminEmail -eq 'admin@edmiit.test') { throw 'Enter a non-demo administrator email.' }
$lines = @(
    'EDMIIT_APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycbzrXse41fValmofSB3vibWAUUPkjeNN9loZZV9If2sj6UbKgbBIfiA1OQqlJAisVYzc/exec',
    "EDMIIT_BRIDGE_SECRET=$bridge",
    "EDMIIT_CLOUD_DATA_KEY=$dataKey",
    "EDMIIT_ADMIN_EMAIL=$adminEmail",
    "EDMIIT_ADMIN_PASSWORD=$adminPassword"
)
[System.IO.File]::WriteAllLines((Join-Path $PSScriptRoot '.env'), $lines, (New-Object System.Text.UTF8Encoding($false)))
Write-Host 'PASS: local .env created. Open it locally to copy EDMIIT_BRIDGE_SECRET into Apps Script Project Settings.' -ForegroundColor Green
Write-Host 'Never commit or send the .env file, cloud data key, bridge secret, or administrator password.' -ForegroundColor Yellow
Write-Host 'The supplied Apps Script /exec URL is already configured. Verify it before starting cloud mode.'
