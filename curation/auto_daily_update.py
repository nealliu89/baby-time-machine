# -*- coding: utf-8 -*-
"""
Time Machine 每日自动精选脚本（适配每晚 00:00 定时任务）

流程：
1. 调用 incremental_scan.py 增量扫描新增照片/视频，生成缩略图并按清晰度/亮度/dHash 聚类评分；
2. 过滤 hidden 日期与可选的 birthDate 起始日期之前素材；
3. 对每个尚未精选的新日期（pendingDates）：
   - 自动选取综合评分最高的一条清晰素材（照片或视频）；
   - 如配置了 TIME_MACHINE_AI_API_KEY（支持任意 OpenAI 兼容视觉接口），
     自动根据缩略图用温柔、简短、第一人称小宝贝语气生成当日留言；
   - 未配置 AI Key 时，使用本地温柔、不虚构画面的宝宝第一人称日常留言模板；
4. 通过 apply_daily_picks.py 原子写入 picks.json 与 server/data/metadata.json（自动备份，绝不覆盖手动修改的留言）；
5. 将执行摘要写入 curation/logs/daily-YYYY-MM-DD.md。
"""
from __future__ import annotations

import base64
import json
import os
import subprocess
import sys
import urllib.request
from datetime import datetime
from pathlib import Path

from paths import (
    CURATION_DIR,
    DAILY_TOP_PATH,
    DECISIONS_DIR,
    INCREMENTAL_REPORT_PATH,
    INDEX_PATH,
    LOGS_DIR,
    METADATA_PATH,
    PICKS_PATH,
    THUMBS_DIR,
    birth_date,
)

BABY_PHOTO_CAPTIONS = [
    "今天也有好好长大一点点，被温暖地记录下来啦。",
    "把今天亮晶晶的一瞬间偷偷藏进时光机里。",
    "镜头咔嚓一下，今天的我又比昨天长高一点点咯。",
    "这一刻暖暖的，以后翻出来看一定还会笑起来。",
    "今天的风和小光斑都软软的，留一张照片给以后的自己。",
    "慢慢长大的一天，谢谢你们一直在我身边陪着我。",
    "今日份的小成长已签收，放进时光机好好收着。",
]

BABY_VIDEO_CAPTIONS = [
    "把今天会动的小瞬间收进时光机，以后一起回放呀。",
    "叮咚，今日份会动、会呼吸的小日常已存好啦。",
    "这一小段画面暖呼呼的，留给以后长大再慢慢看。",
]


