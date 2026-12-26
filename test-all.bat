@echo off
cd /d "%~dp0"
for %%i in (test test-v7 test-v9 test-v15 test-team) do (
  node %%i.mjs
  if errorlevel 1 goto fail
)
echo PASS
pause
exit /b 0
:fail
echo TEST FAILED
pause
exit /b 1
