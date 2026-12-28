import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { create } from 'zustand';
import { useApp } from '@/app/store';
import { sfx } from '@/audio/sound';
import { carry, seating } from '@/device/pose';
import { PARTS, type GroupId } from '@/device/registry';
import { judge, PIECES } from './assembly';

interface BuildState { message: { kind: 'order' | 'place' | 'done'; piece: GroupId; missing: GroupId[] } | null; misses: number; startedAt: number; finishedAt: number; say: (m: BuildState['message']) => void; miss: () => void; reset: () => void; begin: () => void; finish: () => void }
export const useBuild = create<BuildState>((set) => ({
  message: null, misses: 0, startedAt: 0, finishedAt: 0,
  say: (message) => set({ message }),
  miss: () => set((s) => ({ misses: s.misses + 1 })),
  begin: () => set((s) => (s.startedAt ? s : { ...s, startedAt: Date.now() })),
  finish: () => set({ finishedAt: Date.now() }),
  reset: () => set({ message: null, misses: 0, startedAt: 0, finishedAt: 0 }),
}));

/** Centre of each group, so the piece hangs under the cursor rather than at the phone's origin. */
const centre = new Map<string, [number, number]>();
for (const g of PIECES) {
  const b = [1e9, -1e9, 1e9, -1e9];
  for (const p of PARTS) if (p.group === g.id) { b[0] = Math.min(b[0]!, p.bounds.min[0]); b[1] = Math.max(b[1]!, p.bounds.max[0]); b[2] = Math.min(b[2]!, p.bounds.min[1]); b[3] = Math.max(b[3]!, p.bounds.max[1]); }
  centre.set(g.id, [(b[0]! + b[1]!) * 500, (b[2]! + b[3]!) * 500]);
}
/** Lift while carried. The display goes on from the other side. */
const lift = (g: GroupId): number => (g === 'display' ? -46 : 52);

export function BuildDrag() {
  const { camera, gl } = useThree();
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const section = useApp((s) => s.section);

  useEffect(() => {
    if (section !== 'build') { carry.group = null; seating.clear(); return; }
    const aim = (e: PointerEvent): void => {
      const g = useApp.getState().carrying as GroupId | null;
      if (!g) return;
      const r = gl.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      plane.constant = -lift(g) / 10;
      if (!ray.ray.intersectPlane(plane, hit)) return;
      const c = centre.get(g)!;
      if (carry.group !== g) { carry.group = g; carry.z = lift(g); carry.shake = 0; }
      carry.x = THREE.MathUtils.clamp(hit.x * 10 - c[0], -130, 130);
      carry.y = THREE.MathUtils.clamp(hit.y * 10 - c[1], -130, 130);
    };
    const drop = (e: PointerEvent): void => {
      const s = useApp.getState();
      const g = s.carrying as GroupId | null;
      if (!g || !(e.target instanceof HTMLCanvasElement)) return;
      aim(e);
      const v = judge(g, s.installed, carry.x, carry.y);
      const b = useBuild.getState();
      if (v.ok) {
        seating.set(g, lift(g));
        carry.group = null;
        const installed = [...s.installed, g];
        s.set({ carrying: null, installed });
        b.say(null);
        if (installed.length === PIECES.length) { b.finish(); b.say({ kind: 'done', piece: g, missing: [] }); }
      } else {
        carry.shake = 1;
        sfx.refuse();
        b.miss();
        b.say({ kind: v.reason, piece: g, missing: v.missing });
      }
    };
    window.addEventListener('pointermove', aim);
    window.addEventListener('pointerup', drop);
    return () => { window.removeEventListener('pointermove', aim); window.removeEventListener('pointerup', drop); };
  }, [section, camera, gl, ray, plane, hit]);

  useFrame((_, dt) => {
    if (carry.shake > 0) carry.shake = Math.max(0, carry.shake - dt * 2.2);
    for (const [g, z] of seating) {
      const next = Math.sign(z) * Math.max(0, Math.abs(z) - dt * (60 + (52 - Math.abs(z)) * 5));
      if (next === 0) { seating.delete(g); sfx.latch(centre.get(g)![0] / 38); } else seating.set(g, next);
    }
  });
  return null;
}
