#!/usr/bin/env bash
# ============================================================================
# Baby Time Machine - 宝宝时光机 · macOS 一键安装脚本
# 用法：
#   curl -fsSL https://raw.githubusercontent.com/nealliu89/baby-time-machine/main/installers/install-mac.sh | bash
# 或在仓库目录内直接运行：
#   bash installers/install-mac.sh
# ============================================================================
set -euo pipefail

REPO_URL="${TM_REPO_URL:-https://github.com/nealliu89/baby-time-machine.git}"
INSTALL_DIR="${TM_INSTALL_DIR:-${HOME}/BabyTimeMachine}"
APP_NAME="Baby Time Machine.app"
APP_DIR="${HOME}/Applications/${APP_NAME}"
DESKTOP_LINK="${HOME}/Desktop/${APP_NAME}"
PLIST_PATH="${HOME}/Library/LaunchAgents/com.babytimemachine.daily.plist"

echo "============================================================"
echo "  Baby Time Machine · 宝宝时光机 · macOS 安装程序"
echo "============================================================"

# 1. Detect if running inside an existing repo checkout, otherwise clone/update to ~/TimeMachine
SCRIPT_SOURCE="${BASH_SOURCE[0]:-}"
if [ -n "${SCRIPT_SOURCE}" ] && [ -f "$(dirname "${SCRIPT_SOURCE}")/../server/index.js" ]; then
  INSTALL_DIR="$(cd "$(dirname "${SCRIPT_SOURCE}")/.." && pwd)"
  echo "[1/5] 检测到本地仓库目录：${INSTALL_DIR}"
else
  if [ -d "${INSTALL_DIR}/.git" ]; then
    echo "[1/5] 更新已有目录：${INSTALL_DIR}"
    git -C "${INSTALL_DIR}" pull --ff-only || true
  elif [ -d "${INSTALL_DIR}" ] && [ -f "${INSTALL_DIR}/server/index.js" ]; then
    echo "[1/5] 使用已有安装目录：${INSTALL_DIR}"
  else
    echo "[1/5] 正在下载 Time Machine 到 ${INSTALL_DIR} ..."
    if command -v git >/dev/null 2>&1; then
      git clone --depth 1 "${REPO_URL}" "${INSTALL_DIR}"
    else
      ARCHIVE_URL="${REPO_URL%.git}/archive/refs/heads/main.tar.gz"
      mkdir -p "${INSTALL_DIR}"
      curl -fsSL "${ARCHIVE_URL}" | tar -xz -C "${INSTALL_DIR}" --strip-components=1
    fi
  fi
fi

cd "${INSTALL_DIR}"

