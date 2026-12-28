"""Original soundtrack for the trailer, synthesised from scratch and cut to the same grid as the picture (120 BPM). python film/music.py out.wav [ui dir, for the real clicks]"""
import json, os, sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
from scipy.io import wavfile
SR, LEN = 48000, 73.0
N = int(SR * LEN)
rng = np.random.default_rng(20)
dry, wet = np.zeros((N, 2)), np.zeros((N, 2))
duck = np.ones(N)
T = lambda d: np.arange(int(SR * d)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def put(sig, at, gain=1.0, pan=0.0, send=0.0):
    i = int(at * SR)
    if i < 0: sig, i = sig[-i:], 0
    sig = sig[: N - i]
    st = sig if sig.ndim == 2 else np.stack([sig * np.cos((pan + 1) * np.pi / 4), sig * np.sin((pan + 1) * np.pi / 4)], 1) * 1.2
    dry[i:i + len(st)] += st * gain
    wet[i:i + len(st)] += st * gain * send

def filt(x, f, kind='low', order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x, axis=0)
def sweep(x, f0, f1, res=0.6):
    """state variable low-pass whose cut-off glides"""
    f = 2 * np.sin(np.pi * np.minimum(np.geomspace(f0, f1, len(x)), 11000) / SR / 2)
    lo = bd = 0.0; out = np.empty(len(x))
    for i in range(len(x)):
        for _ in range(2):
            lo += f[i] * bd; bd += f[i] * (x[i] - lo - (1 - res) * 1.6 * bd)
        out[i] = lo
    return out
def env(d, a, r):
    t = T(d); return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, (d - t) / r))
def saw(f, d, voices=5, spread=0.006):
    t = T(d); return sum(2 * ((t * f * (1 + spread * (v / (voices - 1) * 2 - 1)) + rng.random()) % 1) - 1 for v in range(voices)) / voices

# ---- instruments
def kick(at, g=1.0):
    t = T(0.45); f = 46 + 130 * np.exp(-t * 34)
    put(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8.5) + 0.25 * np.exp(-t * 300) * rng.standard_normal(len(t)), at, 0.62 * g)
    i = int(at * SR); n = int(0.3 * SR); e = 1 - 0.62 * np.exp(-np.arange(n) / SR * 11) * g; duck[i:i + n] = np.minimum(duck[i:i + n], e[: max(0, N - i)])
def clap(at, g=1.0):
    t = T(0.32); x = filt(rng.standard_normal((len(t), 2)), [900, 7500], 'band'); e = np.exp(-t * 19) + 0.7 * np.exp(-np.abs(t - 0.012) * 240)
    put(x * e[:, None], at, 0.2 * g, send=0.55)
def hat(at, g=1.0, pan=0.3, d=0.05):
    t = T(d + 0.04); put(filt(rng.standard_normal(len(t)), 7800, 'high') * np.exp(-t / d * 3.2), at, 0.085 * g, pan)
def boom(at, g=1.0):
    t = T(3.4); f = 30 + 52 * np.exp(-t * 3.2)
    put(np.tanh(1.7 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 1.45), at, 0.62 * g)
    x = filt(rng.standard_normal((len(t), 2)), 2600) * np.exp(-t * 4.2)[:, None]; put(x, at, 0.26 * g, send=0.8)
def riser(at, d, g=1.0, f0=240, f1=9000):
    k = np.linspace(0, 1, int(SR * d)); x = sweep(rng.standard_normal(len(k)), f0, f1, 0.82) * k ** 2.2
    tone = np.sin(2 * np.pi * np.cumsum(np.geomspace(110, 880, len(k))) / SR) * k ** 3 * 0.35
    put(x * 0.5 + tone, at, 0.32 * g, send=0.5)
def whoosh(at, d=0.5, g=1.0, pan=0.0):
    """peaks exactly on the cut"""
    k = np.linspace(0, 1, int(SR * d)); e = np.where(k < 0.6, (k / 0.6) ** 2.5, ((1 - k) / 0.4) ** 1.6)
    x = filt(rng.standard_normal(len(k)), [350, 5200], 'band'); put(x * e, at - 0.6 * d, 0.3 * g, pan, 0.5)
