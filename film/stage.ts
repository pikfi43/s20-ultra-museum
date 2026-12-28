/** Trailer camera. Loaded into the running site by film/shoot.mjs; the site itself never imports it. */
import { _roots } from '@react-three/fiber';
import * as THREE from 'three';
import { goal, live, type LiveValues } from '@/animations/live';
import { useApp, type AppState } from '@/app/store';
import { shared } from '@/device/materials';
import { rig } from '@/scenes/CameraRig';

type V = [number, number, number];
interface Key { at: number; dir: V; dist: number; look: V; up?: V; fov?: number }
export interface Shot { id: string; from: number; to: number; room: AppState['section']; state?: Partial<AppState>; keys?: Key[]; ease?: (x: number) => number; live?: (k: number, t: number) => Partial<LiveValues>; light?: (k: number) => [number, number]; each?: (k: number, t: number) => void }

const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const io = (x: number): number => { const k = clamp(x); return k * k * k * (k * (6 * k - 15) + 10); };
const out = (x: number): number => 1 - (1 - clamp(x)) ** 3;
const part = (k: number, a: number, b: number): number => clamp((k - a) / (b - a));
const drift = (x: number): number => mix(x, io(x), 0.55); // never quite still at a cut
/** The bare sensor surface is one colour for a while: hurry through it. */
export const zoomAt = (k: number): number => { const f = part(k, 0.34, 0.56); return 0.02 + 0.8 * k + 0.165 * f * f * (3 - 2 * f); };
const Z: V = [0, 0, 1];
const Y: V = [0, 1, 0];

