$ErrorActionPreference = "Stop"

$workspace = Split-Path -Parent $PSScriptRoot
$sourceFiles = @("index.html", "script.js", "styles.css")
$targetDir = Join-Path $workspace "app\\site"

if (-not (Test-Path $targetDir)) {
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}

foreach ($file in $sourceFiles) {
    Copy-Item -Path (Join-Path $workspace $file) -Destination (Join-Path $targetDir $file) -Force
}

Write-Host "Synced game assets into app/site."
