"""Every texture is drawn here. No photographs or third-party artwork are used."""
import os
import random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import layout as L

OUT = os.path.join(os.path.dirname(__file__), "out", "tex")
ATLAS = {}


def font(size, bold=True, mono=False):
    for n in (["consolab.ttf"] if mono else ["bahnschrift.ttf"]) + ["arialbd.ttf" if bold else "arial.ttf", "DejaVuSans-Bold.ttf"]:
        try:
            return ImageFont.truetype(n, size)
        except OSError:
            pass
    return ImageFont.load_default(size)


def p(n):
    return os.path.join(OUT, n + ".png").replace("\\", "/")


def fit(d, text, w, h, mono=False):
    s = int(h)
    while s > 6:
        f = font(s, mono=mono)
        b = d.textbbox((0, 0), text, font=f)
        if b[2] - b[0] <= w and b[3] - b[1] <= h:
            return f
        s -= 1 + s // 20
    return font(6, mono=mono)


def chips():
    """Laser-etched package tops, one cell per chip."""
    S, C, G = 2048, 6, 6
    cell = S // C
    im = Image.new("RGB", (S, S), (30, 32, 35))
    d = ImageDraw.Draw(im)
    R = random.Random(3)
    items = list(L.CHIPS.items()) + [("exynos-990", (0, 0, 10.74, 8.55, .3, -1, ["SAMSUNG", "Exynos 990", "S5E9830"]))]
    silver = {"wifi-bt", "fem-murata", "afem-9130", "fem-qm78078", "pam-452", "sky77365"}
    for i, (cid, (_, _, w, h, _, _, lines)) in enumerate(items):
        cx, cy = i % C * cell, i // C * cell
        k = (cell - 2 * G) / max(w, h)
        W, H = int(w * k), int(h * k)
        base = (150, 150, 146) if cid in silver else ((66, 72, 82) if cid == "exynos-990" else (33, 35, 39))
        ink = (74, 74, 72) if cid in silver else ((205, 212, 222) if cid == "exynos-990" else (142, 146, 150))
        d.rectangle((cx, cy, cx + W + 2 * G, cy + H + 2 * G), fill=base)
        x0, y0 = cx + G, cy + G
        for _ in range(int(W * H / 16)):
            v = R.randint(-5, 5)
            d.point((x0 + R.randrange(W), y0 + R.randrange(H)), fill=tuple(max(0, c + v) for c in base))
        n = len(lines)
        qr = W > 200 and H > 200 and cid != "exynos-990"
        for j, t in enumerate(lines):
            hh = H * .62 / n
            f = fit(d, t, W * .76, hh * .74, mono=False)
            d.text((x0 + W * .1, y0 + H * .2 + j * hh), t, font=f, fill=ink)
        d.ellipse((x0 + W * .07, y0 + H * .06, x0 + W * .07 + W * .05, y0 + H * .06 + W * .05), fill=ink)
        if qr:
            q = int(W * .15) // 9
            for a in range(9):
                for b in range(9):
                    if R.random() < .5:
                        d.rectangle((x0 + W * .78 + a * q, y0 + H * .07 + b * q, x0 + W * .78 + a * q + q - 1, y0 + H * .07 + b * q + q - 1), fill=ink)
        ATLAS[cid] = (x0 / S, 1 - (y0 + H) / S, (x0 + W) / S, 1 - y0 / S)
    im.save(p("chips"))


