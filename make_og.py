#!/usr/bin/env python3
"""크리스마스 특별 타로 웹앱 — OG 공유 이미지(1200x630) 및 정사각 썸네일(630x630) 생성

배경: assets/og-bg.jpg (에메랄드·버건디 홀리데이 프레임, AI 생성 원본)
텍스트·장식: Pillow + Noto Serif/Sans CJK KR
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, os

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, "assets")
BG = os.path.join(OUT, "og-bg.jpg")
W, H = 1200, 630

SERIF = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf"
SANS = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"

GOLD = (226, 184, 98)
GOLD_B = (247, 224, 166)
CREAM = (251, 243, 223)
MUTED = (206, 200, 182)
DEEP = (43, 5, 11)


def star4(d, cx, cy, r, color, width=2):
    pts = []
    for i in range(8):
        ang = math.pi / 4 * i - math.pi / 2
        rad = r if i % 2 == 0 else r * 0.32
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    d.polygon(pts, outline=color, width=width)


def spaced_text(d, xy, text, font, fill, tracking=0, anchor="la"):
    """글자 사이를 조금 띄운 텍스트. anchor: la(왼쪽), ma(가운데)"""
    widths = [d.textlength(ch, font=font) for ch in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x, y = xy
    if anchor == "ma":
        x -= total / 2
    for ch, w in zip(text, widths):
        d.text((x, y), ch, font=font, fill=fill)
        x += w + tracking
    return total


def shadow_text(base, d, xy, text, font, fill, anchor="ma", blur=8, offset=(0, 4), shadow=(0, 0, 0, 190)):
    """부드러운 그림자 위에 텍스트를 그린다."""
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    x, y = xy
    if anchor == "ma":
        x -= d.textlength(text, font=font) / 2
    ld.text((x + offset[0], y + offset[1]), text, font=font, fill=shadow)
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(layer)
    d.text((xy[0] - (d.textlength(text, font=font) / 2 if anchor == "ma" else 0), xy[1]), text, font=font, fill=fill)


def center_vignette(img, cx, cy, rx, ry, alpha=150, blur=90):
    v = Image.new("L", img.size, 0)
    vd = ImageDraw.Draw(v)
    vd.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=alpha)
    v = v.filter(ImageFilter.GaussianBlur(blur))
    dark = Image.new("RGBA", img.size, (30, 3, 8, 255))
    dark.putalpha(v)
    img.alpha_composite(dark)


def main():
    base = Image.open(BG).convert("RGBA")
    if base.size != (W, H):
        base = base.resize((W, H), Image.LANCZOS)
    # 가운데 텍스트 가독성을 위한 어두운 비네트
    center_vignette(base, W // 2, 300, 430, 205, alpha=140, blur=80)
    d = ImageDraw.Draw(base)

    # 상단 라벨
    f_small = ImageFont.truetype(SANS, 21)
    spaced_text(d, (W / 2, 74), "MERRY CHRISTMAS  ·  2027 NEW YEAR TAROT", f_small, GOLD + (245,), tracking=4, anchor="ma")

    # 메인 타이틀 (크림색 세리프)
    f_title = ImageFont.truetype(SERIF, 88)
    shadow_text(base, d, (W / 2, 112), "크리스마스 특별 타로", f_title, CREAM + (255,), anchor="ma", blur=10, offset=(0, 5))

    # 서브 타이틀 (골드)
    f_subtitle = ImageFont.truetype(SERIF, 52)
    shadow_text(base, d, (W / 2, 232), "2027 신년 운세 & 띠별 운세", f_subtitle, GOLD_B + (255,), anchor="ma", blur=8, offset=(0, 4))

    # 별 장식 구분선
    cy = 322
    d.line([W / 2 - 210, cy, W / 2 - 40, cy], fill=GOLD + (140,), width=1)
    d.line([W / 2 + 40, cy, W / 2 + 210, cy], fill=GOLD + (140,), width=1)
    star4(d, W / 2, cy, 15, GOLD + (240,), 2)
    d.ellipse([W / 2 - 26, cy - 2, W / 2 - 22, cy + 2], fill=(190, 45, 62, 255))
    d.ellipse([W / 2 + 22, cy - 2, W / 2 + 26, cy + 2], fill=(190, 45, 62, 255))

    # 설명 문구
    f_sub = ImageFont.truetype(SANS, 27)
    sub = "78장 풀 덱에서 마음이 가는 한 장을 뽑는 홀리데이 무료 타로"
    shadow_text(base, d, (W / 2, 352), sub, f_sub, (228, 222, 205, 255), anchor="ma", blur=6, offset=(0, 3))

    # 하단 URL 알약
    f_url = ImageFont.truetype(SANS, 25)
    url = "posisth-star.github.io/tarot-2027"
    uw = d.textlength(url, font=f_url)
    pw, ph = uw + 64, 58
    x0, y0 = (W - pw) / 2, 498
    d.rounded_rectangle([x0, y0, x0 + pw, y0 + ph], radius=29, fill=(66, 7, 17, 215), outline=GOLD + (190,), width=2)
    d.text((x0 + 32, y0 + 13), url, font=f_url, fill=GOLD_B + (255,))

    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "og.png")
    base.convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(path, "PNG", optimize=True)
    print("saved", path, base.size, os.path.getsize(path) // 1024, "KB")

    # 정사각 썸네일 (630x630): 배경 가운데를 정사각으로 잘라 별도 문구 배치
    sq = Image.open(BG).convert("RGBA")
    if sq.size != (W, H):
        sq = sq.resize((W, H), Image.LANCZOS)
    sq = sq.crop((W // 2 - 315, 0, W // 2 + 315, H))
    center_vignette(sq, 315, 315, 270, 235, alpha=160, blur=70)
    sd = ImageDraw.Draw(sq)
    f_sq_small = ImageFont.truetype(SANS, 17)
    spaced_text(sd, (315, 168), "MERRY CHRISTMAS · 2027", f_sq_small, GOLD + (245,), tracking=3, anchor="ma")
    f_sq_title = ImageFont.truetype(SERIF, 62)
    shadow_text(sq, sd, (315, 204), "크리스마스", f_sq_title, CREAM + (255,), anchor="ma", blur=8, offset=(0, 4))
    shadow_text(sq, sd, (315, 280), "특별 타로", f_sq_title, GOLD_B + (255,), anchor="ma", blur=8, offset=(0, 4))
    sd.line([315 - 120, 378, 315 - 24, 378], fill=GOLD + (140,), width=1)
    sd.line([315 + 24, 378, 315 + 120, 378], fill=GOLD + (140,), width=1)
    star4(sd, 315, 378, 12, GOLD + (240,), 2)
    f_sq_sub = ImageFont.truetype(SANS, 23)
    shadow_text(sq, sd, (315, 408), "2027 신년 운세 & 띠별 운세", f_sq_sub, (232, 226, 210, 255), anchor="ma", blur=6, offset=(0, 3))
    sq.convert("RGB").quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(os.path.join(OUT, "share-thumb.png"), "PNG", optimize=True)
    print("saved share-thumb.png", sq.size, os.path.getsize(os.path.join(OUT, "share-thumb.png")) // 1024, "KB")


if __name__ == "__main__":
    main()
