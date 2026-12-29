@echo off
chcp 65001 >nul
setlocal
set "SCRIPT_DIR=%~dp0"
wscript.exe "%SCRIPT_DIR%launch-win.vbs"
