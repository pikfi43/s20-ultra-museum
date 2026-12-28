"""Finds single frames that do not belong: far from both neighbours while those agree. python film/glitch.py <frames dir>"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
def small(n): im = Image.open(f'{sys.argv[1]}/{n:05d}.jpg'); im.draft('L', (270, 480)); return np.asarray(im.convert('L').resize((90, 160), Image.BOX)).astype(np.float32)
with ThreadPoolExecutor(8) as ex: a = np.stack(list(ex.map(small, range(4380))))
d1 = np.abs(a[1:-1] - a[:-2]).mean((1, 2)); d2 = np.abs(a[1:-1] - a[2:]).mean((1, 2)); over = np.abs(a[2:] - a[:-2]).mean((1, 2))
bad = [i + 1 for i in np.where((np.minimum(d1, d2) > 2.5) & (over < 0.6 * np.minimum(d1, d2)))[0]]
cuts = {round(z * 60) for *_, z in json.load(open('film/timeline.json'))}; step = np.abs(np.diff(a, axis=0)).mean((1, 2)); jumps = [int(i) + 1 for i in np.where(step > 14)[0] if int(i) + 1 not in cuts]
print('lonely frames:', bad[:30], 'jumps away from cuts:', jumps[:30])
