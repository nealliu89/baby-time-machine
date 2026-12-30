# AI Agent One-Sentence Install Guide · AI Agent 一句话安装指南

[English](#english-prompts) · [简体中文](#简体中文指令)

Designed for **Claude Code / OpenAI Codex / Antigravity / WorkBuddy / DSH / Doubao Work** and any coding/desktop AI Agent. Copy and send the single prompt matching your OS—the agent will install **Baby Time Machine**, create the native Desktop App / Shortcut with its Apple-style icon, register the midnight `00:00` automatic daily photo update job, and open the browser so you can pick your baby's photo folder.

---

## English Prompts

### macOS — Copy & Paste to Your AI Agent
```text
Please install and launch "Baby Time Machine" (https://github.com/nealliu89/baby-time-machine) on this Mac:
1. Check that Node.js (18+) is installed (help install it if missing);
2. Clone or download the repo into ~/BabyTimeMachine, then run `bash installers/install-mac.sh`;
3. Verify that `Baby Time Machine.app` with its custom icon is created in ~/Applications and on the Desktop, and that the midnight 00:00 `launchd` auto-update agent is loaded;
4. Open http://127.0.0.1:3001/ so I can select my local baby photo folder.
```

### Windows — Copy & Paste to Your AI Agent
```text
Please install and launch "Baby Time Machine" (https://github.com/nealliu89/baby-time-machine) on this Windows PC:
1. Check that Node.js (18+) is installed (if missing, help install OpenJS.NodeJS.LTS via winget);
2. Clone or download the repo into %USERPROFILE%\BabyTimeMachine, then run `powershell -ExecutionPolicy Bypass -File installers\install-win.ps1`;
3. Verify that the `Baby Time Machine` Desktop & Start Menu shortcuts (silent launch, custom icon) are created and that the midnight 00:00 Windows Scheduled Task `BabyTimeMachineDailyUpdate` is registered;
4. Open http://127.0.0.1:3001/ so I can select my local baby photo folder.
```

### Optional: Visual AI Agent Daily Curation Prompt
```text
Please follow ~/BabyTimeMachine/curation/DAILY_AUTOMATION.md to run today's baby photo curation and write a warm first-person baby-tone daily note.
```

---

## 简体中文指令

### macOS 用户 — 直接复制发给你的 AI Agent
```text
请帮我在当前 Mac 上安装并启动「Baby Time Machine」（GitHub 仓库：https://github.com/nealliu89/baby-time-machine）：
1. 检查是否已安装 Node.js（18+），如未安装先提示或帮我安装；
2. 克隆或下载仓库到 ~/BabyTimeMachine，然后执行 `bash installers/install-mac.sh`；
3. 确认已在 ~/Applications/ 和桌面生成带图标的 `Baby Time Machine.app`，并已注册每晚 00:00 自动更新一张精选照片的 launchd 定时任务；
4. 自动打开 http://127.0.0.1:3001/ ，等我在页面上选择存放宝宝照片的文件夹即可。
```

### Windows 用户 — 直接复制发给你的 AI Agent
```text
请帮我在当前 Windows 电脑上安装并启动「Baby Time Machine」（GitHub 仓库：https://github.com/nealliu89/baby-time-machine）：
1. 检查是否已安装 Node.js（18+），如未安装提示或帮我通过 winget 安装 OpenJS.NodeJS.LTS；
2. 克隆或下载仓库到 %USERPROFILE%\BabyTimeMachine，然后执行 `powershell -ExecutionPolicy Bypass -File installers\install-win.ps1`；
3. 确认已在桌面与开始菜单生成带图标的快捷方式 `Baby Time Machine`（无黑框静默启动），并已注册每晚 00:00 自动更新一张精选照片的 Windows 计划任务 `BabyTimeMachineDailyUpdate`；
4. 自动打开 http://127.0.0.1:3001/ ，等我在页面上选择存放宝宝照片的文件夹即可。
```

### 可选进阶：让支持视觉看图的 AI Agent 执行每日精修挑片
```text
请按照 ~/BabyTimeMachine/curation/DAILY_AUTOMATION.md 手册，为我执行一次今日宝宝照片精选并写入宝宝第一人称时光机留言。
```
