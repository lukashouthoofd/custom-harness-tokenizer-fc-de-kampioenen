# Balthazar one-click start: installs what is missing, builds the UI, starts the local server and opens the browser.
$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host 'Node.js ontbreekt. Installeer de LTS-versie via https://nodejs.org en start opnieuw.' -ForegroundColor Red
  exit 1
}

if (-not (Test-Path '.env')) {
  Copy-Item '.env.example' '.env'
  Write-Host 'Nieuw .env-bestand aangemaakt. Vul OPENAI_API_KEY in en start opnieuw.' -ForegroundColor Yellow
}

if (-not (Test-Path 'node_modules')) {
  Write-Host 'Dependencies installeren...' -ForegroundColor Cyan
  npm install --no-audit --no-fund
}

Write-Host 'Frontend bouwen...' -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host 'Build mislukt.' -ForegroundColor Red; exit 1 }

$port = 8787
if (Test-Path '.env') {
  $line = Select-String -Path '.env' -Pattern '^PORT=(\d+)' | Select-Object -First 1
  if ($line) { $port = [int]$line.Matches[0].Groups[1].Value }
}

Start-Job -ScriptBlock { param($p) Start-Sleep -Seconds 2; Start-Process "http://localhost:$p" } -ArgumentList $port | Out-Null
Write-Host "Balthazar start op http://localhost:$port (Ctrl+C om te stoppen)" -ForegroundColor Green
node server/index.mjs
