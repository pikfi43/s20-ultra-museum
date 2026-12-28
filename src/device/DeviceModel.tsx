import { Bvh } from '@react-three/drei';
import { useFrame, useLoader, useThree, type ThreeEvent } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { goal, live, stepLive } from '@/animations/live';
import { loadStep } from '@/app/loading';
import { useApp, type AppState } from '@/app/store';
import { sfx } from '@/audio/sound';
import { lookFor } from './looks';
import { MaterialSet, shared, type Look } from './materials';
import { carry, currentOffset, SCALE, seating } from './pose';
import { partById, type Bundle, type Part } from './registry';
import { screenUniforms } from './screen';

export interface Unit { part: Part; group: THREE.Group; meshes: THREE.Mesh[]; look: Look | null }
const units = new Map<string, Unit>();
export const unitsOf = (group: Part['group']): Unit[] => [...units.values()].filter((u) => u.part.group === group);
export const allUnits = (): Unit[] => [...units.values()];
/** The one material set in use, for the warm-up. */
export const dressed = { set: null as MaterialSet | null };
export const loadedBundles = new Set<Bundle>();
const MODES = { off: 0, home: 1, boot: 2, colour: 3 } as const;

let ktx2: KTX2Loader | null = null;
function useBundle(bundle: Bundle, tier: 'high' | 'low'): GLTF {
  const gl = useThree((s) => s.gl);
  return useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/${bundle}.${tier}.glb`, (l) => {
    ktx2 ??= new KTX2Loader().setTranscoderPath(`${import.meta.env.BASE_URL}basis/`).detectSupport(gl);
    l.setKTX2Loader(ktx2);
    l.setMeshoptDecoder(MeshoptDecoder);
  }, (e) => { if (bundle === 'shell' && e.lengthComputable) loadStep(0.35 + 0.65 * (e.loaded / e.total)); });
}

/** Read by the automated checks: how far every loaded part is from its assembled position, in mm. */
(window as unknown as { __probe: () => { parts: number; maxOffset: number; explode: number } }).__probe = () => {
  let maxOffset = 0;
  for (const u of units.values()) maxOffset = Math.max(maxOffset, u.group.position.distanceTo(new THREE.Vector3(...(u.part.pivot as [number, number, number]))) * 1000);
  return { parts: units.size, maxOffset, explode: live.explode };
};

/** The optimiser drops UVs of untextured meshes. The screen is flat, so its UVs follow from its outline. */
function planarUv(g: THREE.BufferGeometry): void {
  if (g.getAttribute('uv')) return;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const p = g.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getX(i) - min.x) / (max.x - min.x);
    uv[i * 2 + 1] = (p.getY(i) - min.y) / (max.y - min.y);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function DeviceBundle({ bundle, tier, materials, onReady }: { bundle: Bundle; tier: 'high' | 'low'; materials: MaterialSet; onReady: () => void }) {
  const gltf = useBundle(bundle, tier);
  const { root, own } = useMemo(() => {
    const g = new THREE.Group();
    const own: Unit[] = [];
    for (const child of [...gltf.scene.children]) {
      const part = partById.get(child.name) ?? partById.get(String(child.userData.part_id));
      if (!part) continue;
      // Compression may leave its own transform on the node, so the pivot lives on a wrapper.
      const holder = new THREE.Group();
      holder.name = part.part_id;
      holder.position.set(...(part.pivot as [number, number, number]));
      const node = child.clone(true);
      node.position.sub(holder.position);
      holder.add(node);
      const meshes: THREE.Mesh[] = [];
      node.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.userData.partId = part.part_id;
        o.userData.base = materials.dress(o.material as THREE.Material);
        o.material = o.userData.base;
        const name = (o.userData.base as THREE.Material).name;
        if (name === 'oled') planarUv(o.geometry);
        if (name === 'front_glass' || name === 'window') o.renderOrder = 5;
        meshes.push(o);
      });
      // Everything inside a part is rigid: matrices are worked out here once, and later only for parts that move.
      holder.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
      g.add(holder);
      own.push({ part, group: holder, meshes, look: null });
    }
    return { root: g, own };
  }, [gltf, materials]);
  useLayoutEffect(() => {
    for (const u of own) { u.look = null; units.set(u.part.part_id, u); }
    loadedBundles.add(bundle);
    onReady();
    return () => {
      for (const u of own) if (units.get(u.part.part_id) === u) units.delete(u.part.part_id);
      loadedBundles.delete(bundle);
    };
  }, [bundle, own, onReady]);
  return (
    <Bvh firstHitOnly>
      <primitive object={root} />
    </Bvh>
  );
}

function applyLooks(s: AppState, closed: boolean, materials: MaterialSet): void {
  for (const u of units.values()) {
    const look = lookFor(u.part, s, closed);
    if (look === u.look) continue;
    u.look = look;
    u.group.visible = look !== 'hide';
    if (look === 'hide') continue;
    for (const m of u.meshes) m.material = materials.variant(m.userData.base as THREE.Material, look);
  }
}

const CALM = window.matchMedia('(prefers-reduced-motion: reduce)');
const PICKABLE = new Set(['device', 'disassemble', 'engineering', 'camera', 'display']);

export function DeviceModel({ onShell }: { onShell: () => void }) {
  const quality = useApp((s) => s.quality);
  const finish = useApp((s) => s.finish);
  const tier = quality === 'performance' ? 'low' : 'high';
  const root = useRef<THREE.Group>(null!);
  const materials = useMemo(() => new MaterialSet(), []);
  useEffect(() => { dressed.set = materials; }, [materials]);
  const [internals, setInternals] = useState(false);
  const dirty = useRef(true);
  const wasClosed = useRef(true);
  const settled = useRef(false);
  const mark = useCallback(() => { dirty.current = true; }, []);
  const shellReady = useCallback(() => {
    dirty.current = true;
    onShell();
    window.setTimeout(() => setInternals(true), 250); // boards and flexes come after the first picture
  }, [onShell]);

  useEffect(() => useApp.subscribe((s, p) => {
    dirty.current = true;
    if (s.section === p.section) return;
    // A piece still in hand, or on its way to its seat, goes home when the visitor leaves the build room.
    carry.group = null;
    seating.clear();
    settled.current = false;
  }), []);
  useEffect(() => { materials.setFinish(finish); }, [finish, materials, internals]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const s = useApp.getState();
    const moving = stepLive(dt);
    shared.time.value += dt;
    screenUniforms.uTime.value += dt;
    screenUniforms.uMode.value = MODES[s.screen];
    screenUniforms.uOn.value = live.screen;
    shared.absorb.value = 1.75 * Math.pow(0.12, live.energy);

    materials.setEnvironment(state.scene.environment, state.scene.environmentRotation);
    materials.setGlow(Math.min(1, Math.max(live.bench, live.compare, live.explode)), live.layers);
    const closed = live.explode < 0.004 && live.glass < 0.01;
    if (closed !== wasClosed.current) {
      wasClosed.current = closed;
      dirty.current = true;
    }
    if (dirty.current) {
      dirty.current = false;
      applyLooks(s, closed, materials);
    }

    // Idle turntable on the opening screen; elsewhere the phone eases back to the nearest full turn.
    const g = root.current;
    if (s.section === 'overview' || (s.section === 'studio' && goal.spin > 0)) {
      g.rotation.y += dt * (s.section === 'overview' ? 0.22 : 0.3) * (CALM.matches ? 0 : 1);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, s.section === 'overview' ? -state.pointer.y * 0.07 : 0, 3, dt);
      g.rotation.z = THREE.MathUtils.damp(g.rotation.z, s.section === 'overview' ? -0.1 : 0, 3, dt);
    } else {
      const turn = Math.round(g.rotation.y / (2 * Math.PI)) * 2 * Math.PI;
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, turn, 5, dt);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, 0, 5, dt);
      g.rotation.z = THREE.MathUtils.damp(g.rotation.z, 0, 5, dt);
    }
    if (live.buzz > 0.01) g.position.x = Math.sin(state.clock.elapsedTime * 95) * 0.012 * live.buzz;
    else g.position.x = 0;

    if (moving || dirty.current || s.section === 'build' || live.tone > 0.001 || live.buzz > 0.001 || !settled.current) {
      settled.current = !moving;
      const o: [number, number, number] = [0, 0, 0];
      for (const u of units.values()) {
        currentOffset(u.part, o);
        const v = u.part.pivot;
        const [x, y, z] = [v[0]! + o[0] * 0.001, v[1]! + o[1] * 0.001, v[2]! + o[2] * 0.001];
        const at = u.group.position;
        if (at.x === x && at.y === y && at.z === z) continue;
        at.set(x, y, z);
        u.group.updateMatrix();
        u.group.matrixWorldNeedsUpdate = true;
      }
    }
    const pose = `${g.rotation.x.toFixed(6)},${g.rotation.y.toFixed(6)},${g.rotation.z.toFixed(6)},${g.position.x.toFixed(6)}`;
    if (pose !== posed.current || g.matrixAutoUpdate) {
      posed.current = pose;
      g.matrixAutoUpdate = false;
      g.updateMatrix();
      g.matrixWorldNeedsUpdate = true;
    }
    g.updateMatrixWorld();
    shared.deviceInverse.value.copy(g.matrixWorld).invert();
  });
  const posed = useRef('');

  const idOf = (e: ThreeEvent<PointerEvent | MouseEvent>): string | null => (e.object.userData.partId as string | undefined) ?? null;
  const interactive = useApp((s) => PICKABLE.has(s.section));
  return (
    <group
      ref={root}
      scale={SCALE}
      onPointerMove={interactive ? (e) => {
        e.stopPropagation();
        const id = idOf(e);
        if (e.buttons === 0 && useApp.getState().hovered !== id) useApp.getState().set({ hovered: id });
      } : undefined}
      onPointerOut={interactive ? () => useApp.getState().set({ hovered: null }) : undefined}
      onClick={interactive ? (e) => {
        e.stopPropagation();
        if (e.delta > 5) return;
        const s = useApp.getState();
        const id = idOf(e);
        if (!id) return;
        sfx.pick(id);
        s.select(s.selected === id ? null : id);
      } : undefined}
    >
      <Suspense fallback={null}>
        <DeviceBundle bundle="shell" tier={tier} materials={materials} onReady={shellReady} />
      </Suspense>
      <Suspense fallback={null}>
        <DeviceBundle bundle="optics" tier={tier} materials={materials} onReady={mark} />
      </Suspense>
      {internals && (
        <Suspense fallback={null}>
          <DeviceBundle bundle="internals" tier={tier} materials={materials} onReady={mark} />
        </Suspense>
      )}
    </group>
  );
}
