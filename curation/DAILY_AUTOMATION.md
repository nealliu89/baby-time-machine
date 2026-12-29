# Time Machine - 时光机 · 每日 00:00 自动精选与 AI Agent 协同手册

本文件供本地定时任务（macOS `launchd` / Windows 任务计划程序）及支持视觉看图的 AI Agent（Claude Code / Codex / Antigravity / WorkBuddy / DSH / Doubao Work 等）执行。

目标：扫描本地照片文件夹中的新增照片与视频，为尚未精选的日期挑选每天最动人的一张照片（或一段视频）并配上一句温柔的小宝贝第一人称留言；**绝不移动、删除、重命名或修改用户的原始素材**。

## 0. 核心路径与配置

- 项目根目录：当前仓库根目录
- 照片文件夹：`server/config.json` 中的 `mediaDir`，或环境变量 `MEDIA_DIR` / `TIME_MACHINE_MEDIA_DIR`
- 本地服务地址：默认 `http://127.0.0.1:3001/`
- 可选起始日期过滤：`server/config.json` 中的 `birthDate` 或 `TIME_MACHINE_BIRTH_DATE=YYYY-MM-DD`
- 网站元数据：`server/data/metadata.json`（写入前自动生成备份）
- 自动化日志：`curation/logs/daily-YYYY-MM-DD.md`

## 1. 一键自动运行（每晚 00:00 默认触发）

```bash
python curation/auto_daily_update.py
```

脚本会自动完成：
1. 调用 `curation/incremental_scan.py` 进行增量扫描、生成 520px 缩略图与视频抽帧、计算清晰度/亮度/dHash 连拍去重并输出 `daily_top.json`。
2. 自动筛选尚未精选且未隐藏的新日期。
3. 自动选择评分最高的清晰照片/视频，并生成温柔的宝宝第一人称留言（若设置了 `TIME_MACHINE_AI_API_KEY`，会自动视觉看图生成更贴合画面的留言；未设置时离线使用温柔不虚构的默认模板）。
4. 原子写入 `curation/picks.json` 与 `server/data/metadata.json`，默认绝不覆盖用户在网页中手动修改过的留言。

## 2. 选片标准（AI Agent 视觉精修模式）

如果用户通过 AI Agent 手动或定时执行视觉看图精选：

1. 先执行 `python curation/incremental_scan.py` 并查看 `curation/incremental_report.json` 中的 `pendingDates`。
2. 读取 `daily_top.json` 中的候选 ID，查看 `curation/thumbs/<id>.jpg`。
3. 每天最多选择一条：一张照片或一个视频。
4. 优先选择表情生动、正脸清晰、互动自然、具有成长节点或温暖纪念意义的真实日常画面。
5. 排除 HEIC/HEIF、严重模糊或过暗素材、App 截图、监控界面、手绘插画、AI 模板图，以及早于 `birthDate` 的素材。
6. 普通真实日常日选择当天相对最好的一条；若确实没有合适素材则留空，不强行凑数。
7. 视频仅在动态表情、连续动作或声音场景明显优于静态照片时选用。

## 3. 小宝贝第一人称留言规范

每条精选配一句简单、温柔、可爱的小宝贝第一人称口吻留言：

- 单句为宜，不超过 200 字（推荐 15～45 字，简洁暖心）。
- 不使用成人化营销语、鸡汤腔，不堆砌浮夸形容词。
- 不编造无法从画面确认的具体事件、称谓或“第一次”。
- 可自然描述画面中可见的表情、小动作、光线、触感、陪伴、季节、食物、午睡和慢慢长大的小感受。

## 4. 写入精选与服务验证

```bash
python curation/apply_daily_picks.py --date YYYY-MM-DD --id m00001 --msg "今天也有好好长大一点点呀。"
```

或批量写入 JSON 数组：

```bash
python curation/apply_daily_picks.py --decisions curation/decisions/daily-YYYYMMDD.json
```

验证服务：

```bash
curl http://127.0.0.1:3001/api/health
curl http://127.0.0.1:3001/api/days/YYYY-MM-DD
```

## 5. 安全边界

- 只读访问本地媒体目录，绝不修改、移动、压缩或删除用户原图与原视频。
- 不自动登录外部云相册，不绕过任何账号登录或加密限制。
- 绝不覆盖 `hidden`、`covers` 以及用户已在网页留言板中亲手写下的文字。
