@echo off
setlocal
chcp 65001 >nul
title 豆包上下文与速率看板
cd /d "%~dp0"

set "NODE_EXE="
where node >nul 2>&1
if not errorlevel 1 (
  for /f "delims=" %%i in ('where node') do if not defined NODE_EXE set "NODE_EXE=%%i"
)
if not defined NODE_EXE if exist "%LOCALAPPDATA%\Programs\nodejs-24\node.exe" set "NODE_EXE=%LOCALAPPDATA%\Programs\nodejs-24\node.exe"
if not defined NODE_EXE if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "NODE_EXE=%LOCALAPPDATA%\Programs\nodejs\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"

if not defined NODE_EXE (
  echo [错误] 未检测到 Node.js，请先安装 Node.js (v22+) 后重试。
  pause
  exit /b 1
)

echo 正在带调试端口启动豆包并挂载后台静默看板...
"%NODE_EXE%" cli.js start-daemon --relaunch --focus
if errorlevel 1 (
  echo.
  echo [失败] 启动或挂载失败，请检查上述提示。
  pause
  exit /b %errorlevel%
)

timeout /t 2 /nobreak >nul
exit /b 0
