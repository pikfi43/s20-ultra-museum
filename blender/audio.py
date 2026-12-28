"""Loudspeaker, earpiece, haptics, antenna carriers, screws."""
from lib import *
from shell import screw_z, rot_y
import layout as L


def build():
    material("lds", (.8, .74, .6), 1, .36)
    material("magnet", (.55, .55, .56), 1, .25)
    material("membrane", (.07, .07, .075), 0, .7)
    sp = fillet([(-33, -59.4), (-20, -59.4), (-19, -60.4), (31, -60.4), (33, -62.5), (33, -72), (31, -73), (30, -80), (-29, -80), (-33, -76)], 1.2)
    cx, cy = -20.9, -67.7
    make("speaker-enclosure", [(slab(sp, 2.45, 3.35, [circle(.9, *xray(*q), n=14) for q in L.SCREWS_PX[12:] if all(inside((xray(*q)[0] + a, xray(*q)[1] + b), sp) for a in (-1.3, 1.3) for b in (-1.3, 1.3))]), "black_plastic"),
                               (slab(rrect(21, 16, 1.4, -21, -69.4, n=5), 1.4, 2.45, [rrect(16.4, 10.6, 1, cx, cy, n=5)]), "black_plastic"),
                               (slab(rrect(12, 9, 1.2, cx, -68.6, n=5), 3.35, 3.42), "steel")], bevel=.12)
    tr = [ribbon([(-8, -78, 3.36), (-8, -72, 3.36), (2, -72, 3.36), (2, -76, 3.36), (14, -76, 3.36)], 1.1, 3.36, .02, 3),
          ribbon([(6, -66, 3.36), (20, -66, 3.36), (20, -70, 3.36), (28, -70, 3.36)], 1.0, 3.36, .02, 3),
          ribbon([(-6, -64, 3.36), (4, -64, 3.36), (4, -69, 3.36)], .9, 3.36, .02, 3)]
    make("antenna-bottom", [(merge(*tr), "lds")])
    make("speaker-driver", [(slab(rrect(15, 9.6, 1.4, cx, cy, n=6), -2.1, -1.9, [rrect(12.4, 7, 1.1, cx, cy, n=6)]), "steel")
                            , (slab(rrect(15, 9.6, 1.4, cx, cy, n=6), -1.9, 1.3, [rrect(13.8, 8.4, 1, cx, cy, n=6)]), "steel")])
    make("speaker-membrane", [(sweep(13.6, 8.2, 1.6, [(0, -1.8), (.5, -2.02), (1.0, -1.8), (1.3, -1.72), (1.3, -1.66), (0, -1.7)], cx, cy, n=6), "membrane"),
                              (slab(rrect(11, 5.6, .8, cx, cy, n=5), -1.78, -1.68), "stiffener")])
    make("speaker-voice-coil", [(sweep(10.2, 5.0, 1.4, [(0, -1.6), (0, -.1), (.35, -.1), (.35, -1.6)], cx, cy, n=6), "coil")])
    make("speaker-magnet", [(slab(rrect(8.9, 3.7, .8, cx, cy, n=5), -1.4, .6), "magnet"), (merge(box(cx - 6.6, cx + 6.6, cy + 2.9, cy + 4.0, -1.2, .6), box(cx - 6.6, cx + 6.6, cy - 4, cy - 2.9, -1.2, .6)), "magnet"),
                            (slab(rrect(13.6, 8.2, 1, cx, cy, n=5), .62, 1.2), "steel")], bevel=.08)

    ex, ey = 5.6, 63.7
    make("earpiece", [(slab(rrect(10.4, 11, 1.2, ex, ey, n=5), -2.6, .9), "black_plastic"), (slab(rrect(8.8, 9.2, .8, ex, ey, n=5), .9, 1.3, [rrect(4.6, 4.8, .5, ex, ey, n=4)]), "steel"),
                      (slab(rrect(4.2, 4.4, .4, ex, ey, n=4), .9, 1.45), "magnet"), (merge(box(ex - 4.6, ex - 2.6, ey - 5.4, ey - 4.7, 1.3, 1.36), box(ex + 2.6, ex + 4.6, ey - 5.4, ey - 4.7, 1.3, 1.36)), "gold")], bevel=.1)

    mx, my = 25.6, -65.4
    make("haptic-housing", [(slab(rrect(10.1, 10.1, 1.0, mx, my, n=6), 1.7, 2.0), "steel"), (slab(rrect(10.1, 10.1, 1.0, mx, my, n=6), -2.2, 1.7, [rrect(9.6, 9.6, .8, mx, my, n=6)]), "steel")], bevel=.05)
    make("haptic-coil", [(sweep(7.4, 4.2, 1.8, [(0, -1.9), (0, -1.1), (1.0, -1.1), (1.0, -1.9)], mx, my, n=6), "coil")])
    make("haptic-mass", [(slab(rrect(7.6, 8.6, .6, mx, my, n=4), -.9, 1.3, [rrect(4.4, 5.4, .4, mx, my, n=4)]), "magnet"), (merge(box(mx - 2.1, mx - .1, my - 2.6, my + 2.6, -.8, 1.2), box(mx + .1, mx + 2.1, my - 2.6, my + 2.6, -.8, 1.2)), "steel")], bevel=.1)
    make("mic-top", [(box(-8.2, -5.0, 75.2, 78.4, -.2, .75), "gold"), (cyl(.35, .75, .77, -6.6, 76.8, 12), "black_plastic")], bevel=.1)

    # upper antenna carrier: plastic with laser-structured traces plus the pressed shield plate
    up = fillet([(-14, 81), (32, 81), (34, 78), (34, 56), (30, 55), (15, 55), (13, 57), (12, 71), (-3, 71), (-4, 75), (-14, 75)], 1.2)
    scr = [circle(.9, *xray(*q), n=14) for q in L.SCREWS_PX]
    make("antenna-carrier", [(slab(up, 2.5, 3.2, [s for s in scr if all(inside(p, up) for p in s)] + [rrect(7, 5, .8, 26, 60, n=4)]), "black_plastic")], bevel=.12)
    tr = [ribbon([(-10, 79, 3.21), (4, 79, 3.21), (4, 76.4, 3.21), (16, 76.4, 3.21), (16, 79, 3.21), (30, 79, 3.21)], 1.2, 3.21, .02, 3),
          ribbon([(31, 75, 3.21), (31, 66, 3.21), (22, 66, 3.21), (22, 72, 3.21), (27, 72, 3.21)], 1.0, 3.21, .02, 3),
          ribbon([(17, 72, 3.21), (17, 60, 3.21), (21, 57.5, 3.21)], 1.0, 3.21, .02, 3)]
    make("antenna-top", [(merge(*tr), "lds")])
    pl = fillet([(4.4, 17.4), (31, 17.4), (31, 24), (33, 26), (33, 53), (14, 53), (13, 45), (4.4, 43)], 1.0)
    make("board-shield-plate", [(slab(pl, 2.62, 2.78, [s for s in scr if all(inside(p, pl) for p in s)]), "stiffener")])

    for i, q in enumerate(L.SCREWS_PX):
        x, y = xray(*q)
        z = screw_z(y)
        head = lathe([(1e-3, z + .42), (.95, z + .42), (1.15, z + .3), (1.15, z), (.6, z), (.6, z - 2.6), (.42, z - 2.9), (1e-3, z - 2.9)], x, y, 0, 24, closed=False)
        cross = [box(x - .62, x + .62, y - .12, y + .12, z + .12, z + 1), box(x - .12, x + .12, y - .62, y + .62, z + .12, z + 1)]
        if i == 0:
            first = make("screw-01", [(head, "steel")], pivot=(x, y, z), cut=cross, smooth=30)
        else:  # linked mesh: exported once, instanced by the renderer
            ob = bpy.data.objects.new("screw-%02d" % (i + 1), first.data)
            ob.location = Vector((x, y, z)) * MM
            bpy.context.scene.collection.objects.link(ob)
            PARTS[ob.name] = ob
