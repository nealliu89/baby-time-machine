# ============================================================================
# Baby Time Machine - 宝宝时光机 · Windows 一键安装脚本 (PowerShell)
# 用法：
#   irm https://raw.githubusercontent.com/nealliu89/baby-time-machine/main/installers/install-win.ps1 | iex
# 或在仓库目录内运行：
#   powershell -ExecutionPolicy Bypass -File installers\install-win.ps1
# ============================================================================
$ErrorActionPreference = 'Stop'

$RepoUrl = if ($env:TM_REPO_URL) { $env:TM_REPO_URL } else { 'https://github.com/nealliu89/baby-time-machine.git' }
$InstallDir = if ($env:TM_INSTALL_DIR) { $env:TM_INSTALL_DIR } else { Join-Path $env:USERPROFILE 'BabyTimeMachine' }

Write-Host '============================================================' -ForegroundColor Magenta
Write-Host '  Baby Time Machine · 宝宝时光机 · Windows 安装程序' -ForegroundColor Magenta
Write-Host '============================================================' -ForegroundColor Magenta

# 1. Detect local checkout or download/clone from GitHub (works even without git!)
$ScriptPath = $MyInvocation.MyCommand.Path
if ($ScriptPath -and (Test-Path (Join-Path (Split-Path -Parent $ScriptPath) '..\server\index.js'))) {
  $InstallDir = (Resolve-Path (Join-Path (Split-Path -Parent $ScriptPath) '..')).Path
  Write-Host "[1/5] 检测到本地仓库目录：$InstallDir"
} else {
  if (Test-Path (Join-Path $InstallDir '.git')) {
    Write-Host "[1/5] 更新已有目录：$InstallDir"
    & git -C $InstallDir pull --ff-only 2>$null
  } elseif (Test-Path (Join-Path $InstallDir 'server\index.js')) {
    Write-Host "[1/5] 使用已有安装目录：$InstallDir"
  } else {
    Write-Host "[1/5] 正在下载 Time Machine 到 $InstallDir ..."
    $gitCmd = Get-Command git.exe -ErrorAction SilentlyContinue
    if ($gitCmd) {
      & git clone --depth 1 $RepoUrl $InstallDir
    } else {
      $zipUrl = ($RepoUrl -replace '\.git$', '') + '/archive/refs/heads/main.zip'
      $tmpZip = Join-Path $env:TEMP 'time-machine-main.zip'
      $tmpExtract = Join-Path $env:TEMP 'time-machine-extract'
      Invoke-WebRequest -Uri $zipUrl -OutFile $tmpZip -UseBasicParsing
      if (Test-Path $tmpExtract) { Remove-Item -Recurse -Force $tmpExtract }
      Expand-Archive -Path $tmpZip -DestinationPath $tmpExtract -Force
      $inner = Get-ChildItem -Directory $tmpExtract | Select-Object -First 1
      Move-Item -Path $inner.FullName -Destination $InstallDir
      Remove-Item -Force $tmpZip -ErrorAction SilentlyContinue
      Remove-Item -Recurse -Force $tmpExtract -ErrorAction SilentlyContinue
    }
  }
}

Set-Location $InstallDir

# 2. Check Node.js runtime
$nodeCmd = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $nodeCmd -and (Test-Path (Join-Path $env:ProgramFiles 'nodejs\node.exe'))) {
  $env:PATH = (Join-Path $env:ProgramFiles 'nodejs') + ';' + $env:PATH
  $nodeCmd = Get-Command node.exe -ErrorAction SilentlyContinue
}
if (-not $nodeCmd) {
  Write-Host 'ERROR: 未检测到 Node.js（需要 Node.js 18+）。' -ForegroundColor Red
  Write-Host '请先运行 winget install OpenJS.NodeJS.LTS 或前往 https://nodejs.org 安装后重试。' -ForegroundColor Yellow
  exit 1
}
$nodeVer = & node -v
Write-Host "[2/5] Node.js 就绪：$nodeVer"

# Initialize config.json safely
$cfgPath = Join-Path $InstallDir 'server\config.json'
if (-not (Test-Path $cfgPath)) {
  Copy-Item (Join-Path $InstallDir 'server\config.example.json') $cfgPath
}
New-Item -ItemType Directory -Force -Path (Join-Path $InstallDir 'server\data') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $InstallDir 'curation\logs') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $InstallDir 'curation\thumbs') | Out-Null

# Optional Python curation virtualenv (best-effort)
$pyCmd = Get-Command python.exe -ErrorAction SilentlyContinue
if ($pyCmd -and -not (Test-Path (Join-Path $InstallDir '.venv'))) {
  Write-Host '    正在准备可选 Python 缩略图精选环境 (.venv)...'
  try {
    & python -m venv (Join-Path $InstallDir '.venv')
    & (Join-Path $InstallDir '.venv\Scripts\pip.exe') install --quiet -r (Join-Path $InstallDir 'requirements.txt')
  } catch {
    Write-Host '    (提示：可选 Python 依赖跳过，已自动启用内置 Node.js 每日精选引擎)'
  }
}

# 3. Create Windows Desktop & Start Menu Shortcuts with Apple-flat .ico icon
Write-Host '[3/5] 正在创建桌面与开始菜单快捷方式...'
$wsh = New-Object -ComObject WScript.Shell
$iconPath = Join-Path $InstallDir 'assets\icon\time-machine.ico'
$vbsTarget = Join-Path $InstallDir 'scripts\launch-win.vbs'

$shortcutTargets = @(
  (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Baby Time Machine.lnk'),
  (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Baby Time Machine.lnk')
)

foreach ($lnkPath in $shortcutTargets) {
  try {
    $sc = $wsh.CreateShortcut($lnkPath)
    $sc.TargetPath = 'wscript.exe'
    $sc.Arguments = "`"$vbsTarget`""
    $sc.WorkingDirectory = $InstallDir
    if (Test-Path $iconPath) { $sc.IconLocation = "$iconPath,0" }
    $sc.Description = 'Baby Time Machine · 宝宝时光机（本地宝宝照片与视频时光日历）'
    $sc.Save()
  } catch {}
}

# 4. Register Windows Task Scheduler Midnight 00:00 Auto-Update Task
Write-Host '[4/5] 正在注册每晚 00:00 自动精选更新计划任务 (BabyTimeMachineDailyUpdate)...'
try {
  $dailyPs = Join-Path $InstallDir 'scripts\run-daily-win.ps1'
  $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$dailyPs`"" -WorkingDirectory $InstallDir
  $trigger = New-ScheduledTaskTrigger -Daily -At '00:00'
  $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
  Register-ScheduledTask -TaskName 'BabyTimeMachineDailyUpdate' -Action $action -Trigger $trigger -Settings $settings -Description 'Baby Time Machine 每晚 00:00 自动精选照片与生成宝宝留言' -Force | Out-Null
} catch {
  Write-Host '    (提示：系统计划任务未注册，内置服务运行时仍会自动在 00:00 执行更新)' -ForegroundColor Yellow
}

# 5. Launch immediately
Write-Host '[5/5] 安装完成！正在启动 Time Machine - 时光机...'
& powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File (Join-Path $InstallDir 'scripts\launch-win.ps1')

Write-Host ''
Write-Host '✅ 安装成功！' -ForegroundColor Green
Write-Host '   • 桌面快捷方式：Baby Time Machine'
Write-Host '   • 定时任务：每晚 00:00 自动扫描并精选 1 张新照片'
Write-Host '   • 请在已打开的浏览器弹窗中点击「选择文件夹」连接你的宝宝照片文件夹！'
