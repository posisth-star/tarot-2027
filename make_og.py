#!/usr/bin/env python3
"""2027 신년 타로 웹앱 — OG 공유 이미지(1200x630) 및 파비콘용 PNG 생성"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random, math, os

W, H = 1200, 630
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")

SERIF = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf"
SANS = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"

GOLD = (217, 180, 94)
GOLD_B = (242, 217, 153)
CREAM = (244, 236, 217)
MUTED = (168, 166, 143)
DEEP = (8, 13, 32)
NAVY = (18, 26, 60)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient_bg():
    img = Image.new("RGB", (W, H), DEEP)
    px = img.load()
    for y in range(H):
        for x in range(W):
            pass
    # faster: build vertical gradient then radial overlay
    grad = Image.new("RGB", (1, H))
    gp = grad.load()
    for y in range(H):
        t = y / (H - 1)
        gp[0, y] = lerp((28, 37, 82), (6, 10, 26), t ** 0.75)
    img = grad.resize((W, H))
    # radial glow top-center
    glow = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glow)
    gd.ellipse([W // 2 - 520, -420, W // 2 + 520, 380], fill=110)
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    warm = Image.new("RGB", (W, H), (60, 52, 30))
    img = Image.composite(Image.blend(img, warm, 0.55), img, glow)
    return img


def draw_stars(d):
    random.seed(2027)
    for _ in range(210):
        x = random.uniform(0, W)
        y = random.uniform(0, H)
        r = random.choice([0.8, 1.0, 1.2, 1.6, 2.0])
        a = random.randint(40, 190)
        col = GOLD_B if random.random() < 0.25 else (230, 232, 245)
        d.ellipse([x - r, y - r, x + r, y + r], fill=col + (a,))


def star4(d, cx, cy, r, color, width=3):
    pts = []
    for i in range(8):
        ang = math.pi / 4 * i - math.pi / 2
        rad = r if i % 2 == 0 else r * 0.34
        pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
    d.polygon(pts, outline=color, width=width)


def main():
    img = gradient_bg().convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")
    draw_stars(d)

    # thin gold hairline frame
    d.rectangle([38, 30, W - 38, H - 30], outline=GOLD + (70,), width=1)

    # top label
    f_small = ImageFont.truetype(SANS, 22)
    label = "2 0 2 7   J E O N G M I - N Y E O N   ·   F R E E"
    tw = d.textlength(label, font=f_small)
    d.text(((W - tw) / 2, 62), label, font=f_small, fill=GOLD + (235,))

    # main title
    f_title = ImageFont.truetype(SERIF, 96)
    t1 = "2027 신년 타로"
    tw1 = d.textlength(t1, font=f_title)
    d.text(((W - tw1) / 2, 118), t1, font=f_title, fill=CREAM)
    t2 = "& 띠별 운세"
    tw2 = d.textlength(t2, font=f_title)
    d.text(((W - tw2) / 2, 228), t2, font=f_title, fill=GOLD_B)

    # divider with star
    cy = 396
    d.line([W / 2 - 210, cy, W / 2 - 44, cy], fill=GOLD + (110,), width=1)
    d.line([W / 2 + 44, cy, W / 2 + 210, cy], fill=GOLD + (110,), width=1)
    star4(d, W / 2, cy, 17, GOLD + (230,), 2)

    # subtitle
    f_sub = ImageFont.truetype(SANS, 30)
    sub = "22장의 카드 중 3장을 뽑아 보는 신년 타로 · 12띠 무료 운세"
    sw = d.textlength(sub, font=f_sub)
    d.text(((W - sw) / 2, 430), sub, font=f_sub, fill=(214, 208, 190))

    # bottom url pill
    f_url = ImageFont.truetype(SANS, 25)
    url = "posisth-star.github.io/tarot-2027"
    uw = d.textlength(url, font=f_url)
    pw, ph = uw + 58, 58
    x0, y0 = (W - pw) / 2, 508
    d.rounded_rectangle([x0, y0, x0 + pw, y0 + ph], radius=29, fill=(20, 26, 58, 140), outline=GOLD + (165,), width=1)
    d.text((x0 + 29, y0 + 13), url, font=f_url, fill=GOLD_B)

    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, "og.png")
    img.convert("RGB").save(path, "PNG", optimize=True)
    print("saved", path, img.size, os.path.getsize(path) // 1024, "KB")

    # small square icon (apple-touch)
    icon = img.crop((W // 2 - 315, 0, W // 2 + 315, H)).convert("RGB")
    icon.save(os.path.join(OUT, "share-thumb.png"), "PNG", optimize=True)
    print("saved share-thumb.png")


if __name__ == "__main__":
    main()
