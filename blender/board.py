"""Stacked logic boards, packages, shields, SIM reader, vapour chamber."""
from lib import *
from shell import tex
from power import bounds
import layout as L
import textures


def chip(cid, z, side, mat="chips"):
    x, y, w, h, t, _, _ = L.CHIPS[cid]
    u0, v0, u1, v1 = textures.ATLAS[cid]
    X0 = x - w / 2 - u0 * w / (u1 - u0)
    X1 = X0 + w / (u1 - u0)
    if side < 0:  # mirror so that etched text reads correctly from the display side
        X0 = x + w / 2 + u0 * w / (u1 - u0)
        X1 = X0 - w / (u1 - u0)
    Y0 = y - h / 2 - v0 * h / (v1 - v0)
    Y1 = Y0 + h / (v1 - v0)
    z0, z1 = (z, z + t) if side > 0 else (z - t, z)
    make(cid, [(box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z0, z1), mat)], bevel=.06, uv=(X0, X1, Y0, Y1))


def holes_for(poly):
    out = []
    for px in L.SCREWS_PX:
        c = xray(*px)
        if inside(c, poly):
            out.append(circle(.8, *c, n=16))
    return out


def two_sided(pid, poly, z, front, back, holes):
    ob = make(pid, [(slab(poly, *z, holes), back)], uv=bounds(poly), smooth=20)
    if front != back:
        ob.data.materials.append(MATS[front])
        for p in ob.data.polygons:
            if p.normal.z < -.5:
                p.material_index = 1
    return ob


def keepouts(ids, extra=()):
    m = .55
    return [(L.CHIPS[c][0] - L.CHIPS[c][2] / 2 - m, L.CHIPS[c][0] + L.CHIPS[c][2] / 2 + m, L.CHIPS[c][1] - L.CHIPS[c][3] / 2 - m, L.CHIPS[c][1] + L.CHIPS[c][3] / 2 + m) for c in ids] + list(extra)