def pcb(name, poly, chips, seed, size, mask=(22, 78, 96), extra=()):
    """Solder mask with routed copper, stitching vias, pads and silkscreen. Also writes a roughness/metal map."""
    xs, ys = [q[0] for q in poly], [q[1] for q in poly]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    k = size / max(x1 - x0, y1 - y0)
    W, H = int((x1 - x0) * k), int((y1 - y0) * k)
    X = lambda x: (x - x0) * k
    Y = lambda y: (y1 - y) * k
    R = random.Random(seed)
    im = Image.new("RGB", (W, H), mask)
    orm = Image.new("RGB", (W, H), (255, 105, 40))
    d, o = ImageDraw.Draw(im), ImageDraw.Draw(orm)
    lite = tuple(int(c * 1.22 + 6) for c in mask)
    dark = tuple(int(c * .72) for c in mask)
    gold, gm = (214, 170, 92), (255, 70, 250)
    for _ in range(16):  # copper pours
        a, b = R.uniform(0, W), R.uniform(0, H)
        d.rectangle((a, b, a + R.uniform(40, 220), b + R.uniform(40, 200)), fill=R.choice([dark, tuple(int(c * 1.08) for c in mask)]))
    for _ in range(int(W * H / 5200)):  # 45-degree routing in small buses
        a, b = R.uniform(0, W), R.uniform(0, H)
        dx, dy = R.choice([(1, 0), (0, 1), (-1, 0), (0, -1)])
        l1, l2, l3 = R.uniform(15, 110), R.uniform(6, 34), R.uniform(15, 90)
        s = R.choice([-1, 1])
        for t in range(R.choice([1, 1, 2, 4])):
            ox, oy = (0, t * 6) if dx else (t * 6, 0)
            p0 = (a + ox, b + oy)
            p1 = (p0[0] + dx * l1, p0[1] + dy * l1)
            p2 = (p1[0] + (dx or s) * l2, p1[1] + (dy or s) * l2)
            p3 = (p2[0] + dx * l3, p2[1] + dy * l3)
            d.line((p0, p1, p2, p3), fill=lite, width=2)
    for _ in range(int(W * H / 2600)):
        a, b, r = R.uniform(0, W), R.uniform(0, H), R.choice([1.5, 2, 2.5])
        d.ellipse((a - r, b - r, a + r, b + r), fill=gold)
        o.ellipse((a - r, b - r, a + r, b + r), fill=gm)
    pts = [(X(a), Y(b)) for a, b in poly]
    d.line(pts + pts[:1], fill=gold, width=max(4, int(k * .3)))   # ground stitching along the edge
    o.line(pts + pts[:1], fill=gm, width=max(4, int(k * .3)))
    for i in range(len(pts)):
        a, b = pts[i - 1], pts[i]
        ln = max(1, ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** .5)
        ux, uy = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
        for j in range(int(ln / (k * .55))):
            q = j * k * .55
            for off in (.55, 1.05):
                cx, cy = a[0] + ux * q + uy * k * off * -1, a[1] + uy * q + ux * k * off
                r = k * .13
                d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(206, 214, 210))
    f = font(max(9, int(k * .85)))
    for cid in chips:
        cx, cy, w, h = L.CHIPS[cid][:4]
        m = .35
        d.rectangle((X(cx - w / 2 - m), Y(cy + h / 2 + m), X(cx + w / 2 + m), Y(cy - h / 2 - m)), outline=(222, 230, 228), width=2)
        d.text((X(cx - w / 2), Y(cy + h / 2 + 1.5)), "U%d" % R.randint(100, 9999), font=f, fill=(222, 230, 228))
    for (x, y, t) in extra:
        d.text((X(x), Y(y)), t, font=f, fill=(222, 230, 228))
    im.save(p(name)); orm.save(p(name + "_orm"))


def battery():
    W, H = 1024, 1097
    im = Image.new("RGB", (W, H), (196, 200, 204))
    d = ImageDraw.Draw(im)
    ink = (28, 30, 34)
    d.rectangle((0, 0, W, 34), fill=(120, 116, 106)); d.rectangle((0, H - 34, W, H), fill=(120, 116, 106))
    d.text((120, 96), "2020. 01. 14", font=font(40, mono=True), fill=ink)
    d.text((120, 142), "AA1N114XS/--B K", font=font(40, mono=True), fill=ink)
    d.text((120, 222), "SAMSUNG", font=font(74), fill=ink)
    rows = ["Model: EB-BG988ABY", "Secondary Li-ion battery", "Nominal voltage: 3.86 V", "Rated capacity: 4855 mAh, 18.74 Wh",
            "Typical capacity: 5000 mAh, 19.30 Wh", "Charging voltage limit: 4.43 V", "1ICP7/64/74"]
    for i, r in enumerate(rows):
        d.text((120, 322 + i * 40), r, font=font(31, bold=False), fill=ink)
    d.rectangle((140, 660, 300, 850), outline=ink, width=9); d.line((110, 640, 330, 880), fill=ink, width=9); d.line((330, 640, 110, 880), fill=ink, width=9)
    d.rectangle((150, 890, 290, 912), fill=ink)
    for i, r in enumerate(["Li-ion", "+", "-"]):
        d.text((420, 660 + i * 70), r, font=font(58), fill=ink)
    d.ellipse((620, 660, 740, 780), outline=ink, width=8); d.text((655, 684), "5", font=font(70), fill=ink)
    d.text((120, 960), "Do not disassemble, crush, puncture, heat or burn.", font=font(30, bold=False), fill=ink)
    R = random.Random(9)
    for a in range(22):
        for b in range(22):
            if R.random() < .5 or a in (0,) or b in (21,):
                d.rectangle((800 + a * 6, 96 + b * 6, 805 + a * 6, 101 + b * 6), fill=ink)
    im.save(p("battery"))


