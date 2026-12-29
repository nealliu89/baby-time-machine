# -*- coding: utf-8 -*-
"""
Time Machine - 时光机 选片流水线 第1步：
- 扫描媒体（跳过 HEIC），按文件名/路径日期归档
- 图片生成缩略图（EXIF 转正），视频用 ffmpeg 抽帧
- 计算清晰度/亮度/人脸/dHash，按天聚类连拍并排序
输出 index.json、daily_top.json、thumbs/<id>.jpg
"""
import os, re, sys, json, math, subprocess, hashlib, faulthandler, traceback
from concurrent.futures import ThreadPoolExecutor, as_completed

faulthandler.enable()
sys.stderr.write("START pid=%d\n" % os.getpid())
sys.stderr.flush()

import numpy as np
from PIL import Image, ImageOps
import imageio_ffmpeg

from paths import CURATION_DIR, media_root

ROOT = str(media_root() or "")
OUT = str(CURATION_DIR)
THUMB_DIR = os.path.join(OUT, "thumbs")
os.makedirs(THUMB_DIR, exist_ok=True)

PHOTO_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}
VIDEO_EXT = {".mp4", ".mov", ".webm", ".m4v"}
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

DATE_SEP = re.compile(r"(?:^|[^0-9])(20\d{2})[-_./](0?[1-9]|1[0-2])[-_./](0?[1-9]|[12]\d|3[01])(?:[^0-9]|$)")
DATE_CPT = re.compile(r"(?:^|[^0-9])(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:[^0-9]|$)")
TIME_RE = re.compile(r"20\d{2}[-_./]?\d{2}[-_./]?\d{2}[-_ ]?(\d{2})(\d{2})")


def valid(y, m, d):
    if not (1990 <= y <= 2100 and 1 <= m <= 12 and 1 <= d <= 31):
        return False
    import datetime
    try:
        datetime.date(y, m, d)
        return True
    except ValueError:
        return False


def date_of(rel):
    m = DATE_SEP.search(rel)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if valid(y, mo, d):
            return f"{y:04d}-{mo:02d}-{d:02d}"
    m = DATE_CPT.search(rel)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if valid(y, mo, d):
            return f"{y:04d}-{mo:02d}-{d:02d}"
    return None


def time_of(name):
    m = TIME_RE.search(name)
    if m:
        hh, mm = int(m.group(1)), int(m.group(2))
        if 0 <= hh <= 23 and 0 <= mm <= 59:
            return f"{hh:02d}:{mm:02d}"
    return ""


def dhash(gray_small):
    # gray_small: 8x9
    bits = (gray_small[:, 1:] > gray_small[:, :-1]).flatten()
    h = 0
    for b in bits:
        h = (h << 1) | int(b)
    return h


def hamming(a, b):
    return (a ^ b).bit_count()


def analyze_thumb(path):
    """返回 w,h,sharp,bright,hash（纯 PIL/NumPy，避免原生崩溃）"""
    im = Image.open(path).convert("L")
    w, h = im.size
    g = np.asarray(im, dtype=np.float32)
    bright = float(g.mean())
    if min(h, w) >= 8:
        lap = (g[1:-1, 1:-1] * 4.0
               - g[:-2, 1:-1] - g[2:, 1:-1]
               - g[1:-1, :-2] - g[1:-1, 2:])
        sharp = float(lap.var())
    else:
        sharp = 0.0
    g9 = np.asarray(im.resize((9, 8), Image.LANCZOS), dtype=np.float32)
    hsh = dhash(g9)
    return {"w": w, "h": h, "sharp": round(sharp, 2), "bright": round(bright, 1),
            "faces": 0, "faceRatio": 0.0, "hash": str(hsh)}


def make_image_thumb(src, dst):
    im = Image.open(src)
    im = ImageOps.exif_transpose(im)
    im = im.convert("RGB")
    im.thumbnail((520, 520), Image.LANCZOS)
    im.save(dst, "JPEG", quality=84)


def make_video_thumb(src, dst):
    # 优先取约 1.2s 处，失败回退首帧
    for seek in ("1.2", "0.2", "0"):
        cmd = [FFMPEG, "-y", "-ss", seek, "-i", src, "-frames:v", "1",
               "-vf", "scale='min(520,iw)':-2", "-q:v", "4", dst]
        try:
            r = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=25)
            if r.returncode == 0 and os.path.exists(dst) and os.path.getsize(dst) > 1000:
                return True
        except Exception:
            pass
    return False


