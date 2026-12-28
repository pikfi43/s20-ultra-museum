"""Lays the whole film out as frames: the site in a browser window with a cursor, the camera shots as they are.
python film/window.py <ui dir> <film dir> <out dir> [every nth frame]"""
import json, math, os, shutil, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
W, H, FPS, CW, CH, BAR = 1080, 1920, 60, 1280, 1000, 46  # window size in the site's own pixels
UI, FILM, OUT = sys.argv[1:4]
NTH = int(sys.argv[4]) if len(sys.argv) > 4 else 1
FONT = 'C:/Windows/Fonts/segoeui.ttf'

def smooth(a, sigma=13):
    k = np.exp(-0.5 * (np.arange(-45, 46) / sigma) ** 2); k /= k.sum()
    return np.convolve(np.pad(a, 45, mode='edge'), k, 'valid')
def cursor():
    z = 8; p = [(0, 0), (0, 17), (3.9, 13.4), (6.5, 19.4), (9.2, 18.2), (6.7, 12.4), (12, 12.4)]
    im = Image.new('RGBA', (16 * z + 32, 23 * z + 32)); d = ImageDraw.Draw(im); q = [(x * z + 16, y * z + 16) for x, y in p]
    d.line(q + [q[0], q[1]], fill=(255, 255, 255, 255), width=20, joint='curve'); d.polygon(q, fill=(12, 13, 15, 255)); return im
CUR = cursor()

def segment(id):
    j = json.load(open(f'{UI}/{id}.json')); a = np.array(j['log'], float)
    return a, j['clicks'], smooth(a[:, 3]), smooth(a[:, 4])
def draw(job):
    kind, id, src, a, i, n = job
    dst = f'{OUT}/{n:05d}.jpg'
    if kind == 'cine' and os.path.exists(dst): return
    if kind == 'cine': shutil.copyfile(f'{FILM}/{round(src * FPS) + i:05d}.jpg', dst); return
    global SEG
    if id not in globals().setdefault('SEG', {}): SEG[id] = segment(id)
    log, clicks, S, X = SEG[id]; i = min(i, len(log) - 1); s, x = S[i], X[i]
    shot = Image.open(f'{UI}/{id}/{max(i, 1):04d}.jpg')  # nothing is drawn yet in a scene's very first frame
    shot = shot.convert('RGB'); m = shot.width / CW
    w, h, bar = CW * s, CH * s, BAR * s
    left = W / 2 - x * s; left = (W - w) / 2 if w < W - 40 else min(28, max(W - 28 - w, left)); top = 330 + (1500 - h - bar) / 2
    bg = ImageEnhance.Brightness(shot.resize((96, 170)).filter(ImageFilter.GaussianBlur(16)).resize((W, H), Image.BICUBIC)).enhance(0.36)
    # window: shadow, body with round corners, title bar, page
    Z = 2; L, T = round(left), round(top); R, B = round(left + w), round(top + h + bar); r = round(15 * s)
    sh = Image.new('L', (W // 4, H // 4)); ImageDraw.Draw(sh).rounded_rectangle((L // 4 - 4, T // 4 + 4, R // 4 + 4, B // 4 + 12), r // 4, fill=170)
    bg.paste((0, 0, 0), (0, 0), sh.filter(ImageFilter.GaussianBlur(9)).resize((W, H), Image.BICUBIC))
    x0, x1 = max(0, L), min(W, R); body = Image.new('RGB', (x1 - x0, B - T), (32, 34, 38)); d = ImageDraw.Draw(body)
    for q, c in enumerate(((255, 95, 87), (254, 188, 46), (40, 200, 64))): cx, cy, cr = max(L, 0) - x0 + (24 + 21 * q) * s, bar / 2, 6.5 * s; d.ellipse((cx - cr, cy - cr, cx + cr, cy + cr), fill=c)
    ax0, ax1 = max(L, 0) + 100 * s - x0, min(R - 60 * s, W - 60) - x0
    d.rounded_rectangle((ax0, 8 * s, ax1, bar - 8 * s), 9 * s, fill=(52, 55, 61)); d.text(((ax0 + ax1) / 2, bar / 2), 'Galaxy S20 Ultra, 3D в браузере', font=ImageFont.truetype(FONT, 17 * s), fill=(222, 226, 232), anchor='mm')
    ph = B - T - round(bar); box = [(x0 - left) / s * m, 0, (x1 - left) / s * m, CH * m]; box[0] = max(0, box[0]); box[2] = min(shot.width, box[2])
    body.paste(shot.resize((x1 - x0, ph), Image.LANCZOS, box=box), (0, round(bar)))
    k = Image.new('L', (body.width * Z, body.height * Z)); ImageDraw.Draw(k).rounded_rectangle(((L - x0) * Z, 0, (R - x0) * Z - 1, body.height * Z - 1), r * Z, fill=255); bg.paste(body, (x0, T), k.resize(body.size, Image.LANCZOS))
    # the hand
    cx, cy = left + log[i, 0] * s, top + bar + log[i, 1] * s; t = i / FPS
    for c in clicks:
        q = (t - c) / 0.42
        if 0 <= q < 1:
            rr = 16 + 62 * (1 - (1 - q) ** 3); g = Image.new('L', (360, 360)); ImageDraw.Draw(g).ellipse((180 - rr * 2, 180 - rr * 2, 180 + rr * 2, 180 + rr * 2), fill=int(80 * (1 - q)), outline=int(255 * (1 - q)), width=9)
            bg.paste((96, 170, 255), (round(cx) - 90, round(cy) - 90), g.resize((180, 180), Image.LANCZOS))
    size = (2.15 if log[i, 2] else 2.45) * (0.75 + 0.25 * s); c = CUR.resize((round(CUR.width * size / 8), round(CUR.height * size / 8)), Image.LANCZOS); o = 16 * size / 8
    s2 = Image.new('RGBA', c.size, (0, 0, 0, 0)); s2.putalpha(c.getchannel('A').filter(ImageFilter.GaussianBlur(4)).point(lambda v: v * 0.45))
    bg.paste(s2, (round(cx - o) + 3, round(cy - o) + 5), s2); bg.paste(c, (round(cx - o), round(cy - o)), c)
    bg.save(dst, quality=95, subsampling=0)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); jobs = []
    for kind, id, src, a, z in json.load(open('film/timeline.json')):
        if kind == 'ui' and not os.path.exists(f'{UI}/{id}.json'): print('waiting for', id); continue
        jobs += [(kind, id, src, a, i, round(a * FPS) + i) for i in range(round((z - a) * FPS)) if i % NTH == 0]
    with ProcessPoolExecutor(5) as ex: list(ex.map(draw, jobs, chunksize=16))
    print(len(jobs), 'frames')
