@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist "release\project-classified.exe" (
  echo [project-classified] Windows 데스크탑 앱을 실행합니다...
  start "" "release\project-classified.exe"
  exit /b 0
)
if not exist "dist\index.html" (
  echo 빌드 중입니다...
  call npm run build
)
echo [project-classified] Electron 데스크탑 창을 실행합니다...
start "" /b cmd /c "npx electron ."
