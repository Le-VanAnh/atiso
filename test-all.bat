@echo off
cd /d "%~dp0"
for %%i in (test test-v7 test-v9 test-v15 test-team test-v16 test-v17 test-final17 test-v18 test-v19 test-ops19 test-v22 test-reports23 test-v24) do (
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
