@echo off
cd /d "%~dp0"
title CW Urenregistratie (dev)
rem Altijd even bijwerken: nieuwe pakketten komen zo vanzelf mee. Is alles er al, dan duurt dit een paar seconden.
rem --ignore-scripts: better-sqlite3 levert kant-en-klare binaries mee; zonder deze vlag wil npm zelf compileren en dat vraagt Visual Studio
echo Pakketten controleren...
call npm install --no-audit --no-fund --ignore-scripts
if errorlevel 1 (
  echo.
  echo Installeren mislukt. Zie de melding hierboven.
  pause
  exit /b 1
)
echo.
echo Beheer:  http://localhost:3000/admin
echo Zuil:    http://localhost:3000/kiosk
echo.
start "" http://localhost:3000/admin
call npm run dev
pause
