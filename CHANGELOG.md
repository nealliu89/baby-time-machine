# Changelog

All notable changes to **Time Machine - 时光机** are documented in this file.

## [2.0.0] - 2026-12-29
### Added
- **全新品牌与苹果扁平化 Logo**：统一更名为 `Time Machine - 时光机`，新增暖白 / 亮粉红 / 亮草绿配色苹果圆角图标（`time-machine.png`、`time-machine.icns`、`time-machine.ico`、`icon.svg`）。
- **首次启动网页内选框连接**：新增 `/api/pick-folder` 原生系统弹窗选框（macOS Finder / Windows 文件夹选择器）及自动弹窗引导，一键连接宝宝照片文件夹。
- **每晚 00:00 自动精选更新**：新增 `curation/auto_daily_update.py`、`server/daily-trigger.js` 及内置午夜定时调度，同时支持 macOS `launchd` 与 Windows 任务计划程序；离线内置温柔宝宝第一人称留言，并可选接 OpenAI 兼容视觉接口自动看图写留言。
- **跨平台一键安装与升级**：新增 `installers/install-mac.sh`（自动生成原生 `Time Machine.app` 桌面图标）、`installers/install-win.ps1`（自动生成桌面与开始菜单无黑框快捷方式）、安全升级脚本与 `AGENT_INSTALL.md`（适配 Claude / Codex / WorkBuddy / DSH / Antigravity / Doubao Work）。
- **全尺寸跨平台响应式自适应**：全面融合并增强桌面 4K、MacBook、Windows 125%/150% DPI 矮屏、分屏、6 行月份、平板与手机竖屏布局护栏。
- **源码与预构建一体化 GitHub 架构**：将年视图、全部性能优化补丁与视频自动播放兜底原生整合进 Vite `src/` 源码，并保留预构建 `dist/` 让普通用户免 `npm install` 即装即用；新增 GitHub Actions CI 自动构建与隐私守卫检查。
