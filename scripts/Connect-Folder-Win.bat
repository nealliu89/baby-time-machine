@echo off
setlocal EnableExtensions EnableDelayedExpansion
set "PATH=%SystemRoot%\System32;%SystemRoot%;%SystemRoot%\System32\WindowsPowerShell\v1.0;%PATH%"
chcp 65001 >nul
cd /d "%~dp0.."

set "MEDIA=%~1"
if not defined MEDIA set /p "MEDIA=请把宝宝照片文件夹拖到这个窗口里，然后按回车: "
if not defined MEDIA (
  echo 没有输入文件夹路径。
  pause
  exit /b 1
)
set "MEDIA=!MEDIA:"=!"

set "PORT=3001"
for /f "usebackq delims=" %%i in (`powershell -NoProfile -Command "try{(Get-Content -LiteralPath 'server\config.json' -Raw | ConvertFrom-Json).port}catch{3001}"`) do set "PORT=%%i"

powershell -NoProfile -Command "$ErrorActionPreference='Stop'; if (-not (Test-Path -LiteralPath $env:MEDIA -PathType Container)) { Write-Host ('目录不存在或不是文件夹: ' + $env:MEDIA); exit 1 }; try { $body = @{ mediaDir = $env:MEDIA } | ConvertTo-Json -Compress; $r = Invoke-RestMethod -Uri ('http://127.0.0.1:' + $env:PORT + '/api/config') -Method Post -ContentType 'application/json' -Body ([Text.Encoding]::UTF8.GetBytes($body)); if ($r.exists) { Write-Host ('连接成功: ' + $r.mediaDir); Write-Host ('共扫描到 ' + $r.totalFiles + ' 个照片/视频，刷新浏览器即可查看。') } } catch { Write-Host ('连接失败，请确认 Time Machine - 时光机已启动: ' + $_.Exception.Message) }"
echo.
pause
