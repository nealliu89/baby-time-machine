#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PROJECT_ROOT}"

export PATH="/opt/homebrew/bin:/usr/local/bin:${HOME}/.volta/bin:${PATH}"
if ! command -v node >/dev/null 2>&1; then
  for cand in "${HOME}"/.nvm/versions/node/*/bin/node; do
    if [ -x "$cand" ]; then
      export PATH="$(dirname "$cand"):${PATH}"
      break
    fi
  done
fi

if command -v node >/dev/null 2>&1; then
  node "${PROJECT_ROOT}/server/daily-trigger.js"
elif [ -x "${PROJECT_ROOT}/.venv/bin/python" ]; then
  "${PROJECT_ROOT}/.venv/bin/python" "${PROJECT_ROOT}/curation/auto_daily_update.py"
elif command -v python3 >/dev/null 2>&1; then
  python3 "${PROJECT_ROOT}/curation/auto_daily_update.py"
fi
