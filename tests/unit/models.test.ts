import { describe, expect, it } from 'vitest';
import { roundTripNs, sampledPixels, snr, stepCell, stepThermal, type Cell, type Thermal } from '@/engineering/models';
import { judge, PIECES, TOLERANCE } from '@/exploded-view/assembly';

const settle = (cpu: number, gpu: number, chamber: boolean): Thermal => { let s: Thermal = { chip: 25, body: 25, power: 0 }; for (let i = 0; i < 8000; i++) s = stepThermal(s, cpu, gpu, chamber, 0.4); return s; };
const charge = (w: number): number => { let c: Cell = { charge: 0, temp: 25, flow: 0 }, h = 0; while (c.charge < 0.99 && h < 20) { c = stepCell(c, w, 0.6, 0.01); h += 0.01; } return h; };

describe('teaching models', () => {
  it('light takes 6.67 ns to a wall one metre away and back', () => expect(roundTripNs(1)).toBeCloseTo(6.671, 2));
  it('the periscope keeps about four times more pixels', () => { expect(sampledPixels(20, 102) / sampledPixels(20, 26)).toBeCloseTo(102 / 26, 5); expect(sampledPixels(1, 26)).toBe(4000); });
  it('binning nine pixels triples signal to noise', () => { for (const n of [2, 20, 200]) expect(snr(n, 9) / snr(n, 1)).toBeCloseTo(3, 5); });
  it('heat rises with load and the chamber keeps the chip cooler', () => {
    const idle = settle(0, 0, true), busy = settle(1, 1, true), bare = settle(1, 1, false);
    expect(idle.chip).toBeLessThan(32); expect(busy.chip).toBeGreaterThan(idle.chip + 15); expect(bare.chip).toBeGreaterThan(busy.chip + 5);
    expect(bare.chip).toBeLessThan(110); expect(bare.power).toBeLessThan(8.15);
  });
  it('faster chargers finish sooner and charge stays in range', () => { const t = [15, 25, 45].map(charge); expect(t[0]).toBeGreaterThan(t[1]!); expect(t[1]).toBeGreaterThan(t[2]!); expect(t[2]).toBeGreaterThan(0.6); });
  it('an empty cell stays empty', () => expect(stepCell({ charge: 0, temp: 25, flow: 0 }, 0, 6, 1).charge).toBe(0));
});
describe('build challenge', () => {
  it('can be completed in the listed order', () => { const done: string[] = []; for (const p of PIECES) { expect(judge(p.id, done, 0, 0), p.id).toEqual({ ok: true }); done.push(p.id); } });
  it('refuses the rear glass first and names what is missing', () => expect(judge('back', [], 0, 0)).toMatchObject({ ok: false, reason: 'order' }));
  it('refuses the right piece in the wrong place', () => { expect(judge('batt', [], TOLERANCE + 1, 0)).toMatchObject({ ok: false, reason: 'place' }); expect(judge('batt', [], TOLERANCE - 1, 0)).toEqual({ ok: true }); });
});