def flex(name, w, h, marks, base=(26, 26, 28), lines=26, edge=(196, 128, 40)):
    im = Image.new("RGB", (w, h), base)
    d = ImageDraw.Draw(im)
    for i in range(lines):
        x = int(w * (i + .5) / lines)
        d.line((x, 0, x, h), fill=tuple(c + 9 for c in base), width=max(1, w // lines // 3))
    for x, y, t, s in marks:
        if t == "ARROW":
            d.polygon([(x, y - s), (x - s * .6, y), (x + s * .6, y)], fill=(235, 236, 238)); d.rectangle((x - s * .24, y, x + s * .24, y + s), fill=(235, 236, 238))
        elif t == "LABEL":
            d.rectangle((x - s * .45, y, x + s * .45, y + s * 2.6), fill=(238, 238, 240))
        else:
            d.text((x, y), t, font=font(s), fill=(228, 229, 232), anchor="mm")
    im.save(p(name))


def decal(name, w, h, parts, ink=(255, 255, 255)):
    im = Image.new("RGBA", (w, h), (*ink, 0))
    d = ImageDraw.Draw(im)
    for x, y, t, s, sp in parts:
        f = font(s)
        tw = sum(d.textlength(c, font=f) + sp for c in t) - sp
        cx = x - tw / 2
        for c in t:
            if c == "^":  # crossbar-less A
                aw = d.textlength("A", font=f); b = d.textbbox((cx, y), "A", font=f, anchor="lm")
                st = s * .13
                d.line((b[0] + st / 2, b[3], (b[0] + b[2]) / 2, b[1], b[2] - st / 2, b[3]), fill=(*ink, 255), width=int(st), joint="curve")
                cx += aw + sp
                continue
            d.text((cx, y), c, font=f, fill=(*ink, 255), anchor="lm")
            cx += d.textlength(c, font=f) + sp
    im.save(p(name))


def sensor(name, n, cols, base):
    """Colour filter array macro texture (n x n sites, block = pixels per colour cell)."""
    im = Image.new("RGB", (512, 512), base)
    d = ImageDraw.Draw(im)
    c = 512 / n
    for i in range(n):
        for j in range(n):
            col = cols[(j % 2) * 2 + i % 2]
            d.rectangle((i * c + 1, j * c + 1, i * c + c - 1, j * c + c - 1), fill=col)
    im = im.filter(ImageFilter.GaussianBlur(.6))
    im.save(p(name))


def build():
    os.makedirs(OUT, exist_ok=True)
    chips()
    rf = L.RF_CHIPS + L.CONN_CHIPS
    pcb("pcb_main_back", L.MAIN, [c for c, v in L.CHIPS.items() if v[5] > 0 and c not in rf], 11, 1536, extra=[(-30, 21.4, "SM-G988B"), (15, 56, "MAIN")])
    pcb("pcb_main_front", L.MAIN, [c for c, v in L.CHIPS.items() if v[5] < 0 and c not in rf], 12, 1536)
    pcb("pcb_rf", L.RF, [c for c in L.RF_CHIPS if L.CHIPS[c][5] > 0], 13, 1024, mask=(20, 84, 124))
    pcb("pcb_sub", L.SUB, [], 14, 1024, mask=(18, 82, 116), extra=[(2, -66, "SM-G988B SUB")])
    pcb("pcb_conn", L.CONN, list(L.CONN_CHIPS), 15, 768, mask=(20, 84, 108))
    battery()
    flex("flex_main", 256, 1536, [(128, 110, "MAIN", 44), (118, 520, "ARROW", 70), (118, 680, "LABEL", 62), (110, 1290, "REV04", 62), (110, 1400, "SUB", 52)])
    flex("flex_display", 256, 1536, [(120, 170, "AMB687TZ01", 26), (120, 205, "LAYER 4", 22), (120, 720, "0510 0053", 34)])
    decal("logo", 1024, 192, [(512, 96, "S^MSUNG", 150, 18)])
    decal("zoom", 1024, 288, [(200, 86, "SPACE", 112, 5), (200, 208, "ZOOM", 112, 5), (690, 146, "100X", 268, 6)])
    sensor("cfa", 32, [(48, 132, 74), (150, 52, 58), (52, 78, 158), (48, 132, 74)], (12, 12, 16))


if __name__ == "__main__":
    build()
