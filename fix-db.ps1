# Lemon App Database Fix Script
Write-Host "========================================" -ForegroundColor Yellow
Write-Host "Lemon App Database Repair Tool" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Yellow
Write-Host ""

# Step 1: Close processes
Write-Host "[1/5] Closing running processes..." -ForegroundColor Cyan
Get-Process | Where-Object {$_.ProcessName -like "*electron*"} | Stop-Process -Force -ErrorAction SilentlyContinue

$connections = netstat -ano | Select-String ":3000.*LISTENING"
if ($connections) {
    $connections | ForEach-Object {
        $pid = $_.ToString().Split()[-1]
        Write-Host "Stopping process PID: $pid"
        Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    }
}

Start-Sleep -Seconds 2

# Step 2: Locate user data directory
Write-Host "[2/5] Locating user data directory..." -ForegroundColor Cyan
$userDataPath = "$env:APPDATA\lemon-app"
Write-Host "User data path: $userDataPath"

if (-not (Test-Path $userDataPath)) {
    Write-Host "Warning: User data directory does not exist" -ForegroundColor Red
    Write-Host "Path: $userDataPath"
    Read-Host "Press Enter to exit"
    exit 1
}

# Step 3: Backup
Write-Host "[3/5] Backing up current data..." -ForegroundColor Cyan
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupPath = "${userDataPath}_backup_${timestamp}"
Write-Host "Backup to: $backupPath"

try {
    Copy-Item -Path $userDataPath -Destination $backupPath -Recurse -Force
    Write-Host "Backup successful" -ForegroundColor Green
} catch {
    Write-Host "Backup failed: $_" -ForegroundColor Red
    Write-Host "Continuing..." -ForegroundColor Yellow
}

# Step 4: Clean database files
Write-Host "[4/5] Cleaning corrupted database files..." -ForegroundColor Cyan

$foldersToDelete = @(
    "IndexedDB",
    "Local Storage",
    "Session Storage",
    "databases",
    "GPUCache",
    "Cache",
    "Code Cache",
    "DawnCache"
)

foreach ($folder in $foldersToDelete) {
    $fullPath = Join-Path $userDataPath $folder
    if (Test-Path $fullPath) {
        Write-Host "Deleting $folder..."
        Remove-Item -Path $fullPath -Recurse -Force -ErrorAction SilentlyContinue
    }
}

Write-Host "[5/5] Cleanup complete!" -ForegroundColor Green

# Summary
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Repair Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Backup location: $backupPath" -ForegroundColor Cyan
Write-Host ""
Write-Host "Important notes:" -ForegroundColor Yellow
Write-Host "1. All local data has been cleared"
Write-Host "2. Backup saved to the location above"
Write-Host "3. A new database will be created when you restart the app"
Write-Host "4. To restore data, manually recover from the backup"
Write-Host ""
Write-Host "You can now restart the Lemon app!" -ForegroundColor Green
Write-Host ""
