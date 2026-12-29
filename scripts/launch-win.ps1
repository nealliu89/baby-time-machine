$ErrorActionPreference = 'SilentlyContinue'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $scriptDir
$port = 3001
try {
  $cfg = Get-Content (Join-Path $root 'server\config.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($cfg.port) { $port = [int]$cfg.port }
} catch {}

$url = "http://127.0.0.1:$port/"
$healthUrl = "http://127.0.0.1:$port/api/health"
$logDir = Join-Path $root 'server\data'
if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Force -Path $logDir | Out-Null }
$launchLog = Join-Path $logDir 'launch.log'

function Write-LaunchLog($msg) {
  Add-Content -LiteralPath $launchLog -Value ("[{0}] {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $msg) -Encoding UTF8
}

function Test-TimeMachineServer {
  try {
    $r = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 2
    return ($r -and $r.ok -eq $true)
  } catch {
    return $false
  }
}

function Find-NodeExe {
  $candidates = @()
  $cmdNode = Get-Command node.exe -ErrorAction SilentlyContinue
  if ($cmdNode -and $cmdNode.Source) { $candidates += $cmdNode.Source }
  $candidates += (Join-Path $env:ProgramFiles 'nodejs\node.exe')
  $candidates += (Join-Path ${env:ProgramFiles(x86)} 'nodejs\node.exe')
  $candidates += (Join-Path $env:LOCALAPPDATA 'Programs\nodejs\node.exe')
  $sandboxBase = Join-Path $env:LOCALAPPDATA 'DoubaoWork\User Data\sandbox_runtime\bases'
  if (Test-Path $sandboxBase) {
    $candidates += (Get-ChildItem (Join-Path $sandboxBase '*\node\node.exe') -ErrorAction SilentlyContinue |
      Sort-Object LastWriteTime -Descending | ForEach-Object { $_.FullName })
  }
  foreach ($c in $candidates) {
    if ($c -and (Test-Path -LiteralPath $c)) { return $c }
  }
  return $null
}

if (-not (Test-TimeMachineServer)) {
  $listening = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if (-not $listening) {
    $node = Find-NodeExe
    if (-not $node) {
      Write-LaunchLog 'ERROR: node.exe not found'
      Add-Type -AssemblyName System.Windows.Forms
      [System.Windows.Forms.MessageBox]::Show('未检测到 Node.js，请先前往 https://nodejs.org 安装 LTS 版本后再打开 Time Machine - 时光机。', 'Time Machine - 时光机') | Out-Null
      exit 1
    }
    $outLog = Join-Path $logDir 'server-run.out.log'
    $errLog = Join-Path $logDir 'server-run.err.log'
    Write-LaunchLog "Starting server with node: $node"
    Start-Process -FilePath $node -ArgumentList 'server\index.js' -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput $outLog -RedirectStandardError $errLog
  }

  for ($i = 0; $i -lt 50; $i++) {
    Start-Sleep -Milliseconds 250
    if (Test-TimeMachineServer) { break }
  }
} else {
  Write-LaunchLog 'Server already running; opening browser.'
}

Start-Process $url
