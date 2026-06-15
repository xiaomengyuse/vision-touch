@echo off
chcp 65001 >nul
title VisionTouch - AI视觉交互体验

echo ============================================
echo   VisionTouch - AI视觉交互体验
echo   一键启动脚本
echo ============================================
echo.

:: ============ 1. 检查 Node.js ============
echo [1/3] 检查 Node.js 环境...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo   [错误] 未找到 Node.js，请先安装 Node.js
    echo   下载地址：https://nodejs.org/
    pause
    exit /b 1
)

:: 显示版本号
for /f "tokens=*" %%i in ('node -v') do echo   Node.js 版本：%%i
for /f "tokens=*" %%i in ('npm -v') do echo   npm 版本：%%i

:: ============ 2. 安装依赖 ============
echo.
echo [2/3] 检查并安装依赖...
cd /d "%~dp0"

if not exist "node_modules" (
    echo   正在安装依赖（首次运行需要 1-2 分钟）...
    npm install
    if %errorlevel% neq 0 (
        echo   [错误] 依赖安装失败，请检查网络连接
        pause
        exit /b 1
    )
    echo   依赖安装完成！
) else (
    echo   依赖已安装，跳过
)

:: ============ 3. 启动开发服务器 ============
echo.
echo [3/3] 启动开发服务器...
echo.
echo   本地地址：http://localhost:5173
echo   按 Ctrl+C 停止服务器
echo.
echo ============================================
echo   请使用 Chrome 或 Edge 浏览器打开
echo   确保摄像头已连接并授权
echo ============================================
echo.

start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" "http://localhost:5173"
start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" "http://localhost:5173"

npm run dev

pause
