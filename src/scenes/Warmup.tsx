import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useApp } from '@/app/store';
import { allUnits } from '@/device/DeviceModel';
import type { MaterialSet, Look } from '@/device/materials';
import { PARTS } from '@/device/registry';

const LOOKS: Look[] = ['normal', 'hot', 'ghost', 'xray', 'heat'];
const PER_FRAME = 5;

/**
 * Builds shaders and uploads geometry a little at a time while the visitor looks at the first screen.
 * Without it each room does that work in one long frame at the start of its own animation.
 */
export function Warmup({ materials }: { materials: () => MaterialSet | null }) {
  const { gl, camera } = useThree();
  const quality = useApp((s) => s.quality);
  const job = useRef({ step: 'wait' as 'wait' | 'made' | 'compiling' | 'upload' | 'done', wait: 0, next: 0, meshes: [] as THREE.Mesh[] });
  const target = useRef<THREE.WebGLRenderTarget | null>(null);
  useEffect(() => {
    job.current = { step: 'wait', wait: 0, next: 0, meshes: [] };
    return () => { target.current?.dispose(); target.current = null; };
  }, [quality]);

  useFrame(() => {
    const j = job.current;
    const set = materials();
    if (j.step === 'done' || j.step === 'compiling' || !set) return;
    const units = allUnits();
    if (units.length < PARTS.length) return;
    if (j.step === 'wait') {
      if (++j.wait < 40) return; // the entrance animation goes first
      const seen = new Set<THREE.Material>();
      for (const u of units) for (const m of u.meshes) for (const look of LOOKS) {
        const mat = set.variant(m.userData.base as THREE.Material, look);
        if (look !== 'normal' && seen.has(mat)) continue;
        seen.add(mat);
        const copy = new THREE.Mesh(m.geometry, mat);
        copy.frustumCulled = false;
        copy.renderOrder = j.meshes.length;
        j.meshes.push(copy);
      }
      j.step = 'made'; // the next frame hands the reflection map to the new variants
      return;
    }
    // Shaders depend on where they draw: effects use an offscreen linear buffer, the light profile the canvas itself.
    const offscreen = quality !== 'performance';
    if (offscreen) target.current ??= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    const room = new THREE.Scene();
    room.add(new THREE.DirectionalLight());
    const before = gl.getRenderTarget();
    gl.setRenderTarget(offscreen ? target.current : null);
    if (j.step === 'made') {
      j.step = 'compiling';
      room.add(...j.meshes);
      void gl.compileAsync(room, camera).then(() => { if (job.current === j) j.step = 'upload'; }, () => { j.step = 'done'; });
    } else {
      room.add(...j.meshes.slice(j.next, j.next + PER_FRAME));
      if (!offscreen) gl.setViewport(0, 0, 4, 4);
      gl.render(room, camera);
      if (!offscreen) { const s = gl.getSize(new THREE.Vector2()); gl.setViewport(0, 0, s.x, s.y); }
      j.next += PER_FRAME;
      if (j.next >= j.meshes.length) { j.step = 'done'; j.meshes = []; (window as unknown as { __warm: boolean }).__warm = true; }
    }
    gl.setRenderTarget(before);
  });
  return null;
}
