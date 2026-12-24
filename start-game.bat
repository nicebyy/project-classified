@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist "release\Ryeongha-1143kHz-Portable.exe" (
  echo [정파 후 13분: 1143 kHz] Windows 데스크탑 앱을 실행합니다...
  start "" "release\Ryeongha-1143kHz-Portable.exe"
  exit /b 0
)
if not exist "dist\index.html" (
  echo 빌드 중입니다...
  call npm run build
)
echo [정파 후 13분: 1143 kHz] Electron 데스크탑 창을 실행합니다...
start "" /b cmd /c "npx electron ."
