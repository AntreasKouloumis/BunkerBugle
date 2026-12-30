@echo off
rem Starts the Windows app. While it is not built yet, fetches the headlines and opens the page in the browser.
if exist "%~dp0..\BunkerBugle.exe" (start "" "%~dp0..\BunkerBugle.exe" & exit /b)
where node >nul 2>nul && node "%~dp0..\fetch.js"
start "" "%~dp0..\index.html"
