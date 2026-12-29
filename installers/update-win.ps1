# Time Machine - 时光机 · Windows 安全升级脚本（保留个人照片、config.json 与 metadata.json）
$ErrorActionPreference = 'Stop'
$InstallDir = if ($env:TM_INSTALL_DIR) { $env:TM_INSTALL_DIR } else { (Resolve-Path (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '..')).Path }
Set-Location $InstallDir
Write-Host '正在拉取 Time Machine 最新版本（个人配置与留言不会被覆盖）...'
& git pull --ff-only
Write-Host '✅ 升级完成！请重新双击桌面「Time Machine - 时光机」图标启动。' -ForegroundColor Green
