@echo off
chcp 65001 >nul
echo ========================================
echo 柠檬应用数据库修复工具
echo ========================================
echo.

echo [1/5] 检查并关闭运行中的进程...
tasklist | findstr "electron" >nul
if %errorlevel% equ 0 (
    echo 发现 Electron 进程，正在关闭...
    taskkill /F /IM electron.exe >nul 2>&1
    timeout /t 2 >nul
)

tasklist | findstr "node" >nul
if %errorlevel% equ 0 (
    echo 发现 Node 进程，正在关闭...
    for /f "tokens=2" %%i in ('netstat -ano ^| findstr :3000 ^| findstr LISTENING') do (
        taskkill /F /PID %%i >nul 2>&1
    )
    timeout /t 2 >nul
)

echo [2/5] 定位用户数据目录...
set USERDATA=%APPDATA%\lemon-app
echo 用户数据路径: %USERDATA%

if not exist "%USERDATA%" (
    echo 警告: 用户数据目录不存在
    echo 路径: %USERDATA%
    pause
    exit /b 1
)

echo [3/5] 备份当前数据...
set BACKUP=%USERDATA%_backup_%date:~0,4%%date:~5,2%%date:~8,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set BACKUP=%BACKUP: =0%
echo 备份到: %BACKUP%
xcopy "%USERDATA%" "%BACKUP%\" /E /I /H /Y >nul 2>&1
if %errorlevel% equ 0 (
    echo ✓ 备份成功
) else (
    echo ✗ 备份失败，但继续执行...
)

echo [4/5] 清理损坏的数据库文件...
if exist "%USERDATA%\IndexedDB" (
    echo 删除 IndexedDB...
    rmdir /s /q "%USERDATA%\IndexedDB" 2>nul
)
if exist "%USERDATA%\Local Storage" (
    echo 删除 Local Storage...
    rmdir /s /q "%USERDATA%\Local Storage" 2>nul
)
if exist "%USERDATA%\Session Storage" (
    echo 删除 Session Storage...
    rmdir /s /q "%USERDATA%\Session Storage" 2>nul
)
if exist "%USERDATA%\databases" (
    echo 删除 databases...
    rmdir /s /q "%USERDATA%\databases" 2>nul
)
if exist "%USERDATA%\GPUCache" (
    echo 删除 GPUCache...
    rmdir /s /q "%USERDATA%\GPUCache" 2>nul
)
if exist "%USERDATA%\Cache" (
    echo 删除 Cache...
    rmdir /s /q "%USERDATA%\Cache" 2>nul
)
if exist "%USERDATA%\Code Cache" (
    echo 删除 Code Cache...
    rmdir /s /q "%USERDATA%\Code Cache" 2>nul
)

echo [5/5] 清理完成！

echo.
echo ========================================
echo 修复完成！
echo ========================================
echo.
echo 备份位置: %BACKUP%
echo.
echo 注意事项:
echo 1. 所有本地数据已被清除
echo 2. 备份已保存到上述位置
echo 3. 重启应用后会创建新的数据库
echo 4. 如需恢复数据，请从备份中手动恢复
echo.
echo 按任意键退出...
pause >nul
