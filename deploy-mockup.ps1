# Habit Tracker mockup deploy helper
# Usage:
#   .\deploy-mockup.ps1              # Netlify anonymous prod deploy
#   .\deploy-mockup.ps1 -Netlify     # same as default
#   .\deploy-mockup.ps1 -Tunnel      # local serve + Cloudflare quick tunnel (password-free)
#   .\deploy-mockup.ps1 -Tunnel -Port 3456

param(
    [switch]$Netlify,
    [switch]$Tunnel,
    [int]$Port = 3456
)

$ErrorActionPreference = "Stop"
$ProjectRoot = $PSScriptRoot
$MockupDir = Join-Path $ProjectRoot "mockup"
$Cloudflared = Join-Path $ProjectRoot "tools\cloudflared.exe"
$OhsSource = Join-Path (Split-Path $ProjectRoot -Parent) "omnicare-ohs-mockup\mockup"
$OhsDest = Join-Path $MockupDir "ohs"

function Sync-OhsMockup {
    if (-not (Test-Path $OhsSource)) {
        Write-Host "WARN: OHS source not found ($OhsSource). Using existing mockup/ohs/ if present."
        return
    }
    New-Item -ItemType Directory -Force -Path $OhsDest | Out-Null
    Copy-Item -Force (Join-Path $OhsSource "*") -Destination $OhsDest
    Write-Host "Synced omnicare-ohs-mockup → mockup/ohs/"
}

function Ensure-Cloudflared {
    if (-not (Test-Path $Cloudflared)) {
        $toolsDir = Split-Path $Cloudflared -Parent
        New-Item -ItemType Directory -Force -Path $toolsDir | Out-Null
        Write-Host "Downloading cloudflared..."
        Invoke-WebRequest -Uri "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe" -OutFile $Cloudflared -UseBasicParsing
    }
}

function Start-MockupTunnel {
    param([int]$ListenPort)
    Ensure-Cloudflared
    if (-not (Test-Path $MockupDir)) { throw "mockup folder not found: $MockupDir" }
    Sync-OhsMockup

    Write-Host "Starting static server on http://127.0.0.1:$ListenPort ..."
    Write-Host "OHS mockup: http://127.0.0.1:$ListenPort/ohs/"
    $serveJob = Start-Job -ScriptBlock {
        param($dir, $p)
        Set-Location $dir
        npx --yes serve -l $p 2>&1 | Out-Null
    } -ArgumentList $MockupDir, $ListenPort

    Start-Sleep -Seconds 6

    Write-Host "Starting Cloudflare quick tunnel (password-free HTTPS)..."
    Write-Host "Keep this window open. Press Ctrl+C to stop serve and tunnel."
    Write-Host ""

    try {
        & $Cloudflared tunnel --url "http://127.0.0.1:$ListenPort"
    }
    finally {
        Stop-Job $serveJob -ErrorAction SilentlyContinue
        Remove-Job $serveJob -Force -ErrorAction SilentlyContinue
    }
}

function Deploy-NetlifyAnonymous {
    if (-not (Test-Path $MockupDir)) { throw "mockup folder not found: $MockupDir" }
    Sync-OhsMockup
    Set-Location $ProjectRoot
    Write-Host "Deploying mockup/ (incl. /ohs/) to Netlify (anonymous / Netlify Drop)..."
    Write-Host "Note: anonymous Drop sites use password: My-Drop-Site"
    Write-Host "Claim the site in Netlify within ~60 minutes for a permanent URL without password."
    Write-Host ""
    npx --yes netlify-cli deploy --dir=mockup --prod --allow-anonymous
}

if ($Tunnel) {
    Start-MockupTunnel -ListenPort $Port
    exit 0
}

if ($Netlify -or -not $Tunnel) {
    Deploy-NetlifyAnonymous
}
