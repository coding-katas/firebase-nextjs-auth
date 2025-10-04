# PowerShell script to check Firestore documents
# Usage: .\check-docs.ps1 [database-name] [collection-name]

param(
    [string]$DatabaseName = "firestore-test",
    [string]$CollectionName = "users"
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

Write-Host "Checking Firestore collection: $CollectionName in database: $DatabaseName" -ForegroundColor Yellow
Write-Host "Project ID: $ProjectId" -ForegroundColor Gray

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

# Query the collection
try {
    $uri = "https://firestore.googleapis.com/v1/projects/$ProjectId/databases/$DatabaseName/documents/$CollectionName"
    $headers = @{
        "Authorization" = "Bearer $AccessToken"
        "Content-Type" = "application/json"
    }

    Write-Host "Querying collection..." -ForegroundColor Cyan
    $response = Invoke-RestMethod -Uri $uri -Method GET -Headers $headers

    # Format and display the response
    $response | ConvertTo-Json -Depth 10 | Write-Output

    if ($response.documents) {
        Write-Host "`nFound $($response.documents.Count) documents" -ForegroundColor Green
    } else {
        Write-Host "`nCollection is empty or doesn't exist" -ForegroundColor Yellow
    }

} catch {
    Write-Host "Error querying collection: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        $statusCode = $_.Exception.Response.StatusCode
        Write-Host "HTTP Status Code: $statusCode" -ForegroundColor Red
    }
    exit 1
}