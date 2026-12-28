"""Puts the recorded site into a phone-shaped card, frames 1500 to 1649. python film/card.py <site dir> <film dir>"""
import math, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
src, dst = sys.argv[1:3]
W, H, CW = 1080, 1920, 800
CH = round(CW * 693 / 390)
# where the finger goes in each room, in parts of the card
MOVES = [((0.72, 0.27), (0.30, 0.25)), ((0.30, 0.22), (0.62, 0.26)), ((0.66, 0.30), (0.38, 0.28)), ((0.35, 0.24), (0.68, 0.27)), ((0.66, 0.24), (0.36, 0.22))]
def one(i):
    im = Image.open(f'{src}/{1500 + i:05d}.jpg').convert('RGB')
    k = (i % 30) / 30
    bg = ImageEnhance.Brightness(im.resize((108, 192)).filter(ImageFilter.GaussianBlur(14)).resize((W, H), Image.BICUBIC)).enhance(0.34)
    s = 1 + 0.035 * math.exp(-k * 9)
    w, h = round(CW * s), round(CH * s)
    card = im.resize((w * 2, h * 2), Image.LANCZOS).resize((w, h), Image.LANCZOS)
    d = Image.new('L', (w * 2, h * 2), 0); ImageDraw.Draw(d).rounded_rectangle((0, 0, w * 2 - 1, h * 2 - 1), 124, fill=255); mask = d.resize((w, h), Image.LANCZOS)
    x, y = (W - w) // 2, 370 + (CH - h) // 2
    rim = Image.new('L', (W, H), 0); ImageDraw.Draw(rim).rounded_rectangle((x - 9, y - 9, x + w + 8, y + h + 8), 71, fill=255)
    bg.paste((8, 9, 11), (0, 0), rim); edge = Image.new('L', (W, H), 0); ImageDraw.Draw(edge).rounded_rectangle((x - 10, y - 10, x + w + 9, y + h + 9), 72, outline=130, width=2); bg.paste((190, 200, 212), (0, 0), edge)
    bg.paste(card, (x, y), mask)
    (ax, ay), (bx, by) = MOVES[i // 30]; e = k * k * (3 - 2 * k); fx, fy = x + w * (ax + (bx - ax) * e), y + h * (ay + (by - ay) * e)
    dot = Image.new('L', (240, 240), 0); q = ImageDraw.Draw(dot); a = min(1, k * 8, (1 - k) * 8); q.ellipse((40, 40, 200, 200), fill=int(95 * a), outline=int(235 * a), width=6)
    bg.paste((255, 255, 255), (round(fx) - 60, round(fy) - 60), dot.resize((120, 120), Image.LANCZOS))
    bg.save(f'{dst}/{1500 + i:05d}.jpg', quality=96, subsampling=0)
with ThreadPoolExecutor(6) as ex: list(ex.map(one, range(150)))
