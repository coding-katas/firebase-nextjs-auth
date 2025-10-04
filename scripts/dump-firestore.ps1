# PowerShell script to dump Firestore database
# Usage: .\dump-firestore.ps1 [database-name] [output-file]

param(
    [string]$DatabaseName = "innotech-science",
    [string]$OutputFile = "dumps\firestore-dump-$(Get-Date -Format 'yyyyMMdd-HHmmss').json"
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

# Create dumps directory if it doesn't exist
$DumpsDir = Join-Path $PSScriptRoot "dumps"
if (-not (Test-Path $DumpsDir)) {
    New-Item -ItemType Directory -Path $DumpsDir | Out-Null
}

Write-Host "Dumping Firestore database: $DatabaseName" -ForegroundColor Yellow
Write-Host "Output file: $OutputFile" -ForegroundColor Yellow

# Get access token
try {
    $AccessToken = gcloud auth print-access-token
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to get access token" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "Error getting access token: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Create collections array to dump
$Collections = @("users", "projects", "publications", "forumPosts", "forumReplies", "notifications", "analyticsEvents", "adminUsers")

$OutputPath = Join-Path $PSScriptRoot $OutputFile
$JsonOutput = @{}

try {
    foreach ($collection in $Collections) {
        Write-Host "Dumping collection: $collection" -ForegroundColor Cyan

        # Get all documents from the collection
        $uri = "https://firestore.googleapis.com/v1/projects/$ProjectId/databases/$DatabaseName/documents/$collection"
        $headers = @{
            "Authorization" = "Bearer $AccessToken"
            "Content-Type" = "application/json"
        }

        $response = Invoke-RestMethod -Uri $uri -Method GET -Headers $headers

        # Add documents to output
        if ($response.documents) {
            $JsonOutput[$collection] = $response.documents
        } else {
            $JsonOutput[$collection] = @()
        }

        Write-Host "  Found $($JsonOutput[$collection].Count) documents" -ForegroundColor Gray
    }

    # Write output to file
    $JsonOutput | ConvertTo-Json -Depth 10 | Set-Content -Path $OutputPath -Encoding UTF8

    Write-Host "Database dump completed: $OutputPath" -ForegroundColor Green

    # Get file size
    $fileSize = (Get-Item $OutputPath).Length
    $fileSizeKB = [math]::Round($fileSize / 1KB, 2)
    Write-Host "File size: $fileSizeKB KB" -ForegroundColor Green

} catch {
    Write-Host "Error during dump: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}