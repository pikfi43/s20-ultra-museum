import { describe, expect, it } from 'vitest';
import { PARTS, type Part } from '@/device/registry';
import { offsetAt, STEPS } from '@/exploded-view/explode';

const at = (p: Part, v: number): number[] => offsetAt(p, v, [0, 0, 0]).map((x) => x + 0);
type Box = { min: number[]; max: number[] };
const box = (p: Part, v: number): Box => {
  const o = at(p, v);
  return { min: p.bounds.min.map((m, i) => m * 1000 + o[i]!), max: p.bounds.max.map((m, i) => m * 1000 + o[i]!) };
};
/** Overlap depth of two boxes: positive only if they intersect on all three axes. */
const depth = (a: Box, b: Box): number => Math.min(...[0, 1, 2].map((i) => Math.min(a.max[i]!, b.max[i]!) - Math.max(a.min[i]!, b.min[i]!)));

describe('exploded view', () => {
  it('starts with every part exactly in place', () => {
    for (const p of PARTS) expect(at(p, 0), p.part_id).toEqual([0, 0, 0]);
  });
  it('is the same path forwards and backwards', () => {
    const fwd = Array.from({ length: 61 }, (_, i) => PARTS.map((p) => at(p, i / 20)));
    for (let i = 60; i >= 0; i--) PARTS.forEach((p, k) => expect(at(p, i / 20)).toEqual(fwd[i]![k]));
  });
  it('is continuous: no part jumps', () => {
    for (const p of PARTS) for (let v = 0; v < 3; v += 0.005) {
      const a = at(p, v), b = at(p, v + 0.005);
      expect(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!), `${p.part_id} at ${v}`).toBeLessThan(8);
    }
  });
  it('clamps progress outside 0 to 3', () => {
    for (const p of PARTS) { expect(at(p, -1)).toEqual(at(p, 0)); expect(at(p, 9)).toEqual(at(p, 3)); }
  });
  it('steps are in order', () => expect(STEPS.map((s) => s.at)).toEqual([...STEPS.map((s) => s.at)].sort((a, b) => a - b)));
  it('parts of different units do not pass through each other', () => {
    // Boxes over-estimate L-shaped parts, so a clash counts only if the boxes were apart when assembled and then sink into each other by more than 1 mm.
    const clashes = new Map<string, number>();
    for (let v = 0.02; v <= 3.0001; v += 0.02) {
      const now = PARTS.map((p) => box(p, v));
      for (let i = 0; i < PARTS.length; i++) for (let j = i + 1; j < PARTS.length; j++) {
        if (PARTS[i]!.group === PARTS[j]!.group) continue;
        const d = depth(now[i]!, now[j]!);
        if (d <= 1 || depth(box(PARTS[i]!, 0), box(PARTS[j]!, 0)) > -0.05) continue;
        const k = `${PARTS[i]!.part_id} / ${PARTS[j]!.part_id}`;
        clashes.set(k, Math.max(clashes.get(k) ?? 0, d));
      }
    }
    expect([...clashes].map(([k, d]) => `${k}: ${d.toFixed(1)} mm`)).toEqual([]);
  }, 60000);
  it('ends with the units clear of each other', () => {
    for (const v of [1, 2, 3]) {
      const bad: string[] = [];
      for (let i = 0; i < PARTS.length; i++) for (let j = i + 1; j < PARTS.length; j++) if (PARTS[i]!.group !== PARTS[j]!.group && depth(box(PARTS[i]!, v), box(PARTS[j]!, v)) > 0.5) bad.push(`L${v} ${PARTS[i]!.part_id} / ${PARTS[j]!.part_id}`);
      expect(bad).toEqual([]);
    }
  });
});
