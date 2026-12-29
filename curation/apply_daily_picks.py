# -*- coding: utf-8 -*-
"""
将每日新增精选写入 picks.json，并同步到网站 metadata.json。

用法示例：
python apply_daily_picks.py --date YYYY-MM-DD --id m00001 --msg "宝宝的一句话"

批量补选：
python apply_daily_picks.py --decisions decisions/daily-YYYY-MM-DD.json

默认保留用户已经在网页里修改过的 message；只有新日期或显式 --overwrite-messages
才会用 picks 中的留言覆盖 metadata.messages。
"""
import argparse
import json
import os
import shutil
import sys
from datetime import datetime

from paths import (
    CURATION_DIR,
    INDEX_PATH as DEFAULT_INDEX_PATH,
    METADATA_PATH as DEFAULT_METADATA_PATH,
    PICKS_PATH as DEFAULT_PICKS_PATH,
    media_root,
)

OUT = str(CURATION_DIR)
ROOT = str(media_root() or "")
PICKS_PATH = str(DEFAULT_PICKS_PATH)
INDEX_PATH = str(DEFAULT_INDEX_PATH)
METADATA_PATH = str(DEFAULT_METADATA_PATH)


def load_json(path, default):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def atomic_write_json(path, data):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def normalize_decisions(args):
    rows = []
    if args.decisions:
        raw = load_json(args.decisions, None)
        if raw is None:
            raise FileNotFoundError(args.decisions)
        if isinstance(raw, dict):
            for date_key, value in raw.items():
                if isinstance(value, dict):
                    rows.append({
                        "date": date_key,
                        "id": value.get("id"),
                        "msg": value.get("msg", ""),
                    })
        elif isinstance(raw, list):
            for value in raw:
                rows.append({
                    "date": value.get("date") or value.get("dateKey"),
                    "id": value.get("id"),
                    "msg": value.get("msg", ""),
                })
        else:
            raise ValueError("decisions JSON 必须是对象或数组")

    if args.date and args.id:
        rows.append({"date": args.date, "id": args.id, "msg": args.msg or ""})

    if not rows:
        raise ValueError("请提供 --date/--id/--msg 或 --decisions 文件")
    return rows


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--date")
    parser.add_argument("--id")
    parser.add_argument("--msg", default="")
    parser.add_argument("--decisions")
    parser.add_argument("--overwrite-messages", action="store_true")
    args = parser.parse_args()

    rows = normalize_decisions(args)
    index = load_json(INDEX_PATH, {"items": []})
    by_id = {item["id"]: item for item in index.get("items", [])}
    picks = load_json(PICKS_PATH, {})
    metadata = load_json(METADATA_PATH, {
        "covers": {}, "messages": {}, "picks": {}, "pickThumbs": {}, "hidden": {}
    })

    metadata.setdefault("covers", {})
    metadata.setdefault("messages", {})
    metadata.setdefault("picks", {})
    metadata.setdefault("pickThumbs", {})
    metadata.setdefault("hidden", {})

    applied = []
    for row in rows:
        date_key = (row.get("date") or "").strip()
        media_id = (row.get("id") or "").strip()
        msg = (row.get("msg") or "").strip()

        if len(date_key) != 10:
            raise ValueError(f"日期格式错误: {date_key!r}")
        if not media_id:
            raise ValueError(f"{date_key} 缺少 id")
        if not msg:
            raise ValueError(f"{date_key} 缺少宝宝留言")
        if len(msg) > 200:
            raise ValueError(f"{date_key} 留言超过 200 字")

        item = by_id.get(media_id)
        if not item:
            raise ValueError(f"index.json 中不存在 {media_id}")
        if item.get("date") != date_key:
            raise ValueError(f"{media_id} 实际日期是 {item.get('date')}，与 {date_key} 不一致")
        if item.get("ext", "").lower() in {".heic", ".heif"}:
            raise ValueError(f"不能选择 HEIC: {media_id}")

        full_path = os.path.join(ROOT, item["rel"].replace("/", os.sep))
        if not os.path.exists(full_path):
            raise FileNotFoundError(full_path)

        if metadata["hidden"].get(date_key):
            raise ValueError(f"{date_key} 在 hidden 名单中；如确需选择，请先移除 hidden")

        picks[date_key] = {
            "id": media_id,
            "file": item["rel"],
            "type": item["type"],
            "ext": item["ext"],
            "msg": msg,
        }
        metadata["picks"][date_key] = item["rel"]
        metadata["pickThumbs"][date_key] = media_id

        if args.overwrite_messages or date_key not in metadata["messages"] or not metadata["messages"].get(date_key):
            metadata["messages"][date_key] = msg

        applied.append(f"{date_key} {media_id} {item['type']}")

    ordered_picks = dict(sorted(picks.items()))
    atomic_write_json(PICKS_PATH, ordered_picks)

    backup_path = METADATA_PATH + ".bak-daily-" + datetime.now().strftime("%Y%m%d-%H%M%S")
    if os.path.exists(METADATA_PATH):
        shutil.copy2(METADATA_PATH, backup_path)
    atomic_write_json(METADATA_PATH, metadata)

    print("applied:")
    for line in applied:
        print(" -", line)
    print(f"picks={len(ordered_picks)}")
    print(f"metadata={METADATA_PATH}")
    print(f"backup={backup_path}")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)