export const SHOTS: Shot[] = [
  { id: '01-glass', from: 0, to: 2, room: 'studio', state: { studio: 'black' }, ease: drift, light: (k) => [mix(-3.2, 2.6, k), 0.4],
    keys: [{ at: 0, dir: [-0.9, 0.12, 0.62], dist: 9, look: [-1.5, 6.3, 0.5] }, { at: 1, dir: [-0.38, 0.2, 0.95], dist: 12.5, look: [-1.5, 4.9, 0.5] }] },
  { id: '02-turn', from: 2, to: 4, room: 'studio', state: { studio: 'black' }, ease: out, light: (k) => [mix(3, -1.4, k), 0],
    keys: [{ at: 0, dir: [0.8, 0.1, -1], dist: 52, look: [0, 0, 0] }, { at: 0.45, dir: [-1, 0.12, -0.1], dist: 48, look: [0, 0, 0] }, { at: 1, dir: [-0.42, 0.16, 1], dist: 42, look: [0, 0, 0] }] },
  { id: '03-apart', from: 4, to: 9, room: 'disassemble', ease: (x) => x, light: (k) => [mix(-1, 1.6, k), 0],
    live: (k) => ({ explode: k < 0.52 ? 1.0 * io(part(k, 0, 0.5)) : k < 0.76 ? 1 + io(part(k, 0.5, 0.76)) : 2 + io(part(k, 0.74, 0.98)) }),
    keys: [{ at: 0, dir: [-0.42, 0.16, 1], dist: 44, look: [0, 0, 0], up: Y }, { at: 0.28, dir: [-0.9, -0.35, 0.75], dist: 62, look: [0, 0, 3], up: [0, 0.7, 0.72] }, { at: 0.62, dir: [-0.72, -0.85, 0.42], dist: 108, look: [0, 0, 10.8], up: Z }, { at: 1, dir: [0.25, -1.05, 0.36], dist: 158, look: [0, 0, 18], up: Z }] },
  { id: '04-radiograph', from: 9, to: 10, room: 'device', state: { view: 'xray' }, ease: drift, live: (k) => ({ energy: mix(0.05, 0.95, k) }),
    keys: [{ at: 0, dir: [-0.25, 0, 1], dist: 38, look: [0, 1, 0] }, { at: 1, dir: [0.2, 0.05, 1], dist: 32, look: [0, 1.8, 0] }] },
  { id: '05-cut', from: 10, to: 11, room: 'device', state: { view: 'cut' }, ease: drift, each: (k) => { shared.cutPlane.normal.set(-1, 0, 0); shared.cutPlane.constant = mix(4, -2.6, io(k)); },
    keys: [{ at: 0, dir: [0.95, 0.25, 0.75], dist: 30, look: [0, 2.6, 0] }, { at: 1, dir: [0.75, 0.32, 0.8], dist: 23, look: [-0.6, 3.6, 0] }] },
  { id: '06-periscope', from: 11, to: 13.5, room: 'camera', state: { camModule: 'tele', camRays: true, camCompare: false }, ease: drift, light: (k) => [mix(-0.8, 0.8, k), 0], live: (k) => ({ bench: mix(0.12, 1, io(part(k, 0, 0.62))) }),
    keys: [{ at: 0, dir: [-0.5, 0.25, 1], dist: 13, look: [-1.6, 4.1, 0.6], up: [0.35, 1, 0] }, { at: 0.55, dir: [-0.35, 0.65, 0.95], dist: 19, look: [-1.4, 4.4, 0.4], up: [1, 0.5, 0] }, { at: 1, dir: [-0.5, 0.85, 0.75], dist: 22, look: [-1.3, 4.5, 0.2], up: [1, 0.25, 0] }] },
  { id: '07-dive', from: 13.5, to: 18, room: 'zoom', live: (k) => ({ zoomPath: zoomAt(k) }) },
  { id: '08-chip', from: 18, to: 20, room: 'engineering', state: { topic: 'chip' }, ease: drift, light: (k) => [mix(1.8, -1, k), 0.2], live: (k) => ({ chip: io(part(k, 0.05, 0.75)) }),
    keys: [{ at: 0, dir: [0.35, 0.35, -1], dist: 13, look: [1.4, 4.1, -0.5] }, { at: 1, dir: [0.95, 0.6, -0.9], dist: 27, look: [0.1, 4.7, -1] }] },
  { id: '09-heat', from: 20, to: 22, room: 'engineering', state: { topic: 'cooling' }, ease: drift,
    each: (k) => { const q = shared.heat.value; const r = out(k); q[0]!.set(12, 38, 26 * mix(0.45, 1, r), 7 + 3 * k); q[1]!.set(14, 34, 15 * r, 12 + 16 * k); q[2]!.set(9.7, 24.7, 5 * r, 6); q[3]!.set(-14, 21, 3, 7); shared.ambient.value = 27 + 4 * k; },
    keys: [{ at: 0, dir: [0.6, 0.12, 1], dist: 30, look: [0.6, 3, 0] }, { at: 1, dir: [-0.3, 0.05, 1], dist: 42, look: [0, 0.4, 0] }] },
  { id: '10-display', from: 22, to: 23.5, room: 'display', state: { screen: 'home' }, ease: drift, live: (k) => ({ layers: io(part(k, 0, 0.8)) }),
    keys: [{ at: 0, dir: [0.35, 0.05, -1], dist: 40, look: [0, 0, 0] }, { at: 1, dir: [1, 0.2, -0.95], dist: 50, look: [0, 0, -1.6] }] },
  { id: '11-radio', from: 23.5, to: 25, room: 'engineering', state: { topic: 'radio', radio: '5g' }, ease: drift,
    keys: [{ at: 0, dir: [-0.75, 0.2, 1], dist: 44, look: [0, 0, 0] }, { at: 1, dir: [0.1, 0.25, 1], dist: 54, look: [0, 0, 0] }] },
  { id: '13-together', from: 27.5, to: 31, room: 'disassemble', ease: (x) => x, light: (k) => [mix(1.6, -1, k), 0], live: (k) => ({ explode: 3 * (1 - io(part(k, 0.02, 0.93))) }),
    keys: [{ at: 0, dir: [0.35, -1.05, 0.4], dist: 132, look: [0, 0, 14.4], up: Z }, { at: 0.45, dir: [0.9, -0.7, 0.5], dist: 84, look: [0, 0, 7], up: [0, 0.25, 1] }, { at: 0.93, dir: [0.45, 0.12, 1], dist: 46, look: [0, 0, 0.2], up: Y }, { at: 1, dir: [0.4, 0.12, 1], dist: 43, look: [0, 0, 0], up: Y }] },
  { id: '14-end', from: 31, to: 35, room: 'studio', state: { studio: 'black', screen: 'home' }, ease: out, light: (k) => [mix(2.4, 0, k), 0], live: (k) => ({ screen: io(part(k, 0.02, 0.3)) }),
    keys: [{ at: 0, dir: [0.75, 0.06, -1], dist: 38, look: [0, 0, 0] }, { at: 1, dir: [0.1, 0.03, -1], dist: 52, look: [0, -3.4, 0] }] },
];

