import * as THREE from 'three';
import { live } from '@/animations/live';
import { offsetAt } from '@/exploded-view/explode';
import { getPart, type GroupId, type Part } from './registry';

/** Device space is metres; the scene shows centimetres. */
export const SCALE = 100;
const MM = 0.001;
const tmp: [number, number, number] = [0, 0, 0];

/** Module rows for the size comparison, in mm. */
const COMPARE: Record<string, readonly [number, number, number]> = { wide: [-10.5, -15, 0], tele: [31, 10, 0], uw: [-10, -48, 0], tof: [-12.5, -48, 0] };
/** Where the piece carried in the build challenge currently floats (mm, relative to its seat). */
export const carry = { group: null as GroupId | null, x: 0, y: 0, z: 0, shake: 0 };
/** Pieces that were just released and are still travelling to their seat. */
export const seating = new Map<GroupId, number>();

/** Current offset of a part from its assembled pivot, in mm. Every mode contributes and fades by itself. */
export function currentOffset(p: Part, out = tmp): [number, number, number] {
  offsetAt(p, live.explode, out);
  if (p.bundle === 'optics') {
    out[0] += p.bench[0] * live.bench;
    out[1] += p.bench[1] * live.bench;
    out[2] += p.bench[2] * live.bench;
    const c = COMPARE[p.part_id.split('-')[0]!];
    if (c && live.compare > 0) {
      out[0] += c[0] * live.compare;
      out[1] += c[1] * live.compare;
    }
  }
  const [a, b, c] = p.explode_vector;
  if (live.layers > 0 && (p.group === 'display' || p.part_id === 'display-flex' || p.part_id === 'display-driver-flex')) {
    out[2] += p.group === 'display' ? (b[2] - a[2] + 13) * 0.82 * live.layers : 22 * live.layers;
  }
  if (live.chip > 0 && p.group === 'main') out[2] += (c[2] - b[2] - 2) * 0.9 * live.chip;
  if (carry.group === p.group) {
    out[0] += carry.x + Math.sin(carry.shake * 40) * carry.shake * 3;
    out[1] += carry.y;
    out[2] += carry.z;
  }
  const seat = seating.get(p.group);
  if (seat !== undefined) out[2] += seat;
  if (live.tone > 0.001) {
    const t = performance.now() / 1000;
    if (p.part_id === 'speaker-membrane' || p.part_id === 'speaker-voice-coil') out[2] += Math.sin(t * 60) * 0.45 * live.tone;
  }
  if (live.buzz > 0.001 && p.part_id === 'haptic-mass') out[1] += Math.sin(performance.now() / 1000 * 95) * 0.7 * live.buzz;
  return out;
}

/** Centre of a part in scene units, following its current offset. */
export function worldCentre(id: string, out = new THREE.Vector3()): THREE.Vector3 {
  const p = getPart(id);
  const o = currentOffset(p, [0, 0, 0]);
  return out.set(
    ((p.bounds.min[0] + p.bounds.max[0]) / 2 + o[0] * MM) * SCALE,
    ((p.bounds.min[1] + p.bounds.max[1]) / 2 + o[1] * MM) * SCALE,
    ((p.bounds.min[2] + p.bounds.max[2]) / 2 + o[2] * MM) * SCALE,
  );
}
export const mm = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x / 10, y / 10, z / 10);
