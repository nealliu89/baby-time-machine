<p align="center">
  <img src="./assets/icon/time-machine.png" alt="Baby Time Machine Logo" width="128" height="128" />
</p>

<h1 align="center">Baby Time Machine · 宝宝时光机</h1>

<p align="center">
  暖白赛博朋克 3D 本地宝宝成长照片与视频时光机 · 支持 macOS / Windows · 每晚 00:00 自动精选更新
</p>

<p align="center">
  <a href="./README.md"><strong>English</strong></a> · <strong>简体中文</strong> · <a href="./AGENT_INSTALL.md"><strong>AI Agent 一句话安装指南</strong></a>
</p>

<p align="center">
  <code>100% 本地隐私优先</code> · <code>不上传云端</code> · <code>一句命令安装</code> · <code>自动生成桌面 App / 快捷方式</code>
</p>

---

## 界面与交互预览

> 以下所有预览图与动图均采用**虚拟卡通宝宝插画**演示，仓库内不含任何真实个人照片或隐私数据。

### 动态交互演示（3D 日历台悬停推近 · 照片弹出 · 右侧窗口弹出 & 多股渐变神经连线）

<p align="center">
  <img src="./docs/previews/preview-interaction.gif" alt="Baby Time Machine 交互动效演示 GIF" width="100%" />
</p>

### 核心视图一览

| 3D 交互日历台（悬停照片 3D 弹出） | 右侧弹出照片窗 & 流光渐变神经连线 |
| :---: | :---: |
| <img src="./docs/previews/preview-desk-3d.png" alt="3D 日历台预览" width="100%" /> | <img src="./docs/previews/preview-drawer-neural.png" alt="右侧弹出窗口与神经连线预览" width="100%" /> |

### 全年 12 月记忆总览（年视图）

<p align="center">
  <img src="./docs/previews/preview-year-view.png" alt="Baby Time Machine 年视图预览" width="100%" />
</p>

---

## 核心特性

- **暖白可爱赛博朋克 3D 交互日历台**：奶油暖白磨砂质感搭配亮粉红（`#FF3E9D`）与亮草绿（`#B8F526`）霓虹点缀；平时以精致 3D 台历倾角悬浮，鼠标移入后顺滑推进并归正放大；内置 12 套前端动效引擎与常驻 Three.js 3D 景深虚化粒子背景。
- **日期照片悬停 3D 弹出 + 渐变神经连线**：悬停任意日期格，格子内的照片卡会沿 Z 轴弹出；点击日期后，7 股流光渐变神经光束从该日期格连接到右侧弹出窗口，放大展示高清照片或原画视频，并配有下方一行自动保存的宝宝成长留言板。
- **全年 12 月总览（年视图）**：左上角一键展开全年 12 个月缩略图日历墙，点击任意月份或日期即可瞬时跳转回对应日历与详情。
- **跨平台全尺寸自适应**：原生适配 macOS / Windows、4K 宽屏、MacBook、Windows 125%/150% DPI 矮屏、分屏窗口、6 行月份、平板与手机竖屏，绝不超框、不互压。
- **首次打开即选文件夹**：内置原生系统文件夹选择弹窗（macOS Finder / Windows 文件夹选择器），选中你本地存放宝宝照片和视频的文件夹后自动扫描点亮整本时光机。
- **每晚 00:00 自动精选 + 宝宝第一人称留言**：安装器自动注册系统级午夜定时任务（macOS `launchd` / Windows 任务计划程序），每日自动扫描新增本地照片、连拍去重评分、挑选当日精选并生成温柔的小宝贝第一人称留言（绝不覆盖你在网页里亲手写的留言，绝不改动原始文件）。

---

## 一键安装（macOS / Windows）

### 方式 A：直接交给任意 AI Agent 工具一句话安装
支持 **Claude Code / Codex / Antigravity / WorkBuddy / DSH / Doubao Work** 等平台，详见 [`AGENT_INSTALL.md`](./AGENT_INSTALL.md)：

- **macOS 用户直接复制给 AI Agent**：
  > 请帮我在当前 Mac 上安装并启动 `https://github.com/nealliu89/baby-time-machine` 到 `~/BabyTimeMachine`：运行 `bash installers/install-mac.sh` 生成桌面和应用程序目录的 `Baby Time Machine.app` 图标、配置每晚 00:00 自动精选更新的 `launchd` 定时任务，并自动打开页面让我选择存放宝宝照片的文件夹。

- **Windows 用户直接复制给 AI Agent**：
  > 请帮我在当前 Windows 电脑上安装并启动 `https://github.com/nealliu89/baby-time-machine` 到 `%USERPROFILE%\BabyTimeMachine`：运行 `powershell -ExecutionPolicy Bypass -File installers\install-win.ps1` 创建带图标的桌面快捷方式 `Baby Time Machine`、注册每晚 00:00 自动精选更新的 Windows 计划任务，并自动打开页面让我选择存放宝宝照片的文件夹。

### 方式 B：终端一句命令安装

**macOS（打开「终端」粘贴回车）：**
```bash
curl -fsSL https://raw.githubusercontent.com/nealliu89/baby-time-machine/main/installers/install-mac.sh | bash
```

