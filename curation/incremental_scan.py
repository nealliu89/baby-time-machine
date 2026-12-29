# -*- coding: utf-8 -*-
"""
Time Machine - 时光机 增量扫描脚本。

用途：相册目录同步新文件后，不重新分配旧媒体 ID，只处理新增照片/视频，
更新 index.json、daily_top.json，并输出 incremental_report.json。

注意：HEIC/HEIF 按用户要求直接跳过；文件名日期不可识别的文件只记录，不进入候选。
"""
import os
import re
import sys
import json
import subprocess
from datetime import datetime

import analyze as A

OUT = A.OUT
ROOT = A.ROOT
INDEX_PATH = os.path.join(OUT, "index.json")
DAILY_PATH = os.path.join(OUT, "daily_top.json")
REPORT_PATH = os.path.join(OUT, "incremental_report.json")
PICKS_PATH = os.path.join(OUT, "picks.json")
METADATA_PATH = os.path.join(os.path.dirname(OUT), "server", "data", "metadata.json")


def load_json(path, default):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return default


def scan_files():
    found = []
    undated = []
    if not ROOT or not os.path.isdir(ROOT):
        print(
            "WARNING: media directory is not configured or does not exist: "
            f"{ROOT!r}. Set server/config.json mediaDir or TIME_MACHINE_MEDIA_DIR/MEDIA_DIR.",
            file=sys.stderr,
        )
        return found, undated

    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if not d.startswith(".") and d != "@eaDir"]
        for fn in filenames:
            ext = os.path.splitext(fn)[1].lower()
            if ext in {".heic", ".heif"}:
                continue
            is_photo = ext in A.PHOTO_EXT
            is_video = ext in A.VIDEO_EXT
            if not (is_photo or is_video):
                continue

            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, ROOT).replace("\\", "/")
            date_key = A.date_of(rel)
            if not date_key:
                undated.append(rel)
                continue

            stat = os.stat(full)
            found.append({
                "date": date_key,
                "time": A.time_of(fn),
                "rel": rel,
                "name": fn,
                "type": "photo" if is_photo else "video",
                "ext": ext,
                "size": stat.st_size,
                "mtimeMs": int(stat.st_mtime * 1000),
            })
    found.sort(key=lambda x: (x["date"], x["time"], x["rel"]))
    return found, undated


def rebuild_daily_top(items):
    by_date = {}
    for item in items:
        if item.get("thumbFail"):
            item.setdefault("score", -9)
        by_date.setdefault(item["date"], []).append(item)

    daily = {}
    for date_key, date_items in by_date.items():
        date_items.sort(key=lambda x: x.get("score", -9), reverse=True)
        kept = []
        clusters = []
        for item in date_items:
            hsh = int(item.get("hash", "0") or "0")
            if hsh:
                duplicate = False
                for cluster_hash in clusters:
                    if A.hamming(hsh, cluster_hash) <= 6:
                        duplicate = True
                        break
                if not duplicate:
                    clusters.append(hsh)
                    kept.append(item)
            else:
                kept.append(item)
            if len(kept) >= 10:
                break
        kept.sort(key=lambda x: (x.get("time", ""), x["id"]))
        daily[date_key] = [x["id"] for x in kept]
    return dict(sorted(daily.items()))


def main():
    old_index = load_json(INDEX_PATH, {"items": []})
    old_items = old_index.get("items", [])
    by_rel = {item["rel"]: item for item in old_items if "rel" in item}

    max_id = 0
    for item in old_items:
        match = re.fullmatch(r"m(\d+)", str(item.get("id", "")))
        if match:
            max_id = max(max_id, int(match.group(1)))

    scanned, undated = scan_files()
    new_items = []
    all_items = []

    for base in scanned:
        existing = by_rel.get(base["rel"])
        if existing:
            # 文件名包含时间且同步文件不可变；保留旧 ID 与已计算特征。
            merged = {**existing, **{k: v for k, v in base.items() if k in {"size", "mtimeMs"}}}
            all_items.append(merged)
            continue

        max_id += 1
        item = {"id": f"m{max_id:05d}", **base}
        thumb_path = os.path.join(A.THUMB_DIR, item["id"] + ".jpg")
        try:
            if item["type"] == "photo":
                A.make_image_thumb(os.path.join(A.ROOT, item["rel"].replace("/", os.sep)), thumb_path)
            elif not A.make_video_thumb(os.path.join(A.ROOT, item["rel"].replace("/", os.sep)), thumb_path):
                item["thumbFail"] = True
            if not item.get("thumbFail"):
                metrics = A.analyze_thumb(thumb_path)
                if metrics:
                    item.update(metrics)
                    item["score"] = A.score_item(item)
                else:
                    item["thumbFail"] = True
        except Exception as exc:
            item["thumbFail"] = True
            item["err"] = str(exc)[:120]
        all_items.append(item)
        new_items.append(item)

    # 保留磁盘上暂时缺失但历史索引中存在的条目，避免移动硬盘/同步目录未挂载时丢记录。
    scanned_rels = {x["rel"] for x in scanned}
    for item in old_items:
        if item.get("rel") not in scanned_rels:
            item["missing"] = True
            all_items.append(item)

    all_items.sort(key=lambda x: (x.get("date", ""), x.get("time", ""), x.get("id", "")))
    daily_top = rebuild_daily_top(all_items)

    with open(INDEX_PATH, "w", encoding="utf-8") as f:
        json.dump({"items": all_items, "undated": undated[:100]}, f, ensure_ascii=False)
    with open(DAILY_PATH, "w", encoding="utf-8") as f:
        json.dump(daily_top, f, ensure_ascii=False, indent=1)

    picks = load_json(PICKS_PATH, {})
    metadata = load_json(METADATA_PATH, {})
    hidden = metadata.get("hidden", {})

    new_dates = sorted({x["date"] for x in new_items})
    pending_dates = [
        d for d in new_dates
        if d not in picks and d not in hidden
    ]

    report = {
        "generatedAt": datetime.now().isoformat(timespec="seconds"),
        "scannedCount": len(scanned),
        "totalIndexed": len(all_items),
        "newCount": len(new_items),
        "newDates": new_dates,
        "pendingDates": pending_dates,
        "newItems": [
            {
                "id": x["id"],
                "date": x["date"],
                "type": x["type"],
                "rel": x["rel"],
                "score": x.get("score"),
                "thumbFail": x.get("thumbFail", False),
            }
            for x in new_items
        ],
        "undated": undated[:50],
    }
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

    print(json.dumps(report, ensure_ascii=False, indent=2))

    if new_items:
        print("Rebuilding contact sheets...")
        subprocess.run(
            [sys.executable, os.path.join(OUT, "make_sheets.py")],
            cwd=OUT,
            check=False,
        )


if __name__ == "__main__":
    main()