# 2. Verify Node.js runtime (zero npm install needed!)
export PATH="/opt/homebrew/bin:/usr/local/bin:${HOME}/.volta/bin:${PATH}"
if ! command -v node >/dev/null 2>&1; then
  for cand in "${HOME}"/.nvm/versions/node/*/bin/node; do
    if [ -x "$cand" ]; then
      export PATH="$(dirname "$cand"):${PATH}"
      break
    fi
  done
fi

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: 未检测到 Node.js（需要 Node.js 18+）。"
  echo "请先安装 Node.js："
  echo "  brew install node   或前往 https://nodejs.org 下载 LTS 安装包"
  exit 1
fi
echo "[2/5] Node.js 就绪：$(node -v)"

# Ensure config.json exists without overwriting existing user config
if [ ! -f "${INSTALL_DIR}/server/config.json" ]; then
  cp "${INSTALL_DIR}/server/config.example.json" "${INSTALL_DIR}/server/config.json"
fi
mkdir -p "${INSTALL_DIR}/server/data" "${INSTALL_DIR}/curation/logs" "${INSTALL_DIR}/curation/thumbs"
chmod +x "${INSTALL_DIR}/scripts/"*.sh "${INSTALL_DIR}/scripts/Start-TimeMachine-Mac.command" "${INSTALL_DIR}/installers/"*.sh 2>/dev/null || true

# Optional Python curation virtualenv (best-effort; app works cleanly even without Python)
if command -v python3 >/dev/null 2>&1; then
  if [ ! -d "${INSTALL_DIR}/.venv" ]; then
    echo "    正在后台准备可选 Python 缩略图精选环境 (.venv)..."
    python3 -m venv "${INSTALL_DIR}/.venv" >/dev/null 2>&1 && \
      "${INSTALL_DIR}/.venv/bin/pip" install --quiet -r "${INSTALL_DIR}/requirements.txt" >/dev/null 2>&1 || \
      echo "    (提示：可选 Python 缩略图依赖跳过，已自动启用内置 Node.js 每日精选引擎)"
  fi
fi

# 3. Build native macOS Time Machine.app bundle with Apple squircle .icns icon
echo "[3/5] 正在生成原生 macOS 应用图标：${APP_DIR}"
mkdir -p "${HOME}/Applications"
rm -rf "${APP_DIR}"
mkdir -p "${APP_DIR}/Contents/MacOS" "${APP_DIR}/Contents/Resources"

if [ -f "${INSTALL_DIR}/assets/icon/time-machine.icns" ]; then
  cp "${INSTALL_DIR}/assets/icon/time-machine.icns" "${APP_DIR}/Contents/Resources/AppIcon.icns"
fi

cat > "${APP_DIR}/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key>
  <string>zh_CN</string>
  <key>CFBundleDisplayName</key>
  <string>Baby Time Machine</string>
  <key>CFBundleExecutable</key>
  <string>BabyTimeMachine</string>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
  <key>CFBundleIdentifier</key>
  <string>com.babytimemachine.localapp</string>
  <key>CFBundleInfoDictionaryVersion</key>
  <string>6.0</string>
  <key>CFBundleName</key>
  <string>Baby Time Machine</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>2.1.0</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
PLIST

cat > "${APP_DIR}/Contents/MacOS/BabyTimeMachine" <<LAUNCHER
#!/usr/bin/env bash
exec "${INSTALL_DIR}/scripts/launch-mac.sh"
LAUNCHER
chmod +x "${APP_DIR}/Contents/MacOS/BabyTimeMachine"

# Create Desktop alias/symlink for one-click launch
if [ -d "${HOME}/Desktop" ]; then
  rm -rf "${DESKTOP_LINK}"
  ln -s "${APP_DIR}" "${DESKTOP_LINK}"
fi

# 4. Register macOS launchd midnight 00:00 auto-update job
echo "[4/5] 正在配置每晚 00:00 自动精选更新定时任务 (launchd)..."
mkdir -p "${HOME}/Library/LaunchAgents"
cat > "${PLIST_PATH}" <<LAUNCHD
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.babytimemachine.daily</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>${INSTALL_DIR}/scripts/run-daily-mac.sh</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>0</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>${INSTALL_DIR}/curation/logs/launchd-daily.out.log</string>
  <key>StandardErrorPath</key>
  <string>${INSTALL_DIR}/curation/logs/launchd-daily.err.log</string>
</dict>
</plist>
LAUNCHD

launchctl unload "${PLIST_PATH}" >/dev/null 2>&1 || true
launchctl load "${PLIST_PATH}" >/dev/null 2>&1 || true

# 5. Launch immediately so user can pick their baby photo folder!
echo "[5/5] 安装完成！正在启动 Time Machine - 时光机..."
"${INSTALL_DIR}/scripts/launch-mac.sh"

echo ""
echo "✅ 安装成功！"
echo "   • 桌面快捷 App：${DESKTOP_LINK}"
echo "   • 应用程序目录：${APP_DIR}"
echo "   • 定时任务：每晚 00:00 自动扫描并精选 1 张新照片"
echo "   • 请在已打开的浏览器弹窗中点击「选择文件夹」连接你的宝宝照片文件夹！"