def tick(at, g=1.0, pan=0.0, f=None):
    """small metal part coming loose"""
    t = T(0.16); f = f or rng.uniform(2100, 6200)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * q) for a, r, q in ((1, 1, 60), (0.6, 1.51, 85), (0.4, 2.73, 120)))
    x[: int(0.002 * SR)] += rng.standard_normal(int(0.002 * SR)) * 0.6
    put(x, at, 0.07 * g, pan, 0.45)
def latch(at, g=1.0):
    for dt, f in ((0, 1500), (0.045, 2300)): tick(at + dt, 3.2 * g, 0, f)
    t = T(0.1); put(np.sin(2 * np.pi * 180 * t) * np.exp(-t * 55), at, 0.35 * g)
def pluck(note, at, g=1.0, pan=0.0):
    t = T(0.9); f = hz(note); x = np.sin(2 * np.pi * f * t + 2.2 * np.exp(-t * 9) * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t * 5.5)
    for i, a in enumerate((1, 0.42, 0.2, 0.09)): put(x, at + i * 0.375, 0.13 * g * a, pan * (-1) ** i, 0.5)
def keys(note, at, g=1.0):
    t = T(4.5); f = hz(note); x = sum(np.sin(2 * np.pi * f * h * (1 + 0.0004 * h * h) * t) * np.exp(-t * (0.75 + 0.55 * h)) / h ** 1.5 for h in range(1, 8))
    put(x * np.minimum(1, t / 0.004), at, 0.24 * g, rng.uniform(-0.2, 0.2), 0.8)
tones = np.zeros((N, 2))
def pad(notes, at, d, g=1.0, f0=500, f1=1800):
    for j, n in enumerate(notes):
        x = sweep(saw(hz(n), d), f0, f1, 0.3) * env(d, min(0.5, d / 4), min(0.6, d / 3)); i = int(at * SR); p = (j / max(1, len(notes) - 1) * 2 - 1) * 0.7; m = min(len(x), N - i)
        tones[i:i + m] += np.stack([x * np.cos((p + 1) * np.pi / 4), x * np.sin((p + 1) * np.pi / 4)], 1)[:m] * 0.1 * g
def bass(note, at, d, g=1.0):
    t = T(d); f = hz(note); x = 0.75 * np.sin(2 * np.pi * f * t) + 0.35 * filt(saw(f, d, 3, 0.004), 420); i = int(at * SR); m = min(len(x), N - i)
    tones[i:i + m] += (np.tanh(1.5 * x) * env(d, 0.008, 0.05))[:m, None] * 0.27 * g

CH = {'Am': (33, (57, 60, 64, 71)), 'F': (29, (53, 57, 60, 67)), 'C': (36, (55, 60, 64, 67)), 'G': (31, (55, 59, 62, 69)), 'Dm': (38, (53, 57, 62, 64))}
# ---- 0 to 3.5: glass in the dark
t = T(3.5); put(np.sin(2 * np.pi * 55 * t) * np.minimum(1, t / 1.0) * 0.6 + filt(saw(55, 3.5), 160) * np.linspace(0, 1, len(t)), 0, 0.26)
pad(CH['Am'][1], 0, 3.5, 0.9, 250, 2600)
for a in (0, 1, 2, 3): kick(a, 0.55); kick(a + 0.22, 0.3)
for a, n in ((0.25, 76), (1.0, 83), (2.0, 81), (3.0, 84)): keys(n, a, 0.55)
whoosh(2.0, 0.7, 0.9); riser(1.75, 1.75, 0.9)
order = ['Am', 'F', 'C', 'G']
def groove(a, z, start, full=1.0, top=0, kicks=(0, 0.75, 1.25)):
    """full: how much of the drum kit plays, top: how the melody is transposed"""
    b = a
    while b < z - 1e-6:
        root, ch = CH[order[(start + int(round((b - a) / 2))) % 4]]; d = min(2.0, z - b)
        pad(ch, b, d, 0.95, 700 + 200 * full, 1500 + 900 * full)
        for s in (0, 0.375, 0.75, 1.0, 1.375, 1.75):
            if s < d: bass(root + (12 if s in (0.75, 1.75) else 0), b + s, min(0.34, d - s), 0.7 + 0.25 * full)
        for s in kicks:
            if s < d: kick(b + s, (1.0 if s == 0 else 0.8) * (0.6 + 0.4 * full))
        if d > 1 and full > 0.5: clap(b + 1.0, full)
        for s in range(int(d * 8)):
            if full > 0.5 or s % 2 == 0: hat(b + s / 8, (1.0, 0.45, 0.75, 0.5)[s % 4] * full, 0.35 if s % 2 else -0.25, 0.09 if s % 8 == 6 else 0.04)
        for s in range(int(d * 4)): pluck((ch * 2)[(s * 3 + start) % 8] + 12 * (1 + (s % 3 == 2)) + top, b + s / 4, (0.8 if s % 2 == 0 else 0.5) * (0.7 + 0.3 * full), 0.5 if s % 2 else -0.5)
        b += 2.0
