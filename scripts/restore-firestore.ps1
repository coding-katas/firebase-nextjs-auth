# PowerShell script to restore Firestore database
# Usage: .\restore-firestore.ps1 [dump-file] [database-name]

param(
    [string]$DumpFile = "firestore-dump.json",
    [string]$DatabaseName = "innotech-science"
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

# Check if dump file exists
$DumpPath = if (Test-Path $DumpFile) { $DumpFile } else { Join-Path $PSScriptRoot $DumpFile }
if (-not (Test-Path $DumpPath)) {
    Write-Host "Error: Dump file '$DumpPath' not found!" -ForegroundColor Red
    exit 1
}

Write-Host "Restoring Firestore database: $DatabaseName" -ForegroundColor Yellow
Write-Host "From dump file: $DumpPath" -ForegroundColor Yellow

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

# Read the dump file
try {
    $dumpData = Get-Content $DumpPath | ConvertFrom-Json
} catch {
    Write-Host "Error reading dump file: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Process each collection
foreach ($collectionName in $dumpData.PSObject.Properties.Name) {
    Write-Host "Restoring collection: $collectionName" -ForegroundColor Cyan

    $documents = $dumpData.$collectionName
    if (-not $documents -or $documents.Count -eq 0) {
        Write-Host "  No documents to restore" -ForegroundColor Gray
        continue
    }

    $restoredCount = 0
    foreach ($document in $documents) {
        if ($document.name) {
            # Extract document ID from the name field
            $docId = $document.name -replace '.*/([^/]+)$', '$1'

            # Remove metadata fields
            $docData = $document | Select-Object -Property * -ExcludeProperty name, createTime, updateTime

            # Convert to JSON for API call
            $docDataJson = $docData | ConvertTo-Json -Depth 10 -Compress

            # Create/update document
            $uri = "https://firestore.googleapis.com/v1/projects/$ProjectId/databases/$DatabaseName/documents/$collectionName/$docId"
            $headers = @{
                "Authorization" = "Bearer $AccessToken"
                "Content-Type" = "application/json"
            }

            try {
                Invoke-RestMethod -Uri $uri -Method PATCH -Headers $headers -Body $docDataJson | Out-Null
                $restoredCount++
                Write-Host "  Restored document: $docId" -ForegroundColor Gray
            } catch {
                Write-Host "  Failed to restore document $docId : $($_.Exception.Message)" -ForegroundColor Red
            }
        }
    }

    Write-Host "  Restored $restoredCount documents" -ForegroundColor Green
}

Write-Host "Database restore completed successfully!" -ForegroundColor Green