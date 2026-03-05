# Lemon App Data Recovery Tool
Write-Host "========================================" -ForegroundColor Yellow
Write-Host "Lemon App Data Recovery Tool" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Yellow
Write-Host ""

# Paths
$userDataPath = "$env:APPDATA\lemon-app"
$backupPath = "$env:APPDATA\lemon-app_backup_20260303_093017"

# Check if backup exists
if (-not (Test-Path $backupPath)) {
    Write-Host "Error: Backup not found at $backupPath" -ForegroundColor Red
    Write-Host ""
    Write-Host "Available backups:" -ForegroundColor Cyan
    Get-ChildItem "$env:APPDATA" -Filter "lemon-app_backup_*" | ForEach-Object {
        Write-Host "  - $($_.Name)"
    }
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "Found backup at: $backupPath" -ForegroundColor Green
Write-Host ""

# Step 1: Stop running processes
Write-Host "[1/4] Stopping running processes..." -ForegroundColor Cyan
Get-Process | Where-Object {$_.ProcessName -like "*electron*"} | Stop-Process -Force -ErrorAction SilentlyContinue

$connections = netstat -ano | Select-String ":3000.*LISTENING"
if ($connections) {
    $connections | ForEach-Object {
        $processId = $_.ToString().Split()[-1]
        Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
    }
}

Start-Sleep -Seconds 2

# Step 2: Check what's in the backup
Write-Host "[2/4] Analyzing backup..." -ForegroundColor Cyan

$backupIndexedDB = Join-Path $backupPath "IndexedDB"
if (Test-Path $backupIndexedDB) {
    Write-Host "  Found IndexedDB in backup" -ForegroundColor Green
} else {
    Write-Host "  Warning: No IndexedDB found in backup" -ForegroundColor Yellow
}

# Step 3: Restore IndexedDB
Write-Host "[3/4] Restoring data..." -ForegroundColor Cyan

if (Test-Path $backupIndexedDB) {
    $targetIndexedDB = Join-Path $userDataPath "IndexedDB"

    # Remove current IndexedDB if exists
    if (Test-Path $targetIndexedDB) {
        Write-Host "  Removing current IndexedDB..."
        Remove-Item -Path $targetIndexedDB -Recurse -Force -ErrorAction SilentlyContinue
    }

    # Copy from backup
    Write-Host "  Copying IndexedDB from backup..."
    Copy-Item -Path $backupIndexedDB -Destination $targetIndexedDB -Recurse -Force
    Write-Host "  IndexedDB restored successfully" -ForegroundColor Green
} else {
    Write-Host "  No IndexedDB to restore" -ForegroundColor Yellow
}

# Step 4: Summary
Write-Host "[4/4] Recovery complete!" -ForegroundColor Green
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Data Recovery Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Your themes and notes have been restored from backup." -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Restart the Lemon app"
Write-Host "2. Your data should now be visible"
Write-Host ""
Write-Host "If you still see issues, the backup may have been empty." -ForegroundColor Yellow
Write-Host ""