# ---- 3.5 to 18: the site opens, light beat that leaves room for the clicks
boom(3.5, 0.9); groove(3.5, 7.5, 0, 0.45); groove(7.5, 15.5, 2, 0.75)
pad(CH['G'][1], 15.5, 2.5, 1.1, 600, 4200); riser(15.5, 2.5, 1.2)
for s in np.concatenate([np.arange(15.5, 17, 0.5), np.arange(17, 17.76, 0.25)]): kick(s, 0.6)
# ---- 18 to 29: it comes apart
boom(18.0, 1.15); groove(18.0, 29.0, 0)
for i in range(178): # one for each part
    k = i / 177; tick(18.25 + 4.55 * (0.25 * k + 0.75 * k ** 0.8) + rng.uniform(-0.02, 0.02), rng.uniform(0.25, 0.9), rng.uniform(-0.9, 0.9))
# ---- 29 to 35: light and glass, half time
pad(CH['F'][1], 29.0, 3.5, 1.1, 500, 2200); pad(CH['Am'][1], 32.5, 2.5, 1.1, 2200, 900)
for a in (29, 30.5, 31, 32.5, 34): kick(a, 0.8)
for a in (30, 32, 34): clap(a, 0.5)
for i, n in enumerate((77, 81, 84, 81, 76, 84, 83, 81, 88, 83, 81, 76)): pluck(n, 29 + i * 0.5, 0.85, 0.6 * (-1) ** i)
for a in np.arange(29, 35, 0.25): hat(a, 0.5, 0.3)
bass(29, 29.0, 3.4, 0.6); bass(33, 32.5, 2.4, 0.6)
# ---- 35 to 41.5: the wheel turns, then a fall into the lens. Drums stop, everything narrows, then opens
pad(CH['Dm'][1], 35.0, 2.0, 1.0, 1800, 500)
boom(37.0, 0.75); t = T(4.5)
fall = np.sin(2 * np.pi * np.cumsum(np.geomspace(330, 41, len(t))) / SR) * env(4.5, 0.05, 0.3); put(fall, 37.0, 0.17, send=0.6)
pad(CH['F'][1], 37.0, 2.5, 1.1, 2600, 300); pad(CH['G'][1], 39.25, 2.25, 1.2, 300, 4200); riser(38.9, 2.6, 1.25)
a, gap = 35.6, 0.30
while a < 41.4: tick(a, 0.9, np.sin(a * 5) * 0.7, 1300 + 5200 * (a - 35.5) / 6); a += gap; gap = max(0.045, gap * 0.945)
# ---- 41.5 to 54: the labs, the fullest part
boom(41.5, 1.0); groove(41.5, 45.0, 1, 1.0, 0, (0, 0.5, 1.0, 1.5)); groove(45.0, 51.0, 0, 1.0, 0, (0, 0.5, 1.0, 1.5)); boom(51.0, 0.6); groove(51.0, 54.0, 1, 1.0, 12, (0, 0.5, 1.0, 1.5))
# ---- 54 to 60.5: building by hand, quiet enough to hear each piece go in
for i, c in enumerate(('Dm', 'F', 'G')): pad(CH[c][1], 54 + i * 2.2, 2.2, 1.0, 600, 1900); keys(CH[c][1][3] + 12, 54 + i * 2.2, 0.6); bass(CH[c][0], 54 + i * 2.2, 2.0, 0.6)
for a in np.arange(54, 60.5, 1.0): kick(a, 0.65); hat(a + 0.5, 0.8)
for i in range(26): pluck((74, 77, 81, 77)[i % 4] + (0, 3, 2)[min(2, int(i / 8.8))], 54 + i * 0.25, 0.45, 0.6 * (-1) ** i)
riser(59.0, 1.5, 0.8)
# ---- 60.5 to 65.5: studio and rivals
groove(60.5, 65.5, 0, 1.0)
for a, p in ((8, 0.3), (15.5, -0.3), (23, 0.3), (27, -0.4), (28, 0.4), (29, 0), (32.5, 0.3), (35, -0.3), (45, 0.3), (46.5, -0.3), (52.5, 0.3), (54, 0), (60.5, -0.3), (63.5, 0.3), (65.5, 0)): whoosh(a, 0.5, 0.75, p)
# ---- 65.5 to 69: back together
riser(65.5, 3.5, 1.2); pad(CH['F'][1], 65.5, 1.75, 1.0, 600, 2200); pad(CH['G'][1], 67.25, 1.75, 1.15, 1400, 5200)
for i in range(178): tick(65.6 + 3.25 * (i / 177) ** 0.75, rng.uniform(0.25, 0.85), rng.uniform(-0.9, 0.9))
for s in np.concatenate([np.arange(65.5, 67.5, 0.5), np.arange(67.5, 68.5, 0.25), np.arange(68.5, 68.88, 0.125)]): kick(s, 0.5 + 0.35 * (s - 65.5) / 3.5)
# ---- 69 to 73: it clicks shut
latch(68.93, 1.3); boom(69.0, 1.25); pad((57, 60, 64, 71, 76), 69.0, 4.0, 1.25, 2600, 350)
for a, n in ((69.0, 45), (69.0, 69), (69.5, 76), (70.0, 83), (70.75, 81), (71.5, 72)): keys(n, a, 0.85)
# ---- the mouse, exactly where it was pressed
def mouse(at):
    for dt, f, g in ((0, 2600, 1.0), (0.07, 3300, 0.6)):
        t = T(0.03); put((np.sin(2 * np.pi * f * t) * 0.6 + rng.standard_normal(len(t)) * 0.5) * np.exp(-t * 260), at + dt, 0.3 * g, 0.05, 0.1)
