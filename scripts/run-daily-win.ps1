$ErrorActionPreference = 'SilentlyContinue'
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $scriptDir
Set-Location $root

$node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
if (-not $node -and (Test-Path (Join-Path $env:ProgramFiles 'nodejs\node.exe'))) {
  $node = Join-Path $env:ProgramFiles 'nodejs\node.exe'
}

if ($node) {
  & $node (Join-Path $root 'server\daily-trigger.js')
} elseif (Test-Path (Join-Path $root '.venv\Scripts\python.exe')) {
  & (Join-Path $root '.venv\Scripts\python.exe') (Join-Path $root 'curation\auto_daily_update.py')
}
