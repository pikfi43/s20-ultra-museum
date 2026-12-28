"""Battery, wireless power, charging sub-board, internal flexes."""
from lib import *
from shell import tex, rot_y
from display import ribbon_uv
import layout as L


def build():
    material("battery_label", image=tex("battery"), metal=.35, rough=.38)
    material("battery_foil", (.55, .56, .57), .85, .36)
    material("battery_tape", (.09, .085, .08), 0, .6)
    material("flex_main", image=tex("flex_main"), rough=.5)
    material("flex_blue", (.03, .2, .32), .1, .4)
    material("ferrite", (.035, .036, .04), .1, .8)
    material("coil", (.8, .46, .28), 1, .3)
    material("pcb_sub", image=tex("pcb_sub"), orm=tex("pcb_sub_orm"))
    material("tin", (.75, .75, .73), 1, .28)

    x0, x1, y0, y1 = -30.4, 31.6, -55.8, 10.6
    b = (x0, x1, y0, y1)
    cell = slab(rrect(x1 - x0, y1 - y0, 1.6, (x0 + x1) / 2, (y0 + y1) / 2, n=5), -2.55, 2.6)
    make("battery-cell", [(cell, "battery_label")], bevel=.75, bevel_seg=4, uv=b)
    make("battery-adhesive", [(merge(box(-24, -8, -52, 6, -2.72, -2.6), box(10, 26, -52, 6, -2.72, -2.6)), "adhesive")])
    make("battery-pcm", [(box(-29.6, 30.8, 10.9, 13.6, -1.6, 1.2), "battery_tape"), (box(-28, 29, 11.2, 13.3, 1.2, 1.26), "flex_amber")], bevel=.25, bevel_seg=2)
    make("battery-connector", [(ribbon([(-26, 13.2, 1.2), (-24.5, 15.2, 1.6), (-22.6, 17, 1.9), (-22.6, 20.4, 1.9)], [5, 5, 6, 6], 1.8, .12), "flex_amber"),
                               (box(-25.2, -20, 19, 21.6, 1.35, 1.9), "chip_bare"), (merge(*[box(-24.8 + i * .8, -24.4 + i * .8, 19.1, 21.5, 1.28, 1.36) for i in range(6)]), "gold")])

    cx, cy = .8, -2.4
    make("wireless-coil", [(spiral(7.4, 13.6, 11, cx, cy, 3.06, .42, .16), "coil")], pivot=(cx, cy, 3.14))
    make("nfc-mst-coil", [(spiral(15.4, 21.6, 7, cx, cy - 1.6, 3.06, .5, .1), "coil")], pivot=(cx, cy - 1.6, 3.11))
    sheet = fillet([(-24, 27), (-10, 27), (-10, 29.5), (3, 29.5), (3, 34), (-4, 34), (-4, 37), (10.4, 37), (10.4, 27.5), (24, 27.5), (24, 21), (26.5, 19), (26.5, 11), (24, 9),
                    (24, -34), (13, -47), (13, -58), (1, -58), (1, -54.5), (-14, -54.5), (-14, -40), (-24, -36)], 1.6)
    # shape follows the black cover sheet in the teardown photo, scaled to sit over the battery
    sheet = [(x, y if y < 12 else 12 + (y - 12) * .32) for x, y in sheet]
    make("coil-ferrite-sheet", [(slab(sheet, 2.94, 3.03), "ferrite")])
    make("coil-cover-sheet", [(slab(sheet, 3.24, 3.34), "ferrite"), (merge(*[box(-10 + i * 1.1, -9.3 + i * 1.1, -14.5, -13.5, 3.34, 3.36) for i in range(5)]), "gold")])

    zb = L.Z_SUB
    make("sub-board", [(slab(L.SUB, *zb, [cyl2(px) for px in ((494, 1373), (395, 1347))]), "pcb_sub")], uv=bounds(L.SUB), smooth=20)
    body, ends = scatter(L.SUB, [(-7, 8, -82, -69), (-6, 14, -64, -58), (19, 33, -73, -58), (12, 19, -64, -58), (3, 6.4, -71, -66), (13.5, 17.6, -73, -69)], 90, zb[1], 1, 21)
    make("sub-board-passives", [(body, "ceramic"), (ends, "tin")], smooth=10)
    make("sub-board-ics", [(merge(box(11.2, 14.6, -69.2, -65.8, zb[1], 1.0), box(20.8, 23.0, -77.4, -75.2, zb[1], .95), box(25.4, 27.4, -77.2, -75.4, zb[1], .95)), "chip_bare")], bevel=.05)
    make("sub-connectors", [(merge(box(-4, 10.4, -63.6, -60.9, zb[1], 1.3), box(11.6, 16.8, -63.8, -60.6, zb[1], 1.2)), "black_plastic"),
                            (merge(*[box(-3.4 + i * .5, -3.15 + i * .5, y, y + .6, 1.3, 1.34) for i in range(27) for y in (-63.4, -61.6)]), "gold")])
    make("mic-bottom", [(box(8.0, 10.6, -80.4, -76.6, zb[1], 1.4), "gold"), (cyl(.35, 1.4, 1.42, 9.3, -78.5, 12), "black_plastic")], bevel=.1)

    # USB-C receptacle: shell, tongue, 24 contacts
    zc = -.35
    sh = rot_y(slab(rrect(8.94, 3.16, 1.55, .2, zc), -82.4, -74.6, [rrect(8.34, 2.56, 1.25, .2, zc)]))
    make("usb-c-shell", [(sh, "steel"), (rot_y(slab(rrect(8.4, 2.6, 1.25, .2, zc), -75.4, -74.9)), "black_plastic"),
                         (merge(box(-6.4, -4.2, -76.6, -74, -.3, .5), box(4.6, 6.8, -76.6, -74, -.3, .5)), "steel")], smooth=40)
    make("usb-c-tongue", [(box(-3.1, 3.5, -81.4, -75.2, zc - .35, zc + .35), "black_plastic")], bevel=.1)
    make("usb-c-contacts", [(merge(*[box(.2 - 2.75 + i * .5 - .125, .2 - 2.75 + i * .5 + .125, -81 + (0 if i in (0, 3, 8, 11) else .4), -75.4, zc + s * .36 - .03, zc + s * .36 + .03) for i in range(12) for s in (-1, 1)]), "gold")])

    make("main-flex", [(ribbon([(11.7, 23, 2.36), (11.7, 18.5, 2.5), (11.4, 14, 2.84), (7.2, 5, 2.84), (6, -26, 2.84), (3.6, -41, 2.84), (3.2, -55, 2.84), (3.2, -63.4, 1.42)], 13.6, 2.8, .1, 8), "flex_main"),
                       (merge(box(4.6, 18.8, 20.6, 23.4, 2.4, 2.75), box(-3.9, 10.3, -63.7, -60.8, 1.5, 1.8)), "stiffener")], uv=None)
    ribbon_uv("main-flex", -64, 23.4, lambda y: 11.6 - max(0, min(1, (14 - y) / 10)) * 4.6 - max(0, min(1, (4 - y) / 46)) * 3.8, 14)
    make("antenna-flex", [(ribbon([(22.9, 23, 1.9), (22.9, 19, 2.2), (25.4, 13, 2.84), (28.6, 6, 2.84), (28.8, -29, 2.84), (26.6, -37, 2.84), (14.6, -52, 2.84), (14.2, -63.2, 1.4)], 4.4, 2.8, .1, 8), "flex_blue"),
                          (merge(box(20.6, 25.2, 20, 23, 1.95, 2.3), box(11.7, 16.7, -63.8, -60.6, 1.4, 1.75)), "chip_bare")])


def cyl2(px):
    return circle(.75, *xray(*px), n=16)


def bounds(poly):
    xs, ys = [p[0] for p in poly], [p[1] for p in poly]
    return min(xs), max(xs), min(ys), max(ys)
