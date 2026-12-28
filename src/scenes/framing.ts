import * as THREE from 'three';
import { live, type LiveValues } from '@/animations/live';
import { panelBeside } from '@/app/input';
import type { AppState } from '@/app/store';
import { TOPIC_PARTS } from '@/device/looks';
import { currentOffset } from '@/device/pose';
import { familyOf, PARTS, type Part } from '@/device/registry';

export interface Free { cx: number; cy: number; w: number; h: number }
/** Rooms whose camera fits itself to what is on show. */
export const FITTED: ReadonlySet<string> = new Set(['camera', 'engineering', 'build']);
/** On a phone the panel takes the lower part of the screen, so these rooms fit the whole phone above it as well. */
const PHONE_FITTED: ReadonlySet<string> = new Set(['device', 'display', 'studio', 'arena']);
export function fitted(s: AppState, w: number, h: number): boolean {
  if (FITTED.has(s.section)) return true;
  return !panelBeside(w, h) && !s.uiHidden && PHONE_FITTED.has(s.section) && !(s.section === 'studio' && s.studio === 'macro');
}
/** How much farther than usual the zoom starts on a narrow screen, so the whole phone is in view before the dive. */
export function zoomBack(t: number, w: number, h: number): number {
  if (panelBeside(w, h)) return 1;
  const tall = 16.69 / (2 * 46 * Math.tan((28 * Math.PI) / 360)); // share of the window the phone fills from the usual start
  const k = Math.max(1, (tall * h) / (freeArea(w, h).h * 0.94));
  const x = Math.min(1, Math.max(0, t / 0.16));
  return 1 + (k - 1) * (1 - x * x * (3 - 2 * x));
}
/** The part of the window no panel covers, in pixels. Follows the layout in styles.css. */
export function freeArea(w: number, h: number): Free {
  const box = (l: number, t: number, r: number, b: number): Free => ({ cx: (l + r) / 2, cy: (t + b) / 2, w: r - l, h: b - t });
  if (h <= 500 && w > h) return box(16, 14, w - Math.min(w * 0.44, 400) - 24, h - 56);
  if (!panelBeside(w, h)) return box(14, 58, w - 14, h * 0.6 - 70);
  const pad = Math.min(34, Math.max(16, w * 0.022));
  return box(w <= 1180 ? 220 : 262, 40, w - pad - (w <= 1180 ? 340 : 380) - 24, h - 40);
}

/** What a lab shows once its opening animation has finished. */
function subject(s: AppState): { parts: Part[]; at: Partial<LiveValues> } | null {
  if (s.section === 'camera') {
    const lens = PARTS.filter((p) => { const f = p.part_id === 'tof-emitter' ? 'tof' : familyOf(p); return s.camCompare ? !!f && f !== 'front' && p.part_id !== 'tof-emitter' : f === s.camModule; });
    return { parts: lens, at: s.camCompare ? { bench: 0, compare: 1 } : { bench: 1, compare: 0 } };
  }
  if (s.section === 'engineering') return { parts: PARTS.filter((p) => TOPIC_PARTS[s.topic].includes(p.part_id)), at: { chip: s.topic === 'chip' ? 1 : 0 } };
  if (s.section === 'build') return { parts: PARTS.filter((p) => p.group === 'frame'), at: {} };
  if (PHONE_FITTED.has(s.section)) return { parts: [...PARTS], at: { layers: s.section === 'display' ? 1 : 0 } };
  return null;
}

/** Closest camera distance and aim that keep every listed part inside the free area. Scene units. */
export function frameLab(s: AppState, dir: readonly [number, number, number], fovDeg: number, w: number, h: number): { target: [number, number, number]; dist: number } | null {
  const sub = subject(s);
  if (!sub?.parts.length) return null;
  const now = { ...live };
  Object.assign(live, { explode: 0, layers: 0, bench: 0, compare: 0, chip: 0, tone: 0, buzz: 0 }, sub.at);
  const pts: THREE.Vector3[] = [];
  for (const p of sub.parts) {
    const o = currentOffset(p, [0, 0, 0]);
    for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(...[0, 1, 2].map((k) => (i >> k & 1 ? p.bounds.max : p.bounds.min)[k]! * 100 + o[k]! / 10) as [number, number, number]));
  }
  Object.assign(live, now);
  const back = new THREE.Vector3(...dir).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(back).normalize();
  const up = back.clone().cross(right);
  const free = freeArea(w, h);
  const k = Math.tan((fovDeg * Math.PI) / 360) * 2 / h; // scene units per pixel at distance 1
  const tx = (k * free.w) / 2 * 0.95;
  const ty = (k * free.h) / 2 * 0.95;
  const aim = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
  let dist = 40;
  for (let n = 0; n < 6; n++) {
    let need = 0;
    const e = [1e9, -1e9, 1e9, -1e9];
    for (const q of pts) {
      const v = q.clone().sub(aim);
      const [x, y, z] = [v.dot(right), v.dot(up), v.dot(back)];
      need = Math.max(need, Math.abs(x) / tx + z, Math.abs(y) / ty + z);
      const f = dist / Math.max(1, dist - z);
      e[0] = Math.min(e[0]!, x * f); e[1] = Math.max(e[1]!, x * f); e[2] = Math.min(e[2]!, y * f); e[3] = Math.max(e[3]!, y * f);
    }
    dist = need;
    if (n < 5) aim.addScaledVector(right, (e[0]! + e[1]!) / 2).addScaledVector(up, (e[2]! + e[3]!) / 2);
  }
  return { target: [aim.x, aim.y, aim.z], dist: dist * (s.section === 'build' ? 1.12 : 1) }; // room to hold a piece beside the chassis
}
