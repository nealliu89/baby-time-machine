#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PROJECT_ROOT}"

# Resolve Node.js binary across Homebrew (Apple Silicon & Intel), nvm, volta, fnm, system
export PATH="/opt/homebrew/bin:/usr/local/bin:${HOME}/.volta/bin:${HOME}/.asdf/shims:${PATH}"
if ! command -v node >/dev/null 2>&1; then
  for cand in "${HOME}"/.nvm/versions/node/*/bin/node; do
    if [ -x "$cand" ]; then
      export PATH="$(dirname "$cand"):${PATH}"
      break
    fi
  done
fi

if ! command -v node >/dev/null 2>&1; then
  osascript -e 'display dialog "未检测到 Node.js，请先前往 https://nodejs.org 安装 LTS 版本后再打开 Time Machine - 时光机。" buttons {"好"} default button "好" with icon caution with title "Time Machine - 时光机"' >/dev/null 2>&1 || true
  exit 1
fi

PORT="$(node -e "try{console.log(JSON.parse(require('fs').readFileSync('server/config.json','utf8')).port||3001)}catch{console.log(3001)}")"
URL="http://127.0.0.1:${PORT}/"
HEALTH_URL="http://127.0.0.1:${PORT}/api/health"
LOG_DIR="${PROJECT_ROOT}/server/data"
mkdir -p "${LOG_DIR}"

check_health() {
  curl -fsS --max-time 2 "${HEALTH_URL}" >/dev/null 2>&1
}

if ! check_health; then
  nohup node "${PROJECT_ROOT}/server/index.js" >>"${LOG_DIR}/server-run.out.log" 2>>"${LOG_DIR}/server-run.err.log" </dev/null &
  for _ in $(seq 1 40); do
    if check_health; then
      break
    fi
    sleep 0.25
  done
fi

open "${URL}"
