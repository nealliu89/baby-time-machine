# -*- coding: utf-8 -*-
"""把每日 top 候选拼成带标签的选片联系表。"""
import os, json, math
from PIL import Image, ImageDraw, ImageFont

from paths import CURATION_DIR

OUT = str(CURATION_DIR)
THUMB = os.path.join(OUT, "thumbs")
SHEET_DIR = os.path.join(OUT, "sheets")
os.makedirs(SHEET_DIR, exist_ok=True)

with open(os.path.join(OUT, "index.json"), "r", encoding="utf-8") as f:
    items = json.load(f)["items"]
by_id = {it["id"]: it for it in items}
with open(os.path.join(OUT, "daily_top.json"), "r", encoding="utf-8") as f:
    daily = json.load(f)

def load_font(size, bold=False):
    candidates = [
        r"C:\Windows\Fonts\segoeui.ttf" if not bold else r"C:\Windows\Fonts\segoeuib.ttf",
        r"C:\Windows\Fonts\arial.ttf" if not bold else r"C:\Windows\Fonts\arialbd.ttf",
        "/System/Library/Fonts/Supplemental/Arial.ttf" if not bold else "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf" if not bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]
    for font_path in candidates:
        if os.path.exists(font_path):
            try:
                return ImageFont.truetype(font_path, size)
            except OSError:
                pass
    return ImageFont.load_default()


f_title = load_font(30, True)
f_lab = load_font(19, True)
f_small = load_font(15, False)

COLS = 5
PER_PAGE = 6
CELL_W, CELL_H = 272, 272
LAB_H = 40
ROW_H = CELL_H + LAB_H + 10
PAD = 14
TITLE_H = 52

dates = sorted(daily.keys())
manifest = {}

def fit(im, box_w, box_h):
    im = im.convert("RGB")
    w, h = im.size
    s = min(box_w / w, box_h / h)
    nw, nh = max(1, int(w * s)), max(1, int(h * s))
    return im.resize((nw, nh), Image.LANCZOS)

pages = math.ceil(len(dates) / PER_PAGE)
for p in range(pages):
    chunk = dates[p * PER_PAGE:(p + 1) * PER_PAGE]
    W = PAD * 2 + COLS * CELL_W + (COLS - 1) * 8
    H = TITLE_H + PAD + len(chunk) * ROW_H + PAD
    canvas = Image.new("RGB", (W, H), (24, 24, 28))
    d = ImageDraw.Draw(canvas)
    d.text((PAD, 10), f"Page {p+1}/{pages}   {chunk[0]} ~ {chunk[-1]}",
           font=f_title, fill=(255, 255, 255))
    page_map = {}
    for r, dk in enumerate(chunk):
        y0 = TITLE_H + PAD + r * ROW_H
        ids = daily[dk]
        cands = sorted((by_id[i] for i in ids if i in by_id),
                       key=lambda x: x.get("score", -9), reverse=True)[:COLS]
        page_map[dk] = []
        x0 = PAD
        # 日期角标
        d.rounded_rectangle([x0 + 4, y0 + 4, x0 + 118, y0 + 30],
                            radius=6, fill=(0, 0, 0))
        d.text((x0 + 10, y0 + 6), dk[5:], font=f_lab, fill=(255, 214, 90))
        for c in range(COLS):
            x0 = PAD + c * (CELL_W + 8)
            d.rectangle([x0, y0, x0 + CELL_W, y0 + CELL_H + LAB_H],
                        fill=(38, 38, 44), outline=(70, 70, 80))
            if c >= len(cands):
                continue
            it = cands[c]
            tp = os.path.join(THUMB, it["id"] + ".jpg")
            try:
                tim = Image.open(tp)
                tim = fit(tim, CELL_W - 8, CELL_H - 8)
                px = x0 + (CELL_W - tim.width) // 2
                py = y0 + 4 + (CELL_H - 8 - tim.height) // 2
                canvas.paste(tim, (px, py))
            except Exception as e:
                d.text((x0 + 8, y0 + 40), "NO IMG", font=f_lab, fill=(255, 120, 120))
            kind = "V" if it["type"] == "video" else "P"
            label = f"#{c+1} {kind} {it.get('score',0):.1f} {it['id']}"
            d.rectangle([x0, y0 + CELL_H, x0 + CELL_W, y0 + CELL_H + LAB_H],
                        fill=(12, 12, 16))
            d.text((x0 + 6, y0 + CELL_H + 3), label, font=f_lab,
                   fill=(120, 220, 160) if kind == "V" else (210, 210, 220))
            d.text((x0 + 6, y0 + CELL_H + 23),
                   f"{it.get('w','?')}x{it.get('h','?')} b{it.get('bright',0):.0f}",
                   font=f_small, fill=(140, 140, 150))
            page_map[dk].append({"rank": c + 1, "id": it["id"], "rel": it["rel"],
                                 "type": it["type"], "score": it.get("score")})
    name = f"page_{p+1:03d}_{chunk[0]}_{chunk[-1]}.jpg"
    canvas.save(os.path.join(SHEET_DIR, name), quality=88)
    manifest[name] = page_map
    print(name, len(chunk), "days")

with open(os.path.join(OUT, "sheets_manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=1)
print("pages:", pages)
