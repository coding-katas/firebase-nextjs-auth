# Simple Firestore Rules Deployment Script
# This uses the Firebase Rules API directly

$ErrorActionPreference = "Stop"

# Configuration
$ProjectId = "project-custom-01"
$DatabaseId = "firestore-test"

Write-Host "================================" -ForegroundColor Cyan
Write-Host "Deploying Firestore Rules" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host "Project: $ProjectId" -ForegroundColor Yellow
Write-Host "Database: $DatabaseId" -ForegroundColor Yellow
Write-Host ""

# Get access token
Write-Host "[1/4] Getting authentication token..." -ForegroundColor Cyan
try {
    $AccessToken = gcloud auth application-default print-access-token 2>$null
    if (!$AccessToken) {
        $AccessToken = gcloud auth print-access-token
    }
    Write-Host "Token obtained" -ForegroundColor Green
} catch {
    Write-Host "Failed to get access token" -ForegroundColor Red
    Write-Host "Please run: gcloud auth login" -ForegroundColor Yellow
    exit 1
}

# Read rules file
Write-Host "[2/4] Reading firestore.rules..." -ForegroundColor Cyan
$RulesPath = Join-Path $PSScriptRoot "..\firestore.rules"
if (!(Test-Path $RulesPath)) {
    Write-Host "Rules file not found: $RulesPath" -ForegroundColor Red
    exit 1
}
$RulesContent = Get-Content $RulesPath -Raw
Write-Host "Rules file loaded" -ForegroundColor Green

# Create ruleset
Write-Host "[3/4] Creating ruleset..." -ForegroundColor Cyan
$CreateRulesetUrl = "https://firebaserules.googleapis.com/v1/projects/$ProjectId/rulesets"
$RulesetBody = @{
    source = @{
        files = @(
            @{
                name = "firestore.rules"
                content = $RulesContent
            }
        )
    }
} | ConvertTo-Json -Depth 10

$Headers = @{
    "Authorization" = "Bearer $AccessToken"
    "Content-Type" = "application/json"
}

try {
    $Ruleset = Invoke-RestMethod -Uri $CreateRulesetUrl -Method POST -Headers $Headers -Body $RulesetBody
    $RulesetName = $Ruleset.name
    Write-Host "Ruleset created: $RulesetName" -ForegroundColor Green
} catch {
    Write-Host "Failed to create ruleset" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

# Release ruleset
Write-Host "[4/4] Publishing ruleset..." -ForegroundColor Cyan
$ReleaseUrl = "https://firebaserules.googleapis.com/v1/projects/$ProjectId/releases"
$ReleaseBody = @{
    name = "projects/$ProjectId/releases/cloud.firestore/$DatabaseId"
    rulesetName = $RulesetName
} | ConvertTo-Json

try {
    $Release = Invoke-RestMethod -Uri $ReleaseUrl -Method POST -Headers $Headers -Body $ReleaseBody
    Write-Host "Rules published successfully!" -ForegroundColor Green
} catch {
    Write-Host "Failed to publish ruleset" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "================================" -ForegroundColor Green
Write-Host "DEPLOYMENT SUCCESSFUL!" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Clear browser cache (Ctrl+Shift+Delete)" -ForegroundColor White
Write-Host "2. Refresh your app at http://localhost:3000" -ForegroundColor White
Write-Host "3. The errors should be gone!" -ForegroundColor White
Write-Host ""
