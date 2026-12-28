import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { translate, localValue } from '@/data/i18n';
import { partById, PARTS, registry, relatedTo } from '@/device/registry';
import { RADIOS, TOPIC_PARTS } from '@/device/looks';

const glb = (f: string): { nodes: { name?: string }[] } => { const b = readFileSync(`public/models/${f}.glb`); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };

describe('part registry', () => {
  it('has unique ids and complete metadata', () => {
    expect(partById.size).toBe(PARTS.length);
    for (const p of PARTS) {
      for (const k of ['part_name', 'system', 'description', 'material'] as const) expect(p[k], `${p.part_id}.${k}`).toBeTruthy();
      expect(['confirmed', 'approximated', 'schematic']).toContain(p.geometry_status);
      expect(registry.sources[p.source_reference], p.source_reference).toBeTruthy();
    }
  });
  it('has the published outer size', () => {
    const size = [0, 1, 2].map((i) => (Math.max(...PARTS.filter((p) => ['frame-rail', 'back-glass', 'display-glass'].includes(p.part_id)).map((p) => p.bounds.max[i]!)) - Math.min(...PARTS.filter((p) => ['frame-rail', 'back-glass', 'display-glass'].includes(p.part_id)).map((p) => p.bounds.min[i]!))) * 1000);
    [76, 166.9, 8.8].forEach((v, i) => expect(size[i]).toBeCloseTo(v, 0));
  });
  it.each(['high', 'low'])('%s models contain every registered part', (tier) => {
    const names = new Set(['shell', 'internals', 'optics'].flatMap((b) => glb(`${b}.${tier}`).nodes.map((n) => n.name)));
    expect(PARTS.filter((p) => !names.has(p.part_id)).map((p) => p.part_id)).toEqual([]);
  });
  it('links only to parts that exist', () => {
    for (const p of PARTS) for (const r of relatedTo(p)) expect(partById.has(r), `${p.part_id} -> ${r}`).toBe(true);
    for (const id of [...Object.values(TOPIC_PARTS).flat(), ...RADIOS.flatMap((r) => r.parts)]) expect(partById.has(id), id).toBe(true);
  });
  it('is fully translated into Russian', () => {
    const missing = PARTS.flatMap((p) => [p.part_name, p.description, p.material, p.note ?? '', ...p.specs.map((s) => s[0])]).filter((t) => t && !/[а-яё]/i.test(translate(t, 'ru')) && !/^[\w\s./-]*(HDR|CPU|GPU|Wi-Fi|Bluetooth|Exynos|USB)[\w\s./-]*$/.test(t));
    expect([...new Set(missing)]).toEqual([]);
  });
  it('has Russian names for every source', () => { for (const v of Object.values(registry.sources)) if (v !== 'WikiChip Exynos 990') expect(translate(v, 'ru'), v).toMatch(/[а-яё]/i); });
  it('localises values without touching version numbers', () => {
    expect(localValue('19.30 Wh', 'ru')).toBe('19,30 Вт·ч');
    for (const v of ['USB 3.2', 'UFS 3.0', '5.0', 'Bluetooth 5.0', '802.11ax']) expect(localValue(v, 'ru')).toBe(v);
    expect(localValue('3.0', 'ru')).toBe('3,0');
    expect(localValue('up to 45 W', 'ru')).toBe('до 45 Вт');
    expect(localValue('0.8 µm, 2.4 µm combined', 'ru')).toContain('2,4 мкм');
  });
});
