"""Pipeline: model -> ids -> checks -> GLB. Usage: python build.py [high|low]"""
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import lib  # noqa: E402
from lib import *  # noqa: E402,F403
import textures  # noqa: E402
import registry_source as RS  # noqa: E402

OUT = os.path.join(HERE, "out")
BUNDLE = {"back": "shell", "frame": "shell", "display": "shell"}


def bundle(pid, group):
    if pid.split("-")[0] in ("wide", "tele", "uw", "tof", "front") and group == "cam":
        return "optics"
    return BUNDLE.get(group, "internals")


def main(quality):
    t0 = time.time()
    lib.QUALITY["seg"] = {"high": 1.0, "low": 0.5}[quality]
    lib.reset()
    if quality == "high" or not os.path.exists(textures.p("chips")):
        textures.build()
    else:
        textures.chips()
    material("flex_black", (.022, .021, .02), .1, .42)
    material("flex_amber", (.72, .36, .08), .25, .4)
    material("ceramic", (.56, .47, .36), 0, .5)
    material("tin", (.75, .75, .73), 1, .28)
    import shell, display, power, board, audio, optics
    for m in (shell, display, power, board, audio, optics):
        m.build()

    errors, reg = [], []
    rows = {r[0]: r for r in RS.rows()}
    for missing in sorted(set(rows) - set(PARTS)):
        errors.append("registry id without geometry: " + missing)
    for extra in sorted(set(PARTS) - set(rows)):
        errors.append("geometry without registry id: " + extra)
    bundles = {}
    for pid, r in rows.items():
        if pid not in PARTS:
            continue
        _, name, system, group, level, status, src, mat, purpose, fact = r
        ob, me = PARTS[pid], PARTS[pid].data
        co = [v.co + ob.location for v in me.vertices]
        lo = [min(c[i] for c in co) for i in range(3)]
        hi = [max(c[i] for c in co) for i in range(3)]
        me.calc_loop_triangles()
        tris = len(me.loop_triangles)
        if tris == 0:
            errors.append("empty mesh: " + pid)
        if sum(p.area < 1e-15 for p in me.polygons) > tris * .02:
            errors.append("degenerate faces: " + pid)
        if not me.materials or any(m is None for m in me.materials):
            errors.append("missing material: " + pid)
        if not all(lo[i] - .02 <= ob.location[i] <= hi[i] + .02 for i in range(3)):
            errors.append("pivot outside part: " + pid)
        off = RS.offsets(pid, group)
        parent, _, win = RS.GROUPS[group]
        entry = {
            "part_id": pid, "part_name": name, "system": system, "parent_id": parent, "group": group, "level": int(level), "geometry_status": status,
            "source_reference": src, "material": mat, "description": purpose, "note": fact, "specs": RS.SPECS.get(pid, []), "related": RS.RELATED.get(pid, []),
            "bundle": bundle(pid, group), "pivot": [round(c, 6) for c in ob.location], "bounds": {"min": [round(c, 6) for c in lo], "max": [round(c, 6) for c in hi]},
            "explode_vector": [[round(c, 3) for c in o] for o in off], "window": list(win), "bench": list(RS.BENCH.get(pid, (0, 0, 0))), "triangles": tris,
        }
        for k in ("part_id", "part_name", "system", "parent_id", "geometry_status", "source_reference", "description"):
            ob[k] = entry[k]
        ob["pivot"] = entry["pivot"]
        ob["explode_vector"] = [c for o in off for c in o]
        reg.append(entry)
        bundles.setdefault(entry["bundle"], []).append(ob)

    rail = next(e for e in reg if e["part_id"] == "frame-rail")["bounds"]
    size = [round((rail["max"][i] - rail["min"][i]) * 1000, 2) for i in range(2)]
    depth = round(1000 * (next(e for e in reg if e["part_id"] == "back-glass")["bounds"]["max"][2] - next(e for e in reg if e["part_id"] == "display-glass")["bounds"]["min"][2]), 2)
    if abs(size[0] - 76) > .1 or abs(size[1] - 166.9) > .1 or abs(depth - 8.8) > .05:
        errors.append("body size is %s x %s" % (size, depth))
    ids = {e["part_id"] for e in reg}
    for e in reg:
        for q in e["related"]:
            if q not in ids:
                errors.append("related id does not exist: %s -> %s" % (e["part_id"], q))

    tot = sum(e["triangles"] for e in reg)
    print("quality=%s parts=%d triangles=%d body=%s x %s mm" % (quality, len(reg), tot, size, depth))
    for b, obs in bundles.items():
        print("  %-10s %3d objects %7d tris" % (b, len(obs), sum(next(e for e in reg if e["part_id"] == o.name)["triangles"] for o in obs)))
    for e in sorted(reg, key=lambda e: -e["triangles"])[:8]:
        print("   heavy:", e["part_id"], e["triangles"])
    if errors:
        print("\n".join("ERROR " + e for e in errors))
        sys.exit(1)

    os.makedirs(OUT, exist_ok=True)
    for b, obs in bundles.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in obs:
            o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "%s.%s.glb" % (b, quality)), export_format="GLB", use_selection=True, export_yup=False,
                                  export_extras=True, export_apply=False, export_animations=False, export_tangents=False)
    if quality == "high":
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "s20-ultra.blend"))
        data = {"device": "Samsung Galaxy S20 Ultra 5G", "model": "SM-G988B", "platform": "Exynos 990", "units": "metres, explode vectors in millimetres",
                "axes": "X right and Y up when facing the back, Z out of the back", "sources": RS.SOURCES, "groups": {k: {"parent_id": v[0], "window": v[2]} for k, v in RS.GROUPS.items()}, "parts": reg}
        with open(os.path.join(HERE, "..", "src", "data", "PART_REGISTRY.json"), "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
    print("done in %.1fs" % (time.time() - t0))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "high")
