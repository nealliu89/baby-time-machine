# AI Agent 一句话安装指南（Time Machine - 时光机）

本指南专为 **Claude Code / OpenAI Codex / Antigravity / WorkBuddy / DSH / Doubao Work** 等 AI Agent 工具设计。用户只需根据自己的电脑系统，将对应的一段话直接发给 AI Agent，即可全自动完成安装、生成桌面 App 图标 / 快捷方式、配置每晚 00:00 自动精选更新并打开连接文件夹弹窗。

> **发布前提示**：将项目推送到你的 GitHub 后，把下方的 `https://github.com/YOUR_GITHUB_USER/time-machine` 替换为你的真实 GitHub 仓库地址（同时也更新 `installers/install-mac.sh` 和 `installers/install-win.ps1` 中的默认 `REPO_URL`）。

---

## 给 macOS 用户的 AI Agent 一句话安装指令

直接复制下面整段发给你的 AI Agent（Claude / Codex / Antigravity / WorkBuddy / DSH / Doubao Work）：

```text
请帮我在当前 Mac 上安装并启动「Time Machine - 时光机」（GitHub 仓库：https://github.com/YOUR_GITHUB_USER/time-machine）：
1. 检查是否已安装 Node.js（18+），如未安装先提示或帮我安装；
2. 克隆或下载仓库到 ~/TimeMachine，然后执行 `bash installers/install-mac.sh`；
3. 确认已在 ~/Applications/ 和桌面生成带图标的 `Time Machine.app`，并已注册每晚 00:00 自动更新一张精选照片的 launchd 定时任务；
4. 自动打开 http://127.0.0.1:3001/ ，等我在页面上选择存放宝宝照片的文件夹即可。
```

---

## 给 Windows 用户的 AI Agent 一句话安装指令

直接复制下面整段发给你的 AI Agent（Claude / Codex / Antigravity / WorkBuddy / DSH / Doubao Work）：

```text
请帮我在当前 Windows 电脑上安装并启动「Time Machine - 时光机」（GitHub 仓库：https://github.com/YOUR_GITHUB_USER/time-machine）：
1. 检查是否已安装 Node.js（18+），如未安装提示或帮我通过 winget 安装 OpenJS.NodeJS.LTS；
2. 克隆或下载仓库到 %USERPROFILE%\TimeMachine，然后执行 `powershell -ExecutionPolicy Bypass -File installers\install-win.ps1`；
3. 确认已在桌面与开始菜单生成带图标的快捷方式 `Time Machine - 时光机`（无黑框静默启动），并已注册每晚 00:00 自动更新一张精选照片的 Windows 计划任务 `TimeMachineDailyUpdate`；
4. 自动打开 http://127.0.0.1:3001/ ，等我在页面上选择存放宝宝照片的文件夹即可。
```

---

## 给 AI Agent 的每日看图精选约定（可选进阶）

如果你希望让支持视觉看图的 AI Agent（而非纯本地评分）每天帮你挑选最可爱的一张照片并写下宝宝第一人称留言，只需对 AI Agent 说：

```text
请按照 ~/TimeMachine/curation/DAILY_AUTOMATION.md 手册，为我执行一次今日宝宝照片精选并写入时光机留言。
```
