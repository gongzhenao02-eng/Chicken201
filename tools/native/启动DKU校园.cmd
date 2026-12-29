@echo off
setlocal
cd /d "%~dp0"
node "%~dp0Open-Campus.cjs" %*
if errorlevel 1 pause
endlocal
