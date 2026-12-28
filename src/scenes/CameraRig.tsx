import { CameraControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type CameraControlsImpl from 'camera-controls';
import { live } from '@/animations/live';
import { panelBeside, TOUCH } from '@/app/input';
import { useApp, type AppState } from '@/app/store';
import { worldCentre } from '@/device/pose';
import { getPart, sizeOf } from '@/device/registry';
import { fitted, frameLab, freeArea, zoomBack } from './framing';
import { zoomPose } from './zoomPath';

type V = [number, number, number];
interface Pose { dir: V; target: V; dist: number }

/** View requests from the interface: front, back, side, or "frame this part". */
export const rig = { controls: null as CameraControlsImpl | null, face: (_: 'front' | 'back' | 'side' | 'port') => {}, reset: () => {}, focus: (_: string) => {}, capture: () => '' };

const TIMELINE_POSES: Pose[] = [
  { dir: [-0.45, 0.2, 1], target: [-1.5, 5.3, 0.4], dist: 19 }, { dir: [-0.8, -0.1, 0.8], target: [-1.8, 4.2, 0.4], dist: 15 }, { dir: [0.5, 0.1, -1], target: [0, 0, 0], dist: 42 },
  { dir: [0.5, 0.35, 1], target: [0, 0, 0], dist: 44 }, { dir: [0, 0.05, -1], target: [0, 1, 0], dist: 38 }, { dir: [-0.6, 0.25, 1], target: [0, 1, 0], dist: 42 }, { dir: [0.7, 0.2, 0.9], target: [0, 0, 0], dist: 46 },
];
export const timelineIndex = { value: 0 };

function poseFor(s: AppState): Pose {
  switch (s.section) {
    case 'overview': return { dir: [0, 0.03, 1], target: [0.6, -2.3, 0], dist: 52 };
    case 'device': return s.view === 'xray' ? { dir: [0, 0, 1], target: [0, 0, 0], dist: 43 } : s.view === 'cut' ? { dir: [0.75, 0.25, 0.75], target: [0, 0, 0], dist: 38 } : { dir: [-0.55, 0.22, 1], target: [0, 0, 0], dist: 44 };
    case 'disassemble': return { dir: [-0.95, 0.42, 0.72], target: [0, 0, 0], dist: 46 };
    case 'camera': {
      if (s.camCompare) return { dir: [-0.25, 0.3, 1], target: [-0.9, 3.6, 0.2], dist: 21 };
      const m: Record<AppState['camModule'], Pose> = {
        wide: { dir: [-1, 0.32, 0.55], target: [-2.36, 5.5, 1.1], dist: 17 }, tele: { dir: [-0.35, 0.75, 0.9], target: [-1.25, 3.85, 0.45], dist: 16 },
        uw: { dir: [-1, 0.32, 0.6], target: [-2.36, 6.93, 0.9], dist: 11.5 }, tof: { dir: [-0.9, 0.35, 0.8], target: [-0.7, 5.8, 0.8], dist: 11 },
      };
      return m[s.camModule];
    }
    case 'display': return { dir: [0.72, 0.18, -0.95], target: [0, 0, -1.2], dist: 42 };
    case 'engineering':
      return { chip: { dir: [0.75, 0.55, -1] as V, target: [1.6, 3.2, -0.6] as V, dist: 15 }, cooling: { dir: [0.12, 0.05, 1] as V, target: [0, 0, 0] as V, dist: 42 }, battery: { dir: [-0.55, 0.3, 1] as V, target: [0, -0.8, 0] as V, dist: 36 },
        audio: { dir: [-0.4, 0.2, 1] as V, target: [0, 0, 0] as V, dist: 40 }, radio: { dir: [-0.5, 0.2, 1] as V, target: [0, 0, 0] as V, dist: 48 } }[s.topic];
    case 'build': return { dir: [-0.35, 0.28, 1], target: [0, 0, 1], dist: 50 };
    case 'studio': return s.studio === 'macro' ? { dir: [-0.7, 0.25, 0.75], target: [-1.5, 5.3, 0.6], dist: 11 } : { dir: [-0.6, 0.15, 1], target: [0, 0, 0], dist: 42 };
    case 'timeline': return TIMELINE_POSES[timelineIndex.value] ?? TIMELINE_POSES[0]!;
    case 'arena': return { dir: [0, 0, 1], target: [0, 0, 0], dist: 52 };
    default: return { dir: [0, 0, 1], target: [0, 0, 0], dist: 44 };
  }
}

/** Which state changes should move the camera on their own. */
const poseKey = (s: AppState): string => [s.section, s.section === 'device' ? s.view : '', s.section === 'camera' ? s.camModule + s.camCompare : '', s.section === 'engineering' ? s.topic : '', s.section === 'studio' ? `${s.studio === 'macro'}${s.uiHidden}` : ''].join('|');

export function CameraRig() {
  const ref = useRef<CameraControlsImpl>(null);
  const key = useApp(poseKey);
  const { camera, size, gl, scene, setEvents } = useThree();
  const first = useRef(true);
  const lastExplode = useRef(0);
  const zooming = useRef(false);

  // A narrow window sees less of the phone, so step back until it fits.
  const beside = panelBeside(size.width, size.height);
  const fit = !beside ? Math.max(1, 0.92 / (size.width / size.height)) * (size.width < 520 ? 0.78 : 0.9) : Math.max(1, 1.25 / (size.width / size.height));

  // Labs also follow the window itself. A phone's height changes with the browser's bars, which must not move the view.
  const refit = fitted(useApp.getState(), size.width, size.height) ? `${size.width}${TOUCH ? '' : `x${size.height}`}` : '';

  /** The room's own view; labs fit it to whatever they are showing. */
  const labPose = useRef<Pose | null>(null);
  const home = (): Pose => (labPose.current = poseFor(useApp.getState()));

  const move = (p: Pose, smooth: boolean): void => {
    const c = ref.current;
    if (!c) return;
    const s = useApp.getState();
    const lab = p === labPose.current && fitted(s, size.width, size.height) ? frameLab(s, p.dir, 28, size.width, size.height) : null;
    if (lab) {
      const at = new THREE.Vector3(...p.dir).normalize().multiplyScalar(lab.dist).add(new THREE.Vector3(...lab.target));
      c.maxDistance = lab.dist * 1.8;
      c.smoothTime = 0.65;
      void c.setLookAt(at.x, at.y, at.z, ...lab.target, smooth);
      return;
    }
    const d = new THREE.Vector3(...p.dir).normalize().multiplyScalar(p.dist * fit * (size.height < 600 && useApp.getState().section === 'overview' ? 1.32 : 1)).add(new THREE.Vector3(...p.target));
    // Far enough to see everything, never so far that the phone is a dot.
    c.maxDistance = s.section === 'disassemble' ? 145 * fit : Math.max(30, d.distanceTo(new THREE.Vector3(...p.target)) * 1.6);
    c.smoothTime = 0.65;
    void c.setLookAt(d.x, d.y, d.z, ...p.target, smooth);
  };

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.normalizeRotations();
    move(home(), !first.current);
    first.current = false;
    lastExplode.current = -1;
  }, [key, fit, refit]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    rig.controls = ref.current;
    (window as unknown as { __view: () => { distance: number; x: number; y: number } }).__view = () => { const t = ref.current!.getTarget(new THREE.Vector3()); return { distance: ref.current!.distance, x: t.x, y: t.y }; };
    rig.reset = () => { lastExplode.current = -1; move(home(), true); };
    rig.face = (f) => {
      const p: Pose = { dir: { front: [0, 0, -1], back: [0, 0, 1], side: [-1, 0, 0.02], port: [0.05, -1, 0.25] }[f] as V, target: f === 'port' ? [0, -7, 0] : [0, 0, 0], dist: f === 'port' ? 18 : 43 };
      if (f !== 'port') labPose.current = p; // whole-phone views are fitted like the room's own
      move(p, true);
    };
    rig.focus = (id) => {
      const c = ref.current;
      if (!c) return;
      const p = worldCentre(id);
      const big = Math.max(...sizeOf(getPart(id)));
      c.smoothTime = 0.5;
      void c.moveTo(p.x, p.y, p.z, true);
      void c.dollyTo(THREE.MathUtils.clamp(big * 0.36, 3.2, 46) * fit, true);
    };
    rig.capture = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL('image/png');
    };
  });

  // Hands on: a short glide instead of the slow move between rooms, no picking while dragging, and a cursor that says what a press does.
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    let held = false;
    const cursor = (): void => {
      const s = useApp.getState();
      gl.domElement.style.cursor = held || s.carrying ? 'grabbing' : s.section === 'zoom' ? 'ns-resize' : s.hovered ? 'pointer' : 'grab';
    };
    const control = (): void => {
      c.smoothTime = 0.26;
      if (held || c.currentAction === 0) return; // the wheel has no matching end
      held = true;
      setEvents({ enabled: false });
      useApp.getState().set({ hovered: null });
      cursor();
    };
    const end = (): void => { held = false; setEvents({ enabled: true }); cursor(); };
    c.setBoundary(new THREE.Box3(new THREE.Vector3(-8, -10, -14), new THREE.Vector3(8, 10, 26)));
    c.addEventListener('control', control);
    c.addEventListener('controlend', end);
    cursor();
    const off = useApp.subscribe(cursor);
    return () => { off(); end(); c.removeEventListener('control', control); c.removeEventListener('controlend', end); };
  }, [gl, setEvents]);

  // The panel covers part of the canvas: shift the optical centre so the phone sits in what is left.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const apply = (): void => {
      const s = useApp.getState();
      const wide = panelBeside(size.width, size.height);
      const low = wide && size.height <= 500;
      const none = s.uiHidden || s.section === 'overview';
      const dx = none ? 0 : wide ? Math.min(200, size.width * (low ? 0.21 : 0.13)) : 0;
      const dy = none ? (low ? size.height * 0.12 : wide ? 0 : size.height * (size.height < 600 ? 0.17 : 0.13)) : !wide && s.section === 'zoom' ? size.height / 2 - freeArea(size.width, size.height).cy : low ? size.height * (s.section === 'disassemble' ? 0.14 : 0.03) : wide ? (s.section === 'disassemble' ? size.height * 0.1 : 0) : size.height * 0.2;
      if (fitted(s, size.width, size.height)) {
        const f = freeArea(size.width, size.height);
        cam.setViewOffset(size.width, size.height, size.width / 2 - f.cx, size.height / 2 - f.cy, size.width, size.height);
        cam.updateProjectionMatrix();
        return;
      }
      cam.setViewOffset(size.width, size.height, dx, dy, size.width, size.height);
      cam.updateProjectionMatrix();
    };
    apply();
    return useApp.subscribe((s, p) => { if (s.section !== p.section || s.uiHidden !== p.uiHidden || s.studio !== p.studio) apply(); });
  }, [camera, size]);

  useFrame(() => {
    const c = ref.current;
    if (!c) return;
    const s = useApp.getState();
    const cam = camera as THREE.PerspectiveCamera;
    if (s.section === 'zoom') {
      zooming.current = true;
      c.enabled = false;
      const z = zoomPose(live.zoomPath);
      z.dist *= zoomBack(live.zoomPath, size.width, size.height);
      cam.position.set(z.x + z.lean * z.dist, z.y + z.lean * 0.35 * z.dist, z.z + z.dist * Math.sqrt(1 - z.lean * z.lean));
      cam.up.set(0, 1, 0);
      cam.lookAt(z.x, z.y, z.z);
      cam.near = Math.max(1e-6, z.dist * 0.08);
      cam.far = Math.max(0.02, z.dist * 60);
      cam.updateProjectionMatrix();
      return;
    }
    if (zooming.current) {
      zooming.current = false;
      const p = home();
      void c.setLookAt(0, 0, 90, 0, 0, 0, false);
      move(p, true);
    }
    c.enabled = s.section !== 'build' || s.carrying === null;
    // Keep the whole stack framed while it opens, without taking rotation away from the visitor.
    if (s.section === 'disassemble' && !s.selected && Math.abs(live.explode - lastExplode.current) > 0.002) {
      lastExplode.current = live.explode;
      const e = live.explode;
      const cz = e <= 1 ? 6.2 * e : e <= 2 ? 6.2 + 3.6 * (e - 1) : 9.8 + 3.4 * (e - 2);
      const dist = (e <= 1 ? 46 + 28 * e : e <= 2 ? 74 + 20 * (e - 1) : 94 + 17 * (e - 2)) * fit;
      c.smoothTime = 0.3;
      void c.moveTo(0, 0, cz, true);
      void c.dollyTo(dist, true);
    }
    const d = c.distance;
    // Close up, the same swipe turns the phone less, so a lens does not fly out of view.
    c.azimuthRotateSpeed = c.polarRotateSpeed = THREE.MathUtils.clamp(d / 34, 0.3, 0.9);
    cam.near = THREE.MathUtils.clamp(d * 0.02, 0.002, 1);
    cam.far = d + 260;
    cam.updateProjectionMatrix();
  });

  return <CameraControls ref={ref} makeDefault minDistance={2.4} minPolarAngle={0.06} maxPolarAngle={Math.PI - 0.06} dollySpeed={0.7} truckSpeed={1} draggingSmoothTime={0.12} />;
}
