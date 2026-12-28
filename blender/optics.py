"""Four rear cameras plus the selfie module. Element counts are schematic (Samsung never published them)."""
from lib import *
from shell import rot_y, tex


def flexc(pid, path, w, z, pad):
    x0, x1, y0, y1, zp = pad
    make(pid, [(ribbon(path, w, z, .09, 6), "flex_black"), (box(x0, x1, y0, y1, zp, zp + .3), "chip_bare"),
               (merge(*[box(x0 + .3 + i * .5, x0 + .55 + i * .5, y0 + .15, y1 - .15, zp - .04, zp) for i in range(int((x1 - x0 - .5) / .5))]), "gold")])


def yoke(z0, z1):
    return [(z0, z1)]


def build():
    material("cam_can", (.68, .67, .64), 1, .34)
    material("cam_black", (.018, .018, .02), .1, .5)
    material("lens", (.6, .75, .85), 0, .02, alpha=.4)
    material("prism", (.6, .8, .88), 0, .01, alpha=.4)
    material("ir_filter", (.35, .6, .75), 0, .05, alpha=.45)
    material("sensor_cfa", image=tex("cfa"), metal=.3, rough=.25)
    material("sensor_frame", (.03, .03, .035), .1, .4)
    material("cam_pcb", (.03, .16, .1), .1, .5)
    material("bracket", (.5, .5, .49), 1, .45)
    material("bearing", (.92, .92, .92), .2, .1)

    # common cast bracket that locates the three large modules
    br = fillet([(-32.6, 74.6), (-29, 74.6), (-29, 64), (-13.6, 64), (-13.6, 47.4), (2.6, 47.4), (2.6, 42.8), (8.2, 42.8), (8.2, 37.8), (2.6, 37.8), (2.6, 29.6), (-32.6, 29.6)], .8)
    make("camera-bracket", [(slab(br, 1.0, 1.7, [rrect(17.8, 16.8, .6, -23.4, 54.9, n=4), rrect(30, 14.9, .6, -13.9, 38.4, n=4), circle(.8, *xray(80, 137), n=14), circle(.8, *xray(84, 480), n=14), circle(.8, *xray(403, 392), n=14)]), "bracket")], bevel=.12)

    # ---- 108 MP wide -------------------------------------------------
    x, y = -23.6, 55.0
    make("wide-can", [(slab(rrect(17.2, 16.2, .9, x, y, n=5), 3.5, 3.7, [circle(6.2, x, y, 40)]), "cam_can"),
                      (slab(rrect(17.2, 16.2, .9, x, y, n=5), -1.3, 3.5, [rrect(16.8, 15.8, .7, x, y, n=5)]), "cam_can")], smooth=40)
    make("wide-ois-frame", [(slab(rrect(16.4, 15.4, 1.2, x, y, n=5), -1.0, 2.9, [circle(6.5, x, y, 40)]), "cam_black")], bevel=.15)
    mag = [box(x - 4.5, x + 4.5, y + 6.75, y + 7.45, .2, 2.4), box(x - 4.5, x + 4.5, y - 7.45, y - 6.75, .2, 2.4), box(x + 7.0, x + 7.7, y - 4.5, y + 4.5, .2, 2.4), box(x - 7.7, x - 7.0, y - 4.5, y + 4.5, .2, 2.4)]
    make("wide-magnets", [(merge(*mag), "magnet")], pivot=(x, y, 1.3), bevel=.06)
    coils = [sweep(8, 1.7, .8, [(0, z), (0, z + .3), (.3, z + .3), (.3, z)], x, y + s * 7.1, n=5) for s in (1, -1) for z in (-.35,)] + [sweep(1.2, 8, .55, [(0, z), (0, z + .3), (.28, z + .3), (.28, z)], x + s * 7.35, y, n=5) for s in (1, -1) for z in (-.35,)]
    make("wide-ois-coils", [(merge(*coils), "coil")], pivot=(x, y, -.2))
    make("wide-barrel", [(lathe([(6.2, -.9), (6.2, 2.7), (5.2, 3.0), (4.9, 4.7), (3.1, 5.2), (2.7, 5.0), (3.0, 4.4), (4.3, 3.6), (5.3, 2.6), (5.7, -.9)], x, y, 0, 56), "cam_black")], smooth=30)
    els = [(3.0, .75, -.25, .45, 4.45), (3.2, -.15, .35, .5, 3.55), (3.5, .3, .15, .4, 2.75), (3.9, -.25, .4, .45, 2.0), (4.4, .3, -.3, .4, 1.25), (4.9, -.35, .3, .45, .5), (5.4, .25, -.35, .45, -.3)]
    for i, (r, a, b, e, z) in enumerate(els):
        make("wide-lens-%d" % (i + 1), [(lens(r, a, b, e, x, y, z), "lens"), (lathe([(r, -e / 2), (r, e / 2), (r + .12, e / 2), (r + .12, -e / 2)], x, y, z, 48), "cam_black")], smooth=30)
    make("wide-ir-filter", [(box(x - 5.6, x + 5.6, y - 4.6, y + 4.6, -1.24, -1.08), "ir_filter")])
    make("wide-sensor", [(box(x - 4.75, x + 4.75, y - 3.65, y + 3.65, -1.62, -1.42), "sensor_cfa"), (slab(rrect(13.2, 11.6, .4, x, y, n=3), -1.75, -1.5, [rrect(9.6, 7.4, .1, x, y, n=3)]), "sensor_frame"),
                         (merge(*[box(x + s * 5.6 - .25, x + s * 5.6 + .25, y - 4.6 + i * .42, y - 4.4 + i * .42, -1.5, -1.47) for s in (-1, 1) for i in range(22)]), "gold")], uv=(x - 4.75, x + 4.75, y - 3.65, y + 3.65))
    make("wide-substrate", [(slab(rrect(16.6, 15.6, .8, x, y, n=4), -2.35, -1.76), "cam_pcb")], bevel=.05)
    flexc("wide-flex", [(x + 6, y - 2, -2.2), (-13, 53, -1.9), (-9, 51, -.1), (-3, 49.9, .5), (3, 49.8, .75)], 5.4, 0, (4.6, 7.8, 46.9, 52.7, .52))

    # ---- 48 MP periscope: light enters along -Z, folds to +X -----------------
    y, z = 38.4, .55
    make("tele-shield", [(slab(rrect(29.4, 14.4, .7, -13.9, y, n=4), 3.55, 3.75, [rrect(8.0, 9.6, 1.0, -23.6, y + .3, n=5)]), "cam_can"),
                         (slab(rrect(29.4, 14.4, .7, -13.9, y, n=4), 1.75, 3.55, [rrect(29.0, 14.0, .5, -13.9, y, n=4)]), "cam_can")], smooth=40)
    make("tele-housing", [(slab(rrect(28.6, 13.6, .6, -13.9, y, n=4), -2.3, -1.9), "cam_black"),
                          (slab(rrect(28.6, 13.6, .6, -13.9, y, n=4), -1.9, 3.4, [rrect(27.0, 12.0, .4, -13.9, y, n=4)]), "cam_black"),
                          (merge(box(-18.4, -17.8, y - 6, y - 4.7, -1.9, 3.2), box(-18.4, -17.8, y + 4.7, y + 6, -1.9, 3.2)), "cam_black")], bevel=.1)
    px = -23.6
    tri = [(px - 3.9, 3.3), (px + 3.6, 3.3), (px + 3.6, -1.5)]
    make("tele-prism", [(rot_y(slab([(px - 3.4, 3.0), (px + 3.3, 3.0), (px + 3.3, -1.6)], y - 4.3, y + 4.3)), "prism")], bevel=.08)
    make("tele-prism-holder", [(rot_y(slab([(px - 3.9, 3.0), (px - 3.5, 3.0), (px + 3.3, -1.7), (px + 3.3, -1.86), (px - 3.9, -1.86)], y - 4.3, y + 4.3)), "cam_black"),
                               (merge(box(px - 3.9, px + 3.3, y - 4.9, y - 4.4, -1.86, 3.1), box(px - 3.9, px + 3.3, y + 4.4, y + 4.9, -1.86, 3.1)), "cam_black")], bevel=.06)
    make("tele-prism-coils", [(merge(*[rot_y(sweep(4.6, 2.8, 1.1, [(0, y + s * 5.35 - .14), (0, y + s * 5.35 + .14), (.8, y + s * 5.35 + .14), (.8, y + s * 5.35 - .14)], px - .2, .6, n=5)) for s in (-1, 1)]), "coil")], pivot=(px, y, .6))
    make("tele-prism-magnets", [(merge(*[box(px - 2, px + 1.6, y + s * 5.0 - .09, y + s * 5.0 + .09, -.5, 1.7) for s in (-1, 1)]), "magnet")], pivot=(px, y, .6))
    make("tele-bearings", [(merge(*[lathe([(1e-3, -.35), (.25, -.25), (.35, 0), (.25, .25), (1e-3, .35)], px + a, y + b, -1.55, 14, closed=False) for a, b in ((-3.3, -5.4), (-3.3, 5.4), (2.9, -5.4), (2.9, 5.4))]), "bearing")], pivot=(px, y, -1.55))
    make("tele-rails", [(merge(*[lathe([(1e-3, 0), (.4, 0), (.4, 17.2), (1e-3, 17.2)], -17.6, y + s * 5.1, -1.2, 16, "x", closed=False) for s in (-1, 1)]), "steel")])
    make("tele-carriage", [(rot_x_ring(-13.4, -6.2, y, z, 9.0, 5.2, 2.35), "cam_black"), (merge(box(-13, -7, y - 5.7, y - 4.5, -1.8, -.6), box(-13, -7, y + 4.5, y + 5.7, -1.8, -.6)), "cam_black")], bevel=.08)
    tl = [(2.35, .5, .15, .6, -16.7), (2.3, .1, -.3, .5, -15.1), (2.2, .4, .25, .6, -12.2), (2.1, -.3, .2, .45, -10.4), (2.15, .3, .3, .55, -8.2)]
    for i, (r, a, b, e, xx) in enumerate(tl):
        make("tele-lens-%d" % (i + 1), [(lens(r, b, a, e, xx, y, z, "x"), "lens"), (lathe([(r, -e / 2), (r, e / 2), (r + .14, e / 2), (r + .14, -e / 2)], xx, y, z, 40, "x"), "cam_black")], smooth=30)
    make("tele-ir-filter", [(box(-2.5, -2.3, y - 4, y + 4, -1.6, 2.9), "ir_filter")])
    make("tele-sensor", [(box(-1.5, -1.3, y - 3.2, y + 3.2, -1.75, 3.05), "sensor_cfa"), (box(-1.3, -.7, y - 5.2, y + 5.2, -1.85, 3.2), "cam_pcb")], uv=(y - 3.2, y + 3.2, -1.75, 3.05))
    yz_uv("tele-sensor", y - 3.2, y + 3.2, -1.75, 3.05)
    flexc("tele-flex", [(-8, 31.6, -1.6), (-8, 30.4, -1.7), (-7.0, 29.2, -1.75), (-5.2, 28.2, -1.75)], 7, 0, (-10, -.4, 25.5, 28.1, -1.9))

    # ---- 12 MP ultra-wide -------------------------------------------------
    x, y = -23.6, 69.3
    make("uw-can", [(slab(rrect(10.8, 10.0, .7, x, y, n=4), -1.0, 3.3, [circle(4.5, x, y, 36)]), "cam_can")], bevel=.12)
    make("uw-barrel", [(lathe([(4.3, -.6), (4.3, 3.4), (3.7, 4.6), (3.2, 5.0), (2.9, 4.6), (3.4, 3.4), (3.7, -.6)], x, y, 0, 48), "cam_black")], smooth=30)
    for i, (r, a, b, e, z) in enumerate([(2.9, .6, -.55, .35, 4.25), (2.4, .2, -.4, .35, 3.2), (2.2, .35, .3, .5, 2.3), (2.6, -.2, .35, .4, 1.4), (3.2, .25, -.25, .4, .5)]):
        make("uw-lens-%d" % (i + 1), [(lens(r, a, b, e, x, y, z), "lens")], smooth=30)
    make("uw-sensor", [(box(x - 3.5, x + 3.5, y - 2.7, y + 2.7, -1.3, -1.1), "sensor_cfa"), (slab(rrect(10.2, 9.4, .4, x, y, n=3), -1.75, -1.32), "cam_pcb")], uv=(x - 3.5, x + 3.5, y - 2.7, y + 2.7))
    flexc("uw-flex", [(x + 4, y, -1.7), (-17, 68.6, -1.6), (-14.6, 68.6, -1.45)], 5, 0, (-15.2, -12.4, 64.6, 72.2, -1.5))

    # ---- DepthVision ToF: emitter + receiver ------------------------------
    x, y = -6.9, 55.4
    make("tof-can", [(slab(rrect(8.8, 11.2, .6, x, y, n=4), 1.05, 3.9, [circle(2.7, x, y, 30)]), "cam_can")], bevel=.12)
    make("tof-lens", [(lathe([(2.6, 1.8), (2.6, 4.6), (2.1, 5.0), (1.7, 4.7), (2.1, 1.8)], x, y, 0, 36), "cam_black"), (lens(1.75, .4, .1, .4, x, y, 4.4), "lens"), (lens(1.9, .2, .3, .4, x, y, 3.0), "lens")], smooth=30)
    make("tof-sensor", [(box(x - 1.8, x + 1.8, y - 1.5, y + 1.5, 1.25, 1.4), "sensor_cfa"), (box(x - 4, x + 4, y - 5, y + 5, .92, 1.25), "cam_pcb")], uv=(x - 1.8, x + 1.8, y - 1.5, y + 1.5))
    x, y = -7.0, 63.6
    make("tof-emitter", [(slab(rrect(4.6, 4.2, .5, x, y, n=4), -.18, 2.4, [rrect(2.6, 2.2, .2, x, y, n=3)]), "cam_black"), (box(x - 1.25, x + 1.25, y - 1.05, y + 1.05, 1.9, 2.1), "ir_filter"), (box(x - .7, x + .7, y - .7, y + .7, .1, .3), "gold")], bevel=.05)
    make("flash-led", [(slab(rrect(3.4, 3.4, .5, -6.9, 69.7, n=4), -.18, 1.1), "stiffener"), (lathe([(1e-3, 1.1), (1.35, 1.1), (1.2, 1.5), (.7, 1.8), (1e-3, 1.9)], -6.9, 69.7, 0, 24, closed=False), "flash")], bevel=.05)

    # ---- 40 MP selfie, looks out of the display side ----------------------
    x, y = 0.0, 77.0
    make("front-can", [(slab(rrect(8.6, 8.2, .8, x, y - .2, n=4), -2.4, 1.6), "cam_black"), (slab(rrect(8.2, 7.8, .6, x, y - .2, n=4), 1.6, 1.75), "stiffener")], bevel=.12)
    make("front-lens", [(lathe([(2.6, -2.4), (2.6, -3.1), (2.0, -3.55), (1.5, -3.3), (1.9, -2.4)], x, y, 0, 36), "cam_black"), (lens(1.55, .15, .4, .3, x, y, -3.0), "lens")], smooth=30)
    make("front-flex", [(ribbon([(0, 73.4, .9), (1.2, 71.6, 1.0), (1.0, 57.4, 1.0), (4.4, 55.6, 1.0)], [5, 3.4, 2.0, 2.6], 1, .09, 6), "flex_black")])


def rot_x_ring(x0, x1, cy, cz, w, h, r):
    """Block with a bore along X."""
    v, f = slab([(y, z) for y, z in rrect(w, h - .4, .4, cy, cz, n=3)], x0, x1, [circle(r, cy, cz, 32)])
    return [(x, y, z) for y, z, x in v], f


def yz_uv(pid, y0, y1, z0, z1):
    ob = PARTS[pid]
    me = ob.data
    for lp in me.loops:
        c = me.vertices[lp.vertex_index].co / MM
        me.uv_layers[0].data[lp.index].uv = ((c.y + ob.location.y / MM - y0) / (y1 - y0), (c.z + ob.location.z / MM - z0) / (z1 - z0))
