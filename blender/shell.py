"""Enclosure: rails, midframe, glass, camera island, buttons, SIM tray, antenna breaks."""
import math
from lib import *
import layout as L

W, H, R = 76.0, 166.9, 9.4
ISL = (-14.75, 53.35, 33.2, 47.1, 6.8)     # camera island cx, cy, w, h, r (measured from the rear photo)


def side(z):
    """Inset of the body silhouette at height z: elliptical shoulders, flatter in front than behind."""
    a = 4.2 if z > 0 else 2.2
    return a * (1 - math.sqrt(max(0.0, 1 - (min(abs(z), 4.4) / 4.4) ** 2)))


def curve(z0, z1, n):
    return [(side(z0 + (z1 - z0) * i / n), z0 + (z1 - z0) * i / n) for i in range(n + 1)]


def glass_shell(sign, z_edge, t, holes=()):
    """Curved-edge glass: swept rim plus flat centre with real openings."""
    n = seg(12)
    zs = [z_edge + (4.4 - z_edge) * math.sin(math.pi / 2 * i / n) for i in range(n + 1)]
    outer = [(side(sign * z), sign * z) for z in zs]
    flat_in = outer[-1][0]
    inner = [(min(side(sign * z) + t * 1.05, flat_in + t * .2), sign * (z - t * min(1, i / n + .12))) for i, z in enumerate(zs)]
    inner[-1] = (flat_in, sign * (4.4 - t))
    rim = sweep(W, H, R, outer + inner[::-1], closed=True)
    # drop the wall that would sit between rim and centre plate
    Ln = len(rrect(10, 10, 1, n=14))
    k = len(outer) - 1
    faces = [f for i, f in enumerate(rim[1]) if i // Ln != k]
    rim = (rim[0], faces)
    v, f = slab(rrect(W - 2 * flat_in, H - 2 * flat_in, R - flat_in, n=14), min(sign * 4.4, sign * (4.4 - t)), max(sign * 4.4, sign * (4.4 - t)), holes)
    # remove outer side wall of the centre plate (shared with rim); keep hole walls
    keep = []
    for q in f:
        if len(q) == 4:
            pts = [v[i] for i in q]
            if all(abs(abs(p[0]) - (W / 2 - flat_in)) < 1e-3 or abs(abs(p[1]) - (H / 2 - flat_in)) < 1e-3 or
                   (abs(p[0]) > W / 2 - R - .01 and abs(p[1]) > H / 2 - R - .01) for p in pts):
                continue
        keep.append(q)
    return rim, (v, keep)


def build():
    material("frame", (.42, .44, .47), 1, .22)
    material("frame_inner", (.34, .35, .37), .9, .5)
    material("back_glass", (.2, .22, .24), .3, .12)
    material("front_glass", (.02, .02, .022), 0, .03)
    material("front_rim", (.006, .006, .007), 0, .04)
    material("island_glass", (.01, .01, .012), 0, .05)
    material("island_panel", (.004, .004, .005), 0, .04)
    material("antenna_line", (.3, .31, .33), 0, .5)
    material("black_plastic", (.02, .02, .022), 0, .55)
    material("adhesive", (.05, .05, .055), 0, .85)
    material("rubber", (.03, .03, .03), 0, .9)
    material("lens_ring", (.05, .05, .055), .8, .3)
    material("window", (.02, .03, .04), 0, .02)
    material("flash", (.95, .86, .55), 0, .3)
    material("steel", (.62, .62, .6), 1, .32)
    material("decal_logo", image=tex("logo"), alpha=-1, metal=.6, rough=.35)
    material("decal_zoom", image=tex("zoom"), alpha=-1, metal=.6, rough=.35)

    # --- rails with machined openings
    prof = curve(-2.9, 2.2, seg(18)) + [(1.5, 2.2), (1.5, 1.2), (2.3, 1.2), (2.3, -2.9)]
    usb = slab([(x, z) for x, z in rrect(9.2, 3.3, 1.6, .2, 0)], 0, 1)
    cuts = [
        rot_y(slab(rrect(9.3, 3.35, 1.65, .2, -.35), -86, -79)),
        box(-41, -35.0, 31.6, 52.3, -1.25, .75), box(-41, -35.0, 11.5, 22.3, -1.25, .75),
        rot_y(slab(rrect(17.4, 1.7, .8, 22.5, -.4), 79, 86)),
        rot_y(cyl(.5, 79, 86, 10.9, -.4)), rot_y(cyl(.6, 79, 86, -6.6, -.2)), rot_y(cyl(.6, -86, -79, 8.8, -.3)),
    ]
    for i in range(6):
        cuts.append(rot_y(slab(rrect(.95, 1.9, .45, -23.0 + i * 1.75, -.35, n=6), -86, -79)))
    make("frame-rail", [(sweep(W, H, R, prof), "frame")], pivot=(0, 0, 0), cut=cuts, smooth=30)

    # --- plastic antenna breaks: thin slices that follow the rail contour
    lines = []
    for x, y in ((-1, 70.6), (1, 70.6), (-1, -70.6), (1, -70.6)):
        lines.append(slice_side(x, y, 1.3))
    for y, x in ((1, 11.8), (-1, -9.5)):
        lines.append(slice_end(y, x, 1.3))
    make("antenna-breaks", [(merge(*lines), "antenna_line")], pivot=(0, 0, 0))

    # --- midframe plate: battery well, board bay openings
    holes = [rrect(9.6, 9.6, 4.6, 0, 77.0, n=8), rrect(11.4, 12, 1.2, 5.6, 63.7, n=4), fillet([(-3, -47), (12, -47), (15, -40), (9, -34), (-3, -34)], 2),
             rrect(17, 9.6, 1.5, -20.6, -67.8, n=4), rrect(15, 3, 1, -10, 14.2, n=4)]
    make("midframe-plate", [(slab(rrect(W - 4.7, H - 4.7, R - 2.35), -3.28, -2.78, holes), "frame_inner")], bevel=.08)
    ribs = [box(-35.4, 35.4, 11.2, 12.0, -2.76, 1.6), box(-35.4, 35.4, -57.6, -56.8, -2.76, 1.6),
            box(-32.2, -31.4, -56.8, 11.2, -2.76, 1.9), box(32.6, 33.4, -56.8, 11.2, -2.76, 1.9)]
    make("battery-well", [(merge(*ribs), "frame_inner")], bevel=.15)
    bosses = []
    for px in L.SCREWS_PX:
        x, y = xray(*px)
        bosses.append(cyl(1.35, -2.76, screw_z(y) - 1.0, x, y, 18, hole=.55))
    make("screw-bosses", [(merge(*bosses), "frame_inner")], pivot=(0, 0, 0))

    # --- keys and side parts
    def key(y0, y1):
        return slab([(z, y) for z, y in rrect(1.75, y1 - y0, .8, -.25, (y0 + y1) / 2, n=8)], 36.2, 38.45)
    make("button-volume", [(rot_x(key(31.9, 52.0)), "frame")], bevel=.18, bevel_seg=3)
    make("button-power", [(rot_x(key(11.8, 22.0)), "frame")], bevel=.18, bevel_seg=3)
    make("side-key-flex", [(merge(box(-35.0, -34.86, 11, 52.6, -1.0, .6)), "flex_amber"),
                           (merge(*[box(-35.7, -35.0, y - 1.5, y + 1.5, -.9, .4) for y in (16.9, 36.0, 48.0)]), "steel")])
    make("sim-tray", [(slab(rrect(16.6, 29.5, 1.2, 22.5, 67.2, n=6), -2.28, -1.55, [rrect(12.4, 11.0, .8, 22.5, 74.6, n=4), rrect(12.4, 13.5, .8, 22.5, 60.6, n=4)]), "steel"),
                      (rot_y(slab(rrect(17.0, 1.5, .7, 22.5, -.4, n=8), 81.6, 83.42)), "frame"), (box(15.6, 29.4, 80.8, 82, -2.2, -.4), "steel")], bevel=.05)
    make("sim-gasket", [(rot_y(slab(rrect(15.6, 1.9, .9, 22.5, -.95, n=6), 80.0, 80.6, [rrect(14.2, 1.0, .45, 22.5, -.95, n=6)])), "rubber")])
    make("usb-gasket", [(rot_y(slab(rrect(10.2, 4.1, 2.0, .2, -.35), -79.6, -78.9, [rrect(9.0, 3.0, 1.45, .2, -.35)])), "rubber")])
    make("speaker-mesh", [(rot_y(slab(rrect(11.4, 2.6, 1.0, -18.6, -.35), -80.5, -80.35)), "steel")])

    # --- back glass and island
    isl_hole = rrect(ISL[2] - 1.4, ISL[3] - 1.4, ISL[4] - .7, ISL[0], ISL[1])
    make("back-glass", [(merge(*glass_shell(1, 2.25, .6, [isl_hole])), "back_glass")], pivot=(0, 0, 3.8), smooth=40)
    make("back-adhesive", [(slab(rrect(W - 8.6, H - 8.6, 6), 3.68, 3.78, [rrect(W - 12, H - 12, 4.6)]), "adhesive")])
    make("back-logo", [(box(-12.6, 12.6, -52.9, -48.2, 4.402, 4.405), "decal_logo")], uv=(-12.6, 12.6, -52.9, -48.2))
    cx, cy, w, h, r = ISL
    make("camera-island-ring", [(sweep(w, h, r, [(0, 3.9), (0, 5.9), (.12, 6.35), (.4, 6.62), (.75, 6.7), (1.05, 6.62), (1.1, 6.3), (1.1, 3.9)], cx, cy), "frame")], smooth=50)
    make("island-gasket", [(slab(rrect(w - .2, h - .2, r, cx, cy), 3.6, 3.86, [rrect(w - 3, h - 3, r - 1.4, cx, cy)]), "rubber")])
    win = rrect(6.9, 9.2, 1.1, -24.2, 39.9, n=8)
    ports = [(-23.9, 69.6, 2.5), (-23.6, 55.2, 3.1), (-6.9, 55.6, 1.6), (-6.9, 69.7, 1.85), (-6.9, 64.0, 1.15)]
    panel = rrect(28.8, 27.6, 4.2, -14.9, 61.0, n=8)
    make("camera-glass", [(slab(rrect(w - 2.3, h - 2.3, r - 1.15, cx, cy), 5.9, 6.55, [win] + [circle(q, a, b, 40) for a, b, q in ports] + [circle(.45, -14.6, 69.8, 12)]), "island_glass"),
                          (slab(panel, 6.551, 6.56, [circle(q, a, b, 40) for a, b, q in ports] + [circle(.45, -14.6, 69.8, 12)]), "island_panel"),
                          (merge(*[cyl(q, 6.2, 6.555, a, b, 40) for a, b, q in ports]), "window")], smooth=40)
    make("periscope-window", [(sweep(6.85, 9.15, 1.1, [(0, 5.7), (0, 6.75), (.25, 6.85), (.75, 6.55), (.85, 5.7)], -24.2, 39.9, n=8), "lens_ring"),
                              (slab(rrect(5.2, 7.5, .5, -24.2, 39.9, n=6), 5.75, 6.0), "window")])
    make("space-zoom-mark", [(box(-17.6, -1.7, 35.2, 39.7, 6.552, 6.555), "decal_zoom")], uv=(-17.6, -1.7, 35.2, 39.7))

    def ring(x, y, ro, ri):
        return lathe([(ro, 5.45), (ro, 5.88), (ri + .15, 5.88), (ri, 5.6), (ri, 5.45)], x, y, 0, 48)
    make("camera-lens-rings", [(merge(ring(-23.9, 69.6, 3.3, 2.3), ring(-23.6, 55.2, 3.9, 2.9), ring(-6.9, 55.6, 2.0, 1.4)), "lens_ring")], pivot=(-18, 60, 5.6))
    fr = [(1.75 - i * .28 + (.1 if j else 0), 5.5 + (.16 if j else 0)) for i in range(5) for j in range(2)]
    make("flash-lens", [(lathe([(1.0e-3, 5.2), (1.75, 5.2)] + fr + [(1.0e-3, 5.5)], -6.9, 69.7, 0, 40, closed=False), "flash")], smooth=20)


def screw_z(y):
    """Seat height of the screw head: antenna carrier / speaker module / bare boards all clamp near z = 2.4."""
    return 2.45


def tex(n):
    import textures
    return textures.p(n)


def rot_y(g):
    """Outline drawn in (x, z), extruded along y."""
    return [(x, d, z) for x, z, d in g[0]], [tuple(reversed(f)) for f in g[1]]


def rot_x(g):
    """Outline drawn in (z, y), extruded along -x (left side of the back view)."""
    return [(-d, y, z) for z, y, d in g[0]], g[1]


def _strip(points, lo, hi, place):
    v, f = [], []
    for t in (lo, hi):
        for d, z in points:
            v.append(place(d - .012, z, t)); v.append(place(d + .9, z, t))
    n = len(points)
    for i in range(n - 1):
        a, b = i * 2, i * 2 + 2
        c, e = a + 2 * n, b + 2 * n
        f += [(a, b, e, c), (a, a + 1, b + 1, b), (c, e, e + 1, c + 1), (a + 1, c + 1, e + 1, b + 1)]
    return v, f


def slice_side(sx, y, w):
    return _strip(curve(-2.9, 2.2, 18), y - w / 2, y + w / 2, lambda d, z, t: (sx * (W / 2 - d), t, z))


def slice_end(sy, x, w):
    return _strip(curve(-2.9, 2.2, 18), x - w / 2, x + w / 2, lambda d, z, t: (t, sy * (H / 2 - d), z))