declare global { interface Window { __clock: { manual: boolean; step: (ms: number) => void } } }
const v = (a: V): THREE.Vector3 => new THREE.Vector3(...a);
let shot = SHOTS[0]!;
let now = 0;

function pose(cam: THREE.PerspectiveCamera): number {
  const ks = shot.keys;
  if (!ks) return 44;
  const k = (shot.ease ?? io)(clamp((now - shot.from) / (shot.to - shot.from)));
  // a smooth curve through every key, so the camera never stops in the middle of a move
  let i = 0;
  while (i < ks.length - 2 && k > ks[i + 1]!.at) i++;
  const get = (n: number): Key => ks[clamp(n, 0, ks.length - 1)]!;
  const [p0, p1, p2, p3] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
  const span = p2.at - p1.at;
  const u = clamp((k - p1.at) / span);
  const h = (a: number, b: number, c: number, d: number): number => {
    const m1 = p2.at === p0.at ? 0 : ((c - a) / (p2.at - p0.at)) * span;
    const m2 = p3.at === p1.at ? 0 : ((d - b) / (p3.at - p1.at)) * span;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * c + (u3 - u2) * m2;
  };
  const vec = (f: (q: Key) => V): THREE.Vector3 => new THREE.Vector3(...([0, 1, 2].map((n) => h(f(p0)[n]!, f(p1)[n]!, f(p2)[n]!, f(p3)[n]!)) as V));
  const n = (a: V): V => v(a).normalize().toArray() as V;
  const dist = h(p0.dist, p1.dist, p2.dist, p3.dist);
  const look = vec((q) => q.look);
  cam.up.copy(vec((q) => n(q.up ?? Y)).normalize());
  cam.position.copy(look).addScaledVector(vec((q) => n(q.dir)).normalize(), dist);
  cam.fov = h(p0.fov ?? 28, p1.fov ?? 28, p2.fov ?? 28, p3.fov ?? 28);
  cam.lookAt(look);
  return dist;
}

const root = (): ReturnType<NonNullable<ReturnType<typeof _roots.get>>['store']['getState']> => [..._roots.values()][0]!.store.getState();
const sheet = document.createElement('canvas');

export function init(w: number, h: number): void {
  const c = rig.controls as unknown as { update: (d: number) => boolean; _spherical: THREE.Spherical; enabled: boolean };
  c.update = () => {
    const cam = root().camera as THREE.PerspectiveCamera;
    cam.clearViewOffset();
    c._spherical.radius = pose(cam);
    return true;
  };
  sheet.width = w; sheet.height = h;
  useApp.getState().set({ quality: 'ultra' });
}

function drive(): void {
  const k = clamp((now - shot.from) / (shot.to - shot.from));
  const want: Partial<LiveValues> = { explode: 0, bench: 0, compare: 0, layers: 0, chip: 0, glass: 0, spin: 0, tone: 0, buzz: 0, screen: 1, ...shot.live?.(k, now) };
  for (const [n, x] of Object.entries(want) as [keyof LiveValues, number][]) { live[n] = x; goal[n] = x + 2e-4; }
  goal.spin = 0; // the hair's breadth keeps parts updating
  const [x, y] = shot.light?.(k) ?? [0, 0];
  root().pointer.set(x, y);
  shot.each?.(k, now);
}

export async function enter(id: string): Promise<void> {
  shot = SHOTS.find((s) => s.id === id)!;
  now = shot.from;
  useApp.getState().go(shot.room);
  useApp.getState().set({ ...shot.state, uiHidden: true });
  for (let i = 0; i < 75; i++) { // colours and light settle before the first frame
    drive();
    window.__clock.step(40);
    if (i % 5 === 0) await new Promise((r) => setTimeout(r, 20));
  }
}

/** One frame: several moments within half the frame's time, averaged, as a film shutter does. */
let last = 0;
export async function frame(t: number, fps: number, blur: number): Promise<Blob> {
  const g = sheet.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  for (let i = 0; i < blur; i++) {
    now = t + (i / blur) * (0.5 / fps);
    drive();
    window.__clock.step(Math.max(0.01, (now - last) * 1000 > 0 && now - last < 0.1 ? (now - last) * 1000 : 1000 / fps));
    last = now;
    g.globalAlpha = 1 / (i + 1);
    g.drawImage(root().gl.domElement, 0, 0, sheet.width, sheet.height);
  }
  return new Promise((r) => sheet.toBlob((b) => r(b!), 'image/jpeg', 0.96));
}
