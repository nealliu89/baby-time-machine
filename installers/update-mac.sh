#!/usr/bin/env bash
# Time Machine - 时光机 · macOS 安全升级脚本（保留个人照片、config.json 与 metadata.json）
set -euo pipefail
INSTALL_DIR="${TM_INSTALL_DIR:-$(cd "$(dirname "$0")/.." && pwd)}"
cd "${INSTALL_DIR}"
echo "正在拉取 Time Machine 最新版本（个人配置与留言受 .gitignore 保护，不会被覆盖）..."
git pull --ff-only
chmod +x scripts/*.sh scripts/*.command installers/*.sh 2>/dev/null || true
echo "✅ 升级完成！请重启 Time Machine - 时光机生效。"