def score_item(it):
    s = 0.0
    # 清晰度（对数压缩）
    s += min(math.log1p(max(it["sharp"], 0)) / math.log(400), 1.6) * 2.2
    # 分辨率
    s += min((it["w"] * it["h"]) / (1920 * 1080), 1.5) * 0.5
    # 曝光：理想 90~180
    b = it["bright"]
    if 90 <= b <= 180:
        s += 0.5
    else:
        s -= min(abs(b - 135) / 120, 0.8)
    # 视频轻微加权（动态纪念），但不压过清晰照片
    if it["type"] == "video":
        s += 0.15
    # 竖屏宝宝照更符合相册
    if it["h"] >= it["w"]:
        s += 0.15
    return round(s, 3)


def main():
    items = []
    scan_errors = []
    idx = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if not d.startswith(".") and d != "@eaDir"]
        for fn in filenames:
            ext = os.path.splitext(fn)[1].lower()
            if ext in {".heic", ".heif"}:
                continue
            is_photo = ext in PHOTO_EXT
            is_video = ext in VIDEO_EXT
            if not (is_photo or is_video):
                continue
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, ROOT).replace("\\", "/")
            dk = date_of(rel)
            if not dk:
                scan_errors.append(rel)
                continue
            idx += 1
            iid = f"m{idx:05d}"
            items.append({
                "id": iid, "date": dk, "time": time_of(fn), "rel": rel,
                "name": fn, "type": "photo" if is_photo else "video", "ext": ext,
                "size": os.path.getsize(full),
            })

    print(f"scanned {len(items)} media, {len(scan_errors)} without date", flush=True)

    def process(it):
        src = os.path.join(ROOT, it["rel"].replace("/", os.sep))
        dst = os.path.join(THUMB_DIR, it["id"] + ".jpg")
        try:
            if not (os.path.exists(dst) and os.path.getsize(dst) > 1000):
                if it["type"] == "photo":
                    make_image_thumb(src, dst)
                else:
                    if not make_video_thumb(src, dst):
                        it["thumbFail"] = True
                        return it
            m = analyze_thumb(dst)
            if m:
                it.update(m)
                it["score"] = score_item(it)
            else:
                it["thumbFail"] = True
        except Exception as e:
            it["thumbFail"] = True
            it["err"] = str(e)[:120]
        return it

    done = 0
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = {ex.submit(process, it): it for it in items}
        for fut in as_completed(futs):
            it = futs[fut]
            try:
                fut.result()
            except Exception as e:
                print("ITEM_FAIL", it.get("id"), str(e)[:160], flush=True)
            done += 1
            if done % 50 == 0:
                print(f"processed {done}/{len(items)}", flush=True)

    with open(os.path.join(OUT, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"items": items, "undated": scan_errors[:50]}, f, ensure_ascii=False)

    # 按天：连拍聚类去重 + 排序，取 top 10
    by_date = {}
    for it in items:
        if it.get("thumbFail"):
            # 仍然保留，但排后面
            it.setdefault("score", -9)
        by_date.setdefault(it["date"], []).append(it)

    daily = {}
    for dk, lst in by_date.items():
        lst.sort(key=lambda x: x.get("score", -9), reverse=True)
        kept = []
        clusters = []  # [hash,...]
        for it in lst:
            h = int(it.get("hash", "0"))
            if h:
                dup = False
                for ch in clusters:
                    if hamming(h, ch) <= 6:
                        dup = True
                        break
                if not dup:
                    clusters.append(h)
                    kept.append(it)
            else:
                kept.append(it)
            if len(kept) >= 10:
                break
        # 时间排序便于展示
        kept.sort(key=lambda x: (x.get("time", ""), x["id"]))
        daily[dk] = [x["id"] for x in kept]

    with open(os.path.join(OUT, "daily_top.json"), "w", encoding="utf-8") as f:
        json.dump(daily, f, ensure_ascii=False, indent=0)

    ok = sum(1 for i in items if not i.get("thumbFail"))
    print(f"DONE items={len(items)} thumbs_ok={ok} days={len(daily)}", flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception:
        traceback.print_exc()
        raise