**Windows（打开 PowerShell 粘贴回车）：**
```powershell
irm https://raw.githubusercontent.com/nealliu89/baby-time-machine/main/installers/install-win.ps1 | iex
```

安装完成后会自动打开浏览器 `http://127.0.0.1:3001/`，在首次引导卡片中点击 **「选择文件夹」** 选中你的宝宝照片文件夹，即刻点亮 **Baby Time Machine**！

---

## 照片文件夹归档规则（自动识别，无需重命名）

只需把照片与视频放在你电脑上的任意本地文件夹即可，后台支持三种方式混用：
1. **按日期建子文件夹**：例如 `2026-12-24/01.jpg`、`2026/12/24/clip.mp4`
2. **文件名包含日期**：例如 `2026-12-24_公园.jpg`、`IMG_20261224_153012.mp4`
3. **普通文件名**：例如 `IMG_1234.JPG`，后台自动读取文件的拍摄/创建时间归入对应日期。

支持格式：
- 照片：`.jpg` / `.jpeg` / `.png` / `.webp` / `.gif` / `.avif`（HEIC/HEIF 精选时自动跳过，避免非 Safari 浏览器黑屏）
- 视频：`.mp4` / `.mov` / `.webm` / `.m4v`（支持 HTTP `Range` 分片流式拖动播放）

---

## 每晚 00:00 自动精选与宝宝语气留言

安装器已自动注册每晚 `00:00` 定时任务：
- **开箱即用（零 API Key）**：自动扫描新同步到本地的素材，按清晰度 / 亮度 / dHash 连拍去重选出每日最佳 1 张照片或视频，并配上温柔不虚构的宝宝第一人称留言。
- **可选 AI 看图精修留言**：在环境变量中配置任意 OpenAI 兼容视觉接口（`TIME_MACHINE_AI_API_KEY`、`TIME_MACHINE_AI_BASE_URL`、`TIME_MACHINE_AI_MODEL`），即可自动看图写更贴合画面的宝宝语气留言；或让你的 AI Agent 按 [`curation/DAILY_AUTOMATION.md`](./curation/DAILY_AUTOMATION.md) 手册执行精细看图挑片。
- **手动微调优先**：随时可以在网页的右侧弹窗里翻看当天全部照片/视频、点右上角 `☆ 设为封面` 切换日历格照片，或在下方留言板亲手改写留言——自动任务永远不会覆盖你手动写过的留言。

---

## 项目目录结构（源码 + 免编译预构建一体化）

```text
baby-time-machine/
├── assets/icon/                # 苹果扁平风主图标 (.png / .icns / .ico)
├── docs/previews/              # 虚拟宝宝预览图与交互动效 GIF
├── public/icons/               # 网页图标与 SVG 矢量徽标
├── src/                        # 完整前端 Vite 源码（3D 日历、年视图、神经连线、12 引擎、首次引导）
├── dist/                       # 预构建静态产物（普通用户免 npm install 直接运行）
├── server/
│   ├── index.js                # 零依赖 Node.js 媒体服务（异步索引、ETag、视频 Range、系统文件夹选框、00:00 调度）
│   ├── daily-trigger.js        # 午夜定时触发入口
│   ├── config.example.json     # 配置文件模板（真实 config.json 不入库）
│   └── data/                   # metadata.json 运行数据目录（不入库）
├── curation/                   # Python 增量扫描、缩略图、连拍去重评分与自动精选流水线
├── installers/                 # macOS / Windows 一键安装与安全升级脚本
├── scripts/                    # 跨平台静默启动、定时任务与局域网授权脚本
├── README.md                   # English README
├── AGENT_INSTALL.md            # 中英双语 AI Agent 一句话安装指南
└── .github/workflows/ci.yml    # GitHub Actions 自动构建、语法校验与隐私守卫
```

---

## 后续迭代升级与二次开发

### 用户安全升级（保留个人照片、配置与所有留言）
- **macOS**：`bash ~/BabyTimeMachine/installers/update-mac.sh`
- **Windows**：`powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\BabyTimeMachine\installers\update-win.ps1"`

### 开发者本地调试与发版
```bash
npm install
npm run server   # 启动本地 API 服务 (http://127.0.0.1:3001)
npm run dev      # 启动 Vite 热更新开发服务器 (http://localhost:5173)
npm run build    # 构建最新 dist/ 产物（提交到仓库即可让所有用户免编译升级）
```

---

## 局域网手机访问（可选）

默认仅本机 `127.0.0.1` 可访问。若想让同一 Wi-Fi 下的手机也能打开时光机：
1. 将 `server/config.json` 中的 `"host"` 改为 `"0.0.0.0"` 并重启服务。
2. Windows 如需放行局域网端口，可以管理员权限运行 `scripts/allow-lan-firewall-win.ps1`。
3. 手机浏览器访问电脑局域网地址 `http://<电脑局域网IP>:3001/` 即可体验移动端自适应界面。

---

## 隐私与开源协议

采用 [MIT License](./LICENSE) 开源。本仓库仅包含程序框架、空模板及虚拟插画预览图，**绝不含任何真实个人照片、视频、缩略图、留言或本机绝对路径**。`.gitignore` 与 `.github/workflows/ci.yml` 均内置隐私守卫规则，确保运行数据始终只留在用户自己的电脑硬盘上。
