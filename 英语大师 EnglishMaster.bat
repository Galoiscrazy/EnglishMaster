@echo off
title EnglishMaster - English Master
cd /d "%~dp0"
echo.
echo   ========================================
echo     EnglishMaster - Starting...
echo   ========================================
echo.
start http://localhost:2626
"C:\Programs\Tools\NodeJs\node.exe" node_modules\next\dist\bin\next dev --port 2626
