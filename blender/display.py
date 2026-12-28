"""Display module, layer by layer."""
from lib import *
from shell import glass_shell, tex, W, H, R

PH = (0.0, 77.0)   # punch hole centre


def build():
    material("oled", (.004, .004, .005), 0, .25)
    material("touch", (.55, .62, .7), .2, .15, alpha=.35)
    material("cushion", (.05, .05, .055), 0, .95)
    material("copper", (.86, .5, .33), 1, .36)
    material("chip_bare", (.05, .052, .058), .1, .35)
    material("gold", (.86, .64, .3), 1, .3)
    material("stiffener", (.72, .72, .7), .9, .4)
    material("flex_display", image=tex("flex_display"), rough=.5)
    w, h, r = W - 4.8, H - 6.2, R - 2.6
    ph = lambda q: circle(q, *PH, n=28)
    rim, plate = glass_shell(-1, 2.95, .55)
    make("display-glass", [(rim, "front_rim"), (plate, "front_glass")], pivot=(0, 0, -3.9), smooth=40)
    make("touch-layer", [(slab(rrect(w, h, r), -3.82, -3.78, [ph(2.1)]), "touch")])
    make("amoled-panel", [(slab(rrect(w, h, r), -3.76, -3.62, [ph(2.1)]), "oled")], uv=(-w / 2, w / 2, -h / 2, h / 2))
    make("display-cushion", [(slab(rrect(w - 1.6, h - 1.6, r - .5), -3.6, -3.48, [ph(2.4), rrect(5, 2, .6, 5.6, 73.6, n=4)]), "cushion")])
    fp = rrect(12.4, 10.4, .8, 0, -40.8, n=4)
    make("display-copper", [(slab(rrect(w - 2.4, h - 2.4, r - .8), -3.46, -3.40, [ph(2.8), rrect(6, 2.6, .8, 5.6, 73.6, n=4), fp,
                             fillet([(-24, 66), (-13, 66), (-13, 73), (-21, 75), (-25, 72)], 1.2), rrect(4, 9, .8, -21, 57, n=4)]), "copper")])
    make("fingerprint-sensor", [(box(-4.5, 4.5, -45, -37, -3.46, -3.36), "chip_bare"), (box(4.5, 5.6, -44, -38, -3.44, -3.38), "gold"),
                                (ribbon([(5.4, -41), (9, -41), (11.5, -45), (11.5, -53)], 3.2, -3.36, .07), "flex_amber")])
    # driver flex folded behind the lower edge, controllers and the long tail to the main board
    drv = [box(-28.5, -6.5, -67.8, -59.2, 1.62, 1.72)]
    make("display-driver-flex", [(merge(*drv), "flex_black"),
                                 (merge(box(-27.8, -21.4, -67.2, -60.2, 1.72, 2.2)), "chip_bare"),
                                 (merge(*[box(-19.6 + i * 1.9, -18.4 + i * 1.9, -61.6 - j * 1.6, -60.9 - j * 1.6, 1.72, 2.1) for i in range(6) for j in range(4)]), "ceramic")])
    make("display-flex", [(ribbon([(-9.7, 23.5, 2.4), (-9.7, 19, 2.5), (-11.2, 0, 2.84), (-13.4, -25, 2.84), (-13.5, -52, 2.84), (-13.5, -60.4, 1.9)], [12.4, 12.4, 12.4, 13.4, 12.8, 12.8], 2.8, .1, 10), "flex_display"),
                          (box(-16.2, -3.2, 21.6, 24.4, 2.46, 2.8), "stiffener")], uv=None)
    ribbon_uv("display-flex", -61, 24, lambda y: -9.7 - max(0, min(1, (19 - y) / 44)) * 3.8, 13)


def ribbon_uv(pid, y0, y1, cx, w):
    """Length along v, width along u, following the bend of the flex."""
    ob = PARTS[pid]
    me = ob.data
    lay = me.uv_layers.new(name="UVMap")
    ox, oy = ob.location.x / MM, ob.location.y / MM
    for lp in me.loops:
        c = me.vertices[lp.vertex_index].co / MM
        x, y = c.x + ox, c.y + oy
        lay.data[lp.index].uv = ((x - cx(y)) / w + .5, (y - y0) / (y1 - y0))
