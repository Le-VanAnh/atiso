@echo off
cd /d "%~dp0"
docker compose run --rm web node provision.cjs
pause
