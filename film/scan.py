"""Finds torn frames: a jump in brightness along one straight row across the whole width. python film/scan.py <film dir>"""
import sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
def look(n):
    a = np.asarray(Image.open(f'{sys.argv[1]}/{n:05d}.jpg').convert('L'))[:, ::4].astype(float)
    d = a[1:] - a[:-1]; m = np.median(d, 1); same = np.mean(np.sign(d) == np.sign(m)[:, None], 1)
    i = int(np.argmax(np.abs(m) * same)); return n, i, m[i], same[i]
with ThreadPoolExecutor(6) as ex: hits = [h for h in ex.map(look, range(2100)) if abs(h[2]) > 4 and h[3] > 0.8 and not 1500 <= h[0] < 1650 and not 810 <= h[0] < 1080]
print(len(hits), 'suspect frames'); print(' '.join(f'{n}@{i}:{m:.0f}' for n, i, m, s in hits)[:1500])
