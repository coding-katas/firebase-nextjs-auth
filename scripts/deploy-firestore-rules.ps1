# PowerShell script to deploy Firestore security rules
# Usage: .\deploy-firestore-rules.ps1

param(
    [string]$DatabaseName = "firestore-test"
)

# Set error action preference
$ErrorActionPreference = "Stop"

# Read project ID from gcp-config-app.json
$ConfigFile = Join-Path $PSScriptRoot "..\gcp-config-app.json"
if (-not (Test-Path $ConfigFile)) {
    Write-Host "Error: Configuration file not found at $ConfigFile" -ForegroundColor Red
    exit 1
}

try {
    $config = Get-Content $ConfigFile | ConvertFrom-Json
    $ProjectId = $config.gcpProjectId

    if (-not $ProjectId) {
        Write-Host "Error: gcpProjectId not found in $ConfigFile" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "Error reading configuration file: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Check if rules file exists
$RulesFile = Join-Path $PSScriptRoot "..\firestore.rules"
if (-not (Test-Path $RulesFile)) {
    Write-Host "Error: firestore.rules file not found at $RulesFile" -ForegroundColor Red
    exit 1
}

Write-Host "Deploying Firestore rules to database: $DatabaseName" -ForegroundColor Yellow
Write-Host "Project: $ProjectId" -ForegroundColor Yellow

# Get access token
try {
    Write-Host "Getting access token..." -ForegroundColor Cyan
    $AccessToken = gcloud auth print-access-token
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to get access token. Make sure you're logged in with 'gcloud auth login'" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "Error getting access token: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Read the rules file
try {
    $rulesContent = Get-Content $RulesFile -Raw
} catch {
    Write-Host "Error reading rules file: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Create the release body
$releaseBody = @{
    name = "projects/$ProjectId/databases/$DatabaseName/securityRules/$(Get-Date -Format 'yyyyMMddHHmmss')"
    source = @{
        files = @(
            @{
                name = "firestore.rules"
                content = $rulesContent
            }
        )
    }
} | ConvertTo-Json -Depth 10

# Deploy the rules
try {
    Write-Host "Creating new ruleset..." -ForegroundColor Cyan
    
    $headers = @{
        "Authorization" = "Bearer $AccessToken"
        "Content-Type" = "application/json"
    }
    
    # Create ruleset
    $createUri = "https://firebaserules.googleapis.com/v1/projects/$ProjectId/rulesets"
    $ruleset = Invoke-RestMethod -Uri $createUri -Method POST -Headers $headers -Body $releaseBody
    
    Write-Host "Ruleset created: $($ruleset.name)" -ForegroundColor Green
    
    # Release the ruleset
    Write-Host "Releasing ruleset to database..." -ForegroundColor Cyan
    $releaseUri = "https://firebaserules.googleapis.com/v1/projects/$ProjectId/releases"
    $releasePayload = @{
        name = "projects/$ProjectId/databases/$DatabaseName/releases/cloud.firestore"
        rulesetName = $ruleset.name
    } | ConvertTo-Json
    
    $release = Invoke-RestMethod -Uri $releaseUri -Method POST -Headers $headers -Body $releasePayload
    
    Write-Host "✅ Firestore rules deployed successfully!" -ForegroundColor Green
    Write-Host "Rules are now active for database: $DatabaseName" -ForegroundColor Green
    
} catch {
    Write-Host "Error deploying rules: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $reader.BaseStream.Position = 0
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response: $responseBody" -ForegroundColor Red
    }
    exit 1
}

Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Refresh your app at localhost:3000" -ForegroundColor White
Write-Host "2. The 'Missing or insufficient permissions' errors should be gone" -ForegroundColor White
Write-Host "3. You may need to clear browser cache if issues persist" -ForegroundColor White
