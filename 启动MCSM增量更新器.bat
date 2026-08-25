@echo off
chcp 65001 >nul
set "UPDATER=%~dp0tools\mcsm-incremental-updater.ps1"
if not exist "%UPDATER%" set "UPDATER=%~dp0mcsm-incremental-updater.ps1"
powershell.exe -NoProfile -ExecutionPolicy Bypass -STA -File "%UPDATER%"
if errorlevel 1 pause
