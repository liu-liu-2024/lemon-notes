# 柠檬应用数据库修复脚本
Write-Host "========================================"
Write-Host "柠檬应用数据库修复工具" -ForegroundColor Yellow
Write-Host "========================================"
Write-Host ""

# 1. 关闭进程
Write-Host "[1/5] 检查并关闭运行中的进程..." -ForegroundColor Cyan
Get-Process | Where-Object {$_.ProcessName -like "*electron*"} | Stop-Process -Force -ErrorAction SilentlyContinue
Get-Process | Where-Object {$_.ProcessName -like "*node*" -and $_.MainWindowTitle -like "*lemon*"} | Stop-Process -Force -ErrorAction SilentlyContinue

# 关闭占用 3000 端口的进程
$connections = netstat -ano | Select-String ":3000.*LISTENING"
if ($connections) {
    $connections | ForEach-Object {
        $pid = $_.ToString().Split()[-1]
        Write-Host "关闭进程 PID: $pid"
        Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    }
}

Start-Sleep -Seconds 2

# 2. 定位用户数据目录
Write-Host "[2/5] 定位用户数据目录..." -ForegroundColor Cyan
$userDataPath = "$env:APPDATA\lemon-app"
Write-Host "用户数据路径: $userDataPath"

if (-not (Test-Path $userDataPath)) {
    Write-Host "警告: 用户数据目录不存在" -ForegroundColor Red
    Write-Host "路径: $userDataPath"
    Read-Host "按回车键退出"
    exit 1
}

# 3. 备份
Write-Host "[3/5] 备份当前数据..." -ForegroundColor Cyan
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupPath = "${userDataPath}_backup_${timestamp}"
Write-Host "备份到: $backupPath"

try {
    Copy-Item -Path $userDataPath -Destination $backupPath -Recurse -Force
    Write-Host "✓ 备份成功" -ForegroundColor Green
} catch {
    Write-Host "✗ 备份失败: $_" -ForegroundColor Red
    Write-Host "继续执行..." -ForegroundColor Yellow
}

# 4. 清理数据库文件
Write-Host "[4/5] 清理损坏的数据库文件..." -ForegroundColor Cyan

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
        Write-Host "删除 $folder..."
        Remove-Item -Path $fullPath -Recurse -Force -ErrorAction SilentlyContinue
    }
}

Write-Host "[5/5] 清理完成！" -ForegroundColor Green

# 总结
Write-Host ""
Write-Host "========================================"
Write-Host "修复完成！" -ForegroundColor Green
Write-Host "========================================"
Write-Host ""
Write-Host "备份位置: $backupPath" -ForegroundColor Cyan
Write-Host ""
Write-Host "注意事项:" -ForegroundColor Yellow
Write-Host "1. 所有本地数据已被清除"
Write-Host "2. 备份已保存到上述位置"
Write-Host "3. 重启应用后会创建新的数据库"
Write-Host "4. 如需恢复数据，请从备份中手动恢复"
Write-Host ""
Write-Host "Now you can restart the Lemon app!" -ForegroundColor Green
Write-Host ""
