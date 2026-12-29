@echo off
setlocal
cd /d "%~dp0"
set "APP=build\native\release\DKU-Campus-118.jar"
if not exist "%APP%" set "APP=build\native\release\DKU-Campus-117.jar"
if not exist "%APP%" (
    echo The combined campus package is missing. See docs\DKU-OS.md for build steps.
    exit /b 1
)
set "JAVA=java"
if exist "%JAVA_HOME%\bin\java.exe" set "JAVA=%JAVA_HOME%\bin\java.exe"
echo DKU OS will be available at http://127.0.0.1:8105/
"%JAVA%" -jar "%APP%" --server.address=127.0.0.1 --server.port=8105
