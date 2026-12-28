"""Quick look renders: python preview.py <view> <out.png>. Views: back, front, inside, exploded, cams, side."""
import json, math, os, sys
import bpy
from mathutils import Vector
H = os.path.dirname(os.path.abspath(__file__))
view, out = sys.argv[1], os.path.abspath(sys.argv[2])
bpy.ops.wm.open_mainfile(filepath=os.path.join(H, "out", "s20-ultra.blend"))
reg = {p["part_id"]: p for p in json.load(open(os.path.join(H, "..", "src", "data", "PART_REGISTRY.json"), encoding="utf-8"))["parts"]}
sc = bpy.context.scene
hide = {"inside": ("back", "coil", "screws"), "boards": ("back", "coil", "screws", "ant", "flex", "cam"), "cams": ()}.get(view, ())
for pid, p in reg.items():
    o = bpy.data.objects[pid]
    if p["group"] in hide or (view == "cams" and p["bundle"] != "optics"):
        o.hide_render = True
    if view.startswith("exploded"):
        o.location += Vector(p["explode_vector"][int(view[-1]) - 1]) * .001
    if view == "cams":
        o.location += Vector(p["bench"]) * .001
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.55, .58, .62, 1)
def area(loc, size, power):
    l = bpy.data.lights.new("a", "AREA"); l.size = size; l.energy = power
    o = bpy.data.objects.new("a", l); o.location = loc; sc.collection.objects.link(o)
    o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
area((-.25, .3, .35), .15, 4); area((.35, .1, .2), .1, 2); area((0, .1, -.4), .2, 3)
c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(c); sc.camera = c
c.data.lens = 85; c.data.clip_start = .001
pos, tgt = {"back": ((0, 0, .46), (0, 0, 0)), "front": ((0, 0, -.46), (0, 0, 0)), "inside": ((0, 0, .46), (0, 0, 0)), "boards": ((.01, .045, .2), (0, .045, 0)), "side": ((-.2, .12, .2), (0, .02, 0)),
            "cams": ((-.09, .13, .16), (-.012, .055, .008)), "exploded1": ((-.75, .35, .45), (0, 0, .05)), "exploded2": ((-.95, .4, .6), (0, 0, .09)), "exploded3": ((-1.15, .45, .7), (0, 0, .13)), "island": ((-.06, .1, .12), (-.015, .053, .004))}[view]
c.location = pos
d = Vector(tgt) - Vector(pos)
c.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
if view == "front":
    c.rotation_euler = (math.pi, 0, math.pi)
sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = False
try:
    pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "CUDA"; pr.get_devices()
    for x in pr.devices: x.use = True
    sc.cycles.device = "GPU"
except Exception as e: print(e)
sc.render.resolution_x, sc.render.resolution_y = (1100, 700) if view.startswith("exp") or view in ("cams", "boards") else (620, 1100) if view in ("back", "front", "inside") else (900, 800)
sc.view_settings.view_transform = "Standard"
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
