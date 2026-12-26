@echo off
cd /d "%~dp0"
docker compose up -d --build --wait
if errorlevel 1 goto fail
echo Hoang An v15
echo http://localhost:3000/admin
start "" http://localhost:3000/
pause
exit /b 0
:fail
echo Kiem tra Docker Desktop va cong 3000. Xem README.md de chay bang Node 24.
pause
exit /b 1