def build():
    material("chips", image=tex("chips"), rough=.42)
    material("solder", (.7, .7, .7), 1, .35)
    material("shield", (.74, .72, .67), 1, .34)
    material("vapor", (.83, .52, .36), 1, .3)
    for n in ("pcb_main_back", "pcb_main_front", "pcb_rf", "pcb_conn"):
        material(n, image=tex(n), orm=tex(n + "_orm"))

    stacked = set(L.RF_CHIPS) | set(L.CONN_CHIPS)
    two_sided("main-board", L.MAIN, L.Z_MAIN, "pcb_main_front", "pcb_main_back", holes_for(L.MAIN))
    front = [c for c, v in L.CHIPS.items() if v[5] < 0 and c not in stacked]
    back = [c for c, v in L.CHIPS.items() if v[5] > 0 and c not in stacked]
    for c in front:
        chip(c, L.Z_MAIN[0] - (.62 if c == "lpddr5-pop" else 0), -1)
    for c in back:
        chip(c, L.Z_MAIN[1], 1)
    # SoC: lower half of the package-on-package, die visible once the memory is lifted
    x, y, w, h = L.CHIPS["lpddr5-pop"][:4]
    z = L.Z_MAIN[0]
    u0, v0, u1, v1 = textures.ATLAS["exynos-990"]
    balls = []
    for i in range(22):
        for j in range(23):
            if (i in (0, 1, 20, 21)) or (j in (0, 1, 21, 22)):
                balls.append(lathe([(1e-3, 0), (.17, -.05), (.19, -.14), (.1, -.24), (1e-3, -.26)], x - w / 2 + .45 + i * (w - .9) / 21, y - h / 2 + .45 + j * (h - .9) / 22, z - .34, 6, closed=False))
    dw, dh = 10.74 * .82, 8.55 * .82  # die footprint (10.74 x 8.55 mm) framed by memory balls: drawn slightly inset
    X0 = x + dw / 2 + u0 * dw / (u1 - u0); X1 = X0 - dw / (u1 - u0)
    Y0 = y - dh / 2 - v0 * dh / (v1 - v0); Y1 = Y0 + dh / (v1 - v0)
    make("exynos-990", [(box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - .34, z), "chip_bare"), (box(x - dw / 2, x + dw / 2, y - dh / 2, y + dh / 2, z - .58, z - .34), "chips")],
         bevel=.03, uv=(X0, X1, Y0, Y1))
    make("soc-solder-balls", [(merge(*balls), "solder")])

    # populated passives, both faces
    ex_f = [(13.4, 32.6, 47, 78.5), (-31, -26, 24.4, 28.4), (-25.8, -15.2, 25, 28.6), (-10.6, 0.2, 25, 28.6), (-14.4, -12, 62, 73)]
    body, ends = scatter(L.MAIN, keepouts(front, ex_f), 330, L.Z_MAIN[0], -1, 5)
    make("main-passives-front", [(body, "ceramic"), (ends, "tin")], smooth=10)
    ex_b = [(4.6, 7.8, 46.6, 53), (-10.6, -4.2, 60, 73.4)]
    body, ends = scatter(L.MAIN, keepouts(back, ex_b), 330, L.Z_MAIN[1], 1, 6)
    make("main-passives-back", [(body, "ceramic"), (ends, "tin")], smooth=10)

    def conn(cx, cy, w, h, z0, z1, axis="x"):
        n = int((w if axis == "x" else h) / .45) - 1
        pins = []
        for i in range(n):
            t = -(n - 1) / 2 * .45 + i * .45
            for s in (-1, 1):
                a, b = (cx + t, cy + s * h * .3) if axis == "x" else (cx + s * w * .3, cy + t)
                pins.append(box(a - .1, a + .1, b - .2, b + .2, max(z0, z1) if z1 > z0 else z1 - .03, max(z0, z1) + .03 if z1 > z0 else z1))
        return box(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, min(z0, z1), max(z0, z1)), merge(*pins)
    cs = [conn(6.2, 49.8, 2.4, 5.6, -.2, .5, "y")]
    cf = [conn(-20.5, 26.8, 9, 2.6, -.9, -1.55), conn(-5.2, 26.8, 10, 2.6, -.9, -1.55)]
    make("main-connectors", [(merge(*[c[0] for c in cs + cf]), "black_plastic"), (merge(*[c[1] for c in cs + cf]), "gold")])

    # SIM reader: pressed cage with contact windows
    wins = [rrect(1.1, .9, .2, 22.5 + i * 3.1, yy, n=3) for i in (-1.5, -.5, .5, 1.5) for yy in (54, 57.2, 66, 69.2, 72.4)]
    make("sim-reader", [(slab(rrect(18, 29.6, .6, 22.5, 63, n=4), -2.52, -2.36, wins), "shield"),
                        (merge(box(13.5, 13.7, 48.3, 77.7, -2.4, -.92), box(31.3, 31.5, 48.3, 77.7, -2.4, -.92), box(13.6, 31.4, 48.2, 48.4, -2.4, -.92)), "shield"),
                        (merge(*[box(22.5 + i * 3.1 - .3, 22.5 + i * 3.1 + .3, yy - 1.2, yy + 1.2, -1.3, -1.2) for i in (-1.5, -.5, .5, 1.5) for yy in (54, 66)]), "gold")], bevel=.0)

    # interposer: the via frame that links main and RF boards
    inner = [(x * .9 + 1.75, 35.3 + (y - 35.3) * .92) for x, y in L.RF]
    make("board-interposer", [(slab(L.RF, -.12, .9, [inner]), "pcb_rf")], uv=bounds(L.RF), smooth=20)
    make("rf-board", [(slab(L.RF, *L.Z_RF), "pcb_rf")], uv=bounds(L.RF), smooth=20)
    for c in L.RF_CHIPS:
        s = L.CHIPS[c][5]
        chip(c, L.Z_RF[1] if s > 0 else L.Z_RF[0], s)
    body, ends = scatter(L.RF, keepouts([c for c in L.RF_CHIPS if L.CHIPS[c][5] > 0], [(4, 19.4, 20, 24), (20, 26, 19.4, 23.4)]), 90, L.Z_RF[1], 1, 7)
    make("rf-passives", [(body, "ceramic"), (ends, "tin")], smooth=10)
    c1, c2 = conn(11.7, 22, 13.6, 2.7, 1.5, 2.3), conn(22.9, 21.6, 4.6, 2.8, 1.5, 1.9)
    make("rf-connectors", [(merge(c1[0], c2[0]), "black_plastic"), (merge(c1[1], c2[1]), "gold")])

    def can(cx, cy, w, h, z0, z1):
        t = .14
        vents = [circle(.35, cx + a * w * .32, cy + b * h * .3, n=10) for a in (-1, 0, 1) for b in (-1, 1)]
        return merge(slab(rrect(w, h, .9, cx, cy, n=4), z1 - t, z1, vents), slab(rrect(w, h, .9, cx, cy, n=4), z0, z1 - t, [rrect(w - 2 * t, h - 2 * t, .8, cx, cy, n=4)]))
    make("shield-rf", [(can(22.6, 34.4, 18.4, 18.0, 1.52, 2.42), "shield")])
    make("shield-power", [(can(21, 49.2, 10.4, 6.2, 1.52, 2.42), "shield")])

    make("connector-board", [(slab(L.CONN, *L.Z_CONN), "pcb_conn")], uv=bounds(L.CONN), smooth=20)
    for c in L.CONN_CHIPS:
        chip(c, L.Z_CONN[1], 1)
    c1, c2 = conn(-9.7, 23, 12.4, 2.7, 1.25, 2.3), conn(-22.6, 20.8, 5, 2.4, 1.25, 1.28)
    c3 = conn(-12.8, 26.8, 25, 2.4, .75, -.2)
    make("conn-board-sockets", [(merge(c1[0], c3[0]), "black_plastic"), (merge(c1[1], c2[1]), "gold")])

    vc = fillet([(-3, 17), (32, 17), (32, 46), (12, 46), (12, 52), (2, 52), (2, 34), (-3, 34)], 2)
    make("vapor-chamber", [(slab(vc, -2.76, -2.42), "vapor"), (slab([(x * .93 + 1.1, 33 + (y - 33) * .93) for x, y in vc], -2.42, -2.36), "vapor")], bevel=.06)
