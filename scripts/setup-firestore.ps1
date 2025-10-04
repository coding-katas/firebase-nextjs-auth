# PowerShell script to setup Firestore database
# Usage: .\setup-firestore.ps1

# Enable the Firestore API
# gcloud services enable firestore.googleapis.com

Write-Host "Creating Firestore database: firestore-test..." -ForegroundColor Green

try {
    gcloud firestore databases create --database="firestore-test" --location="europe-west3" --type="firestore-native"

    if ($LASTEXITCODE -eq 0) {
        Write-Host "Successfully created Firestore database 'firestore-test'" -ForegroundColor Green
    } else {
        Write-Host "Failed to create Firestore database" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "Error creating Firestore database: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}