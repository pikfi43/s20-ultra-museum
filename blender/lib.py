"""Geometry toolkit for the S20 Ultra pipeline.

Authoring frame (millimetres): X = right when looking at the BACK of the phone, Y = up,
Z = out of the back. Front glass outer face is z = -4.4, back glass outer face is z = +4.4.
Meshes are written in metres, and the origin of each object is its pivot.
"""
import math
import random
import bpy
import bmesh
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

MM = 0.001
QUALITY = {"seg": 1.0}
PARTS = {}      # part_id -> object
MATS = {}


def seg(n):
    return max(6, int(round(n * QUALITY["seg"] / 2)) * 2)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = "METRIC"
    s.unit_settings.scale_length = 1.0
    PARTS.clear()
    MATS.clear()


# ---------- materials ----------
def material(name, color=(0.5, 0.5, 0.5), metal=0.0, rough=0.5, alpha=1.0, image=None, orm=None, emissive=None):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    p.inputs["Alpha"].default_value = alpha
    if image:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(image, check_existing=True)
        nt.links.new(t.outputs["Color"], p.inputs["Base Color"])
        if alpha < 1 or alpha == -1:
            nt.links.new(t.outputs["Alpha"], p.inputs["Alpha"])
    if orm:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(orm, check_existing=True)
        t.image.colorspace_settings.name = "Non-Color"
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(t.outputs["Color"], sep.inputs["Color"])
        nt.links.new(sep.outputs["Green"], p.inputs["Roughness"])
        nt.links.new(sep.outputs["Blue"], p.inputs["Metallic"])
    MATS[name] = m
    return m


# ---------- 2D outlines ----------
def rrect(w, h, r, cx=0.0, cy=0.0, n=12):
    n = max(3, seg(n))
    r = max(1e-4, min(r, w / 2 - 1e-4, h / 2 - 1e-4))
    out = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        ox, oy = cx + sx * (w / 2 - r), cy + sy * (h / 2 - r)
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            out.append((ox + r * math.cos(a), oy + r * math.sin(a)))
    return out


def circle(r, cx=0.0, cy=0.0, n=32):
    n = seg(n)
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def fillet(poly, r, n=5):
    """Round every corner of a polygon (convex and concave)."""
    out, L = [], len(poly)
    for i in range(L):
        p, a, b = Vector(poly[i]), Vector(poly[i - 1]), Vector(poly[(i + 1) % L])
        u, v = (a - p), (b - p)
        rr = min(r, u.length * 0.45, v.length * 0.45)
        p0, p1 = p + u.normalized() * rr, p + v.normalized() * rr
        for k in range(n + 1):
            t = k / n
            q = p0 * (1 - t) ** 2 + p * 2 * t * (1 - t) + p1 * t * t
            out.append((q.x, q.y))
    return out


def inside(pt, poly):
    x, y = pt
    c, j = False, len(poly) - 1
    for i in range(len(poly)):
        (xi, yi), (xj, yj) = poly[i], poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c


# ---------- mesh builders: each returns (verts, faces) in mm ----------
def signed_area(p):
    return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) / 2


def slab(outline, z0, z1, holes=()):
    """Extruded polygon with real through-holes."""
    loops = [list(outline)] + [list(h) for h in holes]
    if signed_area(loops[0]) < 0:
        loops[0].reverse()
    for h in loops[1:]:
        if signed_area(h) > 0:
            h.reverse()
    flat = [p for lp in loops for p in lp]
    n = len(flat)
    verts = [(x, y, z0) for x, y in flat] + [(x, y, z1) for x, y in flat]
    faces = []
    for t in tessellate_polygon([[Vector((x, y, 0)) for x, y in lp] for lp in loops]):
        a, b, c = t
        ar = signed_area([flat[a], flat[b], flat[c]])
        if abs(ar) < 1e-9:
            continue
        if ar < 0:
            a, c = c, a
        faces.append((a + n, b + n, c + n))
        faces.append((c, b, a))
    o = 0
    for lp in loops:
        L = len(lp)
        for i in range(L):
            j = (i + 1) % L
            faces.append((o + i, o + j, o + j + n, o + i + n))
        o += L
    return verts, faces


def sweep(w, h, r, profile, cx=0.0, cy=0.0, n=14, closed=True, cap=False):
    """Sweep profile [(inset, z)] around a rounded rectangle. closed=True joins last ring to first."""
    rings = [[(x, y, z) for x, y in rrect(w - 2 * d, h - 2 * d, max(r - d, 0.05), cx, cy, n)] for d, z in profile]
    L = len(rings[0])
    verts = [v for rg in rings for v in rg]
    faces = []
    m = len(rings)
    for k in range(m if closed else m - 1):
        a, b = k * L, ((k + 1) % m) * L
        for i in range(L):
            j = (i + 1) % L
            faces.append((a + i, a + j, b + j, b + i))
    if cap:
        faces.append(tuple(reversed(range(L))))
        faces.append(tuple(range((m - 1) * L, m * L)))
    return verts, faces


def lathe(profile, cx=0.0, cy=0.0, z=0.0, n=48, axis="z", closed=True):
    """Revolve [(radius, height)]. axis 'x' lays the axis along +X (cx,cy,z is the origin)."""
    n = seg(n)
    verts, faces = [], []
    for rad, hh in profile:
        for i in range(n):
            a = 2 * math.pi * i / n
            u, v = rad * math.cos(a), rad * math.sin(a)
            verts.append((cx + u, cy + v, z + hh) if axis == "z" else (cx + hh, cy + u, z + v))
    m = len(profile)
    for k in range(m if closed else m - 1):
        a, b = k * n, ((k + 1) % m) * n
        for i in range(n):
            j = (i + 1) % n
            faces.append((a + i, a + j, b + j, b + i))
    return verts, faces


def lens(R, top, bot, edge, cx, cy, z, axis="z", n=48, rings=8):
    """Solid lens element. top / bot = sagitta of each surface (negative = concave), edge = rim thickness."""
    rings = max(4, seg(rings))
    prof = []
    for i in range(rings + 1):
        t = i / rings
        prof.append((max(R * t, 1e-4), edge / 2 + top * (1 - t * t)))
    for i in range(rings, -1, -1):
        t = i / rings
        prof.append((max(R * t, 1e-4), -edge / 2 - bot * (1 - t * t)))
    return lathe(prof, cx, cy, z, n, axis, closed=False)


def cyl(r, z0, z1, cx=0.0, cy=0.0, n=32, hole=0.0):
    return slab(circle(r, cx, cy, n), z0, z1, [circle(hole, cx, cy, n)] if hole else [])


def box(x0, x1, y0, y1, z0, z1):
    return slab([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1)


def ribbon(path, width, z, t=0.12, sub=6):
    """Flat flex: 2D polyline [(x,y)] or [(x,y,z)] with per-point width; smoothed by Catmull-Rom."""
    P = [Vector((p[0], p[1], p[2] if len(p) > 2 else z)) for p in path]
    W = width if isinstance(width, (list, tuple)) else [width] * len(P)
    pts, wid = [], []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(sub):
            s = k / sub
            pts.append(0.5 * ((2 * p1) + (p2 - p0) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (3 * p1 - p0 - 3 * p2 + p3) * s ** 3))
            wid.append(W[i] + (W[i + 1] - W[i]) * s)
    pts.append(P[-1]); wid.append(W[-1])
    verts, faces = [], []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])
        d.z = 0
        d = d.normalized() if d.length > 1e-6 else Vector((0, 1, 0))
        s = Vector((d.y, -d.x, 0)) * wid[i] / 2
        for q in (p - s, p + s):
            verts.append((q.x, q.y, q.z)); verts.append((q.x, q.y, q.z + t))
    for i in range(len(pts) - 1):
        a, b = i * 4, (i + 1) * 4
        faces += [(a + 1, a + 3, b + 3, b + 1), (a, b, b + 2, a + 2), (a, a + 1, b + 1, b), (a + 2, b + 2, b + 3, a + 3)]
    e = (len(pts) - 1) * 4
    faces += [(0, 2, 3, 1), (e, e + 1, e + 3, e + 2)]
    return verts, faces


def spiral(r0, r1, turns, cx, cy, z, wire, t, per=56):
    N = int(turns * seg(per))
    path_v, faces = [], []
    for i in range(N + 1):
        a = 2 * math.pi * turns * i / N
        r = r0 + (r1 - r0) * i / N
        for dr, dz in ((-wire / 2, 0), (wire / 2, 0), (wire / 2, t), (-wire / 2, t)):
            path_v.append((cx + (r + dr) * math.cos(a), cy + (r + dr) * math.sin(a), z + dz))
    for i in range(N):
        a, b = i * 4, i * 4 + 4
        for k in range(4):
            j = (k + 1) % 4
            faces.append((a + k, b + k, b + j, a + j))
    faces += [(0, 1, 2, 3), (N * 4 + 3, N * 4 + 2, N * 4 + 1, N * 4)]
    return path_v, faces


def merge(*geos):
    V, F = [], []
    for v, f in geos:
        o = len(V)
        V += v
        F += [tuple(i + o for i in q) for q in f]
    return V, F


# ---------- objects ----------
def make(part_id, layers, pivot=None, bevel=0.0, bevel_seg=1, smooth=32, uv=None, cut=None, uv_mats=None):
    """layers: [(geometry, material_name)]. uv: (x0, x1, y0, y1) planar projection in mm."""
    me = bpy.data.meshes.new(part_id)
    V, F, M = [], [], []
    names = []
    for geo, mat in layers:
        if mat not in names:
            names.append(mat)
        o = len(V)
        V += geo[0]
        F += [tuple(i + o for i in q) for q in geo[1]]
        M += [names.index(mat)] * len(geo[1])
    xs, ys, zs = zip(*V)
    if pivot is None:
        pivot = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (min(zs) + max(zs)) / 2)
    me.from_pydata([((x - pivot[0]) * MM, (y - pivot[1]) * MM, (z - pivot[2]) * MM) for x, y, z in V], [], F)
    for i, n in enumerate(names):
        me.materials.append(MATS[n])
    for p, k in zip(me.polygons, M):
        p.material_index = k
    ob = bpy.data.objects.new(part_id, me)
    ob.location = Vector(pivot) * MM
    bpy.context.scene.collection.objects.link(ob)

    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-8)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-8)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()

    if cut:
        _boolean(ob, cut, pivot)
    if bevel:
        md = ob.modifiers.new("bevel", "BEVEL")
        md.width = bevel * MM
        md.segments = bevel_seg
        md.limit_method = "ANGLE"
        md.angle_limit = math.radians(40)
        _apply(ob)
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=2e-7)
        bm.to_mesh(ob.data)
        bm.free()
    me = ob.data
    if uv:
        _planar_uv(ob, uv, pivot)
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(smooth))
    PARTS[part_id] = ob
    return ob


def _apply(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    new = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    ob.modifiers.clear()
    ob.data = new


def _boolean(ob, geos, pivot):
    me = bpy.data.meshes.new("cut")
    V, F = merge(*geos)
    me.from_pydata([((x - pivot[0]) * MM, (y - pivot[1]) * MM, (z - pivot[2]) * MM) for x, y, z in V], [], F)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    c = bpy.data.objects.new("cut", me)
    c.location = ob.location
    bpy.context.scene.collection.objects.link(c)
    md = ob.modifiers.new("cut", "BOOLEAN")
    md.operation = "DIFFERENCE"
    md.solver = "EXACT"
    md.object = c
    bpy.context.view_layer.update()
    _apply(ob)
    bpy.data.objects.remove(c)


def _planar_uv(ob, uv, pivot):
    x0, x1, y0, y1 = uv
    me = ob.data
    lay = me.uv_layers.new(name="UVMap") if not me.uv_layers else me.uv_layers[0]
    for p in me.polygons:
        flip = p.normal.z < -0.5
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co / MM
            u = (c.x + pivot[0] - x0) / (x1 - x0)
            v = (c.y + pivot[1] - y0) / (y1 - y0)
            lay.data[li].uv = (u, v)


def xray(px, py):
    """Pixel in the rotated X-ray reference -> mm in the authoring frame (8.87 x 8.81 px/mm)."""
    return (px - 355) / 8.87, (748.5 - py) / 8.81


def rng(seed):
    return random.Random(seed)


def scatter(poly, keep, count, z, side, seed):
    """Passives (0402 / 0201 / tantalum style) placed inside poly and outside keep-out boxes."""
    R = rng(seed)
    xs, ys = [p[0] for p in poly], [p[1] for p in poly]
    placed, body, ends = list(keep), [], []
    kinds = [(1.0, 0.5, 0.45), (0.62, 0.32, 0.3), (0.62, 0.32, 0.3), (1.6, 0.85, 0.65), (0.45, 0.25, 0.22)]
    tries = 0
    n = 0
    while n < count and tries < count * 40:
        tries += 1
        l, w, h = R.choice(kinds)
        if R.random() < 0.5:
            l, w = w, l
        x = round(R.uniform(min(xs), max(xs)) / 0.35) * 0.35
        y = round(R.uniform(min(ys), max(ys)) / 0.35) * 0.35
        b = (x - l / 2 - .12, x + l / 2 + .12, y - w / 2 - .12, y + w / 2 + .12)
        if not all(inside(c, poly) for c in ((b[0] - .3, b[2] - .3), (b[1] + .3, b[2] - .3), (b[0] - .3, b[3] + .3), (b[1] + .3, b[3] + .3))):
            continue
        if any(b[0] < q[1] and b[1] > q[0] and b[2] < q[3] and b[3] > q[2] for q in placed):
            continue
        placed.append(b)
        z0, z1 = (z, z + h) if side > 0 else (z - h, z)
        e = 0.24 * max(l, w)
        if l >= w:
            body.append(box(x - l / 2 + e, x + l / 2 - e, y - w / 2 + .02, y + w / 2 - .02, z0, z1))
            ends += [box(x - l / 2, x - l / 2 + e, y - w / 2, y + w / 2, z0, z1), box(x + l / 2 - e, x + l / 2, y - w / 2, y + w / 2, z0, z1)]
        else:
            body.append(box(x - l / 2 + .02, x + l / 2 - .02, y - w / 2 + e, y + w / 2 - e, z0, z1))
            ends += [box(x - l / 2, x + l / 2, y - w / 2, y - w / 2 + e, z0, z1), box(x - l / 2, x + l / 2, y + w / 2 - e, y + w / 2, z0, z1)]
        n += 1
    return merge(*body), merge(*ends)