def load_json(path: Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def generate_ai_baby_caption(thumb_path: Path, media_type: str) -> str | None:
    """Optional vision captioning via any OpenAI-compatible API endpoint."""
    api_key = os.environ.get("TIME_MACHINE_AI_API_KEY", "").strip()
    if not api_key or not thumb_path.exists():
        return None

    base_url = os.environ.get("TIME_MACHINE_AI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.environ.get("TIME_MACHINE_AI_MODEL", "gpt-4o-mini").strip()

    b64 = base64.b64encode(thumb_path.read_bytes()).decode("ascii")
    prompt = (
        "请用温柔、可爱、简短的宝宝第一人称语气，为这张日常"
        f"{'视频封面' if media_type == 'video' else '照片'}写一句时光机留言："
        "不超过45个汉字；只描述画面里真实可见的表情、动作、光线、陪伴或温馨感；"
        "不要编造无法确认的事件或“第一次”，不要使用营销广告腔，不要加引号。"
    )

    payload = {
        "model": model,
        "max_tokens": 90,
        "messages": [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}"}},
                ],
            }
        ],
    }

    req = urllib.request.Request(
        f"{base_url}/chat/completions",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            text = data["choices"][0]["message"]["content"].strip().strip("“”\"'")
            if text and len(text) <= 200:
                return text
    except Exception:
        return None
    return None


def fallback_baby_caption(date_key: str, media_type: str) -> str:
    seed = sum(ord(ch) for ch in date_key)
    pool = BABY_VIDEO_CAPTIONS if media_type == "video" else BABY_PHOTO_CAPTIONS
    return pool[seed % len(pool)]


def write_log(lines: list[str]) -> Path:
    LOGS_DIR.mkdir(parents=True, exist_ok=True)
    log_path = LOGS_DIR / f"daily-{datetime.now().strftime('%Y-%m-%d')}.md"
    with log_path.open("a", encoding="utf-8") as f:
        f.write(f"\n## {datetime.now().isoformat(timespec='seconds')}\n")
        for line in lines:
            f.write(f"- {line}\n")
    return log_path


def main() -> int:
    # 1. Run incremental scan
    scan_proc = subprocess.run(
        [sys.executable, str(CURATION_DIR / "incremental_scan.py")],
        cwd=str(CURATION_DIR),
        capture_output=True,
        text=True,
    )
    if scan_proc.returncode != 0:
        write_log([f"增量扫描失败: {scan_proc.stderr.strip()[:240]}"])
        print(scan_proc.stderr, file=sys.stderr)
        return scan_proc.returncode

    report = load_json(INCREMENTAL_REPORT_PATH, {})
    index = load_json(INDEX_PATH, {"items": []})
    daily_top = load_json(DAILY_TOP_PATH, {})
    picks = load_json(PICKS_PATH, {})
    metadata = load_json(METADATA_PATH, {"hidden": {}})
    hidden = metadata.get("hidden", {})
    by_id = {it["id"]: it for it in index.get("items", [])}
    cutoff = birth_date()

    # Check all dates that have candidates in daily_top and are not picked/hidden yet
    candidate_dates = sorted(
        d
        for d in daily_top.keys()
        if d not in picks and not hidden.get(d) and (not cutoff or d >= cutoff)
    )

    if not candidate_dates:
        msg = f"扫描完成（总索引 {report.get('totalIndexed', 0)} 条，新增 {report.get('newCount', 0)} 条），无待精选日期。"
        write_log([msg])
        print(msg)
        return 0

    decisions = []
    for dk in candidate_dates:
        cand_ids = [cid for cid in daily_top.get(dk, []) if cid in by_id]
        valid_cands = [
            by_id[cid]
            for cid in cand_ids
            if not by_id[cid].get("missing")
            and not by_id[cid].get("thumbFail")
            and by_id[cid].get("ext", "").lower() not in {".heic", ".heif"}
        ]
        if not valid_cands:
            continue

        best = max(valid_cands, key=lambda x: x.get("score", -9))
        thumb_path = THUMBS_DIR / f"{best['id']}.jpg"
        caption = generate_ai_baby_caption(thumb_path, best["type"]) or fallback_baby_caption(dk, best["type"])
        decisions.append({"date": dk, "id": best["id"], "msg": caption})

    if not decisions:
        msg = "检测到新日期但暂无符合清晰度与格式要求的候选素材，已留空。"
        write_log([msg])
        print(msg)
        return 0

    DECISIONS_DIR.mkdir(parents=True, exist_ok=True)
    decision_file = DECISIONS_DIR / f"auto-{datetime.now().strftime('%Y%m%d-%H%M%S')}.json"
    decision_file.write_text(json.dumps(decisions, ensure_ascii=False, indent=2), encoding="utf-8")

    apply_proc = subprocess.run(
        [sys.executable, str(CURATION_DIR / "apply_daily_picks.py"), "--decisions", str(decision_file)],
        cwd=str(CURATION_DIR),
        capture_output=True,
        text=True,
    )
    if apply_proc.returncode != 0:
        write_log([f"写入精选失败: {apply_proc.stderr.strip()[:240]}"])
        print(apply_proc.stderr, file=sys.stderr)
        return apply_proc.returncode

    log_lines = [f"自动完成 {len(decisions)} 个日期精选："] + [
        f"{d['date']} -> {d['msg']}" for d in decisions
    ]
    write_log(log_lines)
    print(f"Auto daily update applied {len(decisions)} date(s).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