for kind, id, _, a, z in json.load(open('film/timeline.json')):
    f = f'{sys.argv[2]}/{id}.json' if len(sys.argv) > 2 else ''
    if kind == 'ui' and os.path.exists(f):
        for i, c in enumerate(json.load(open(f))['clicks']):
            if a + c < z: mouse(a + c)
            if id == '09-build' and i % 2 == 1: latch(a + c + 0.3, 1.0) # the piece reaches its seat

# ---- room and mix
t = T(2.6); ir = filt(rng.standard_normal((len(t), 2)), 5200) * np.exp(-t * 2.7)[:, None]; ir /= np.sqrt((ir ** 2).sum(0))
wet += tones * 0.35
rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in (0, 1)], 1)
mix = dry + tones * duck[:, None] + filt(rev, 160, 'high') * 0.55 * (0.4 + 0.6 * duck[:, None])
# a phone speaker plays nothing below about 150 Hz: less sub, more of the parts it can play
mix = filt(mix, 28, 'high'); mix = mix - 0.42 * filt(mix, 85, order=1) + 0.55 * filt(mix, 1500, 'high', 1)
R = ((0, .42), (2, .5), (3.45, .7), (3.5, .85), (15.5, .9), (17.95, .8), (18, 1.05), (29, 1), (29.1, .85), (35, .8), (37, .65), (40, .68), (41.45, .85), (41.5, 1.02), (54, 1.05), (54.1, .82), (60.4, .85), (60.5, 1.05), (65.5, 1), (65.6, .72), (68.9, .85), (69, 1.1))
ride = np.interp(np.arange(N) / SR, *zip(*R))
mix = np.tanh(mix * ride[:, None] * 1.15) / 1.05
fade = np.ones(N); n = int(1.1 * SR); fade[-n:] = np.linspace(1, 0, n) ** 1.5; mix *= fade[:, None]
wavfile.write(sys.argv[1], SR, (np.clip(mix / np.abs(mix).max() * 0.92, -1, 1) * 32767).astype(np.int16))
for lo, hi in ((30, 120), (120, 500), (500, 2000), (2000, 8000)): print(lo, hi, round(20 * np.log10(filt(mix, [lo, hi], 'band').std()), 1))
for a in range(0, 70, 5): print(a, 'rms dB', round(20 * np.log10(np.sqrt((mix[a * SR:(a + 5) * SR] ** 2).mean())), 1))
