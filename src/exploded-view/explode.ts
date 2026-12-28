import type { Part, Vec3 } from '@/device/registry';

export const MAX_LEVEL = 3;
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Smootherstep: zero velocity and acceleration at both ends, so parts leave and seat without a jerk. */
export const ease = (t: number): number => t * t * t * (t * (6 * t - 15) + 10);

/**
 * Offset of a part in millimetres for a disassembly progress of 0 (assembled) to 3 (every small part apart).
 * It is a pure function of progress, so running progress backwards is the exact reverse assembly.
 */
export function offsetAt(part: Pick<Part, 'explode_vector' | 'window'>, progress: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const p = Math.min(MAX_LEVEL, Math.max(0, progress));
  const [a, b, c] = part.explode_vector;
  if (p <= 1) {
    const [w0, w1] = part.window;
    const t = ease(clamp01((p - w0) / (w1 - w0)));
    for (let i = 0; i < 3; i++) out[i] = a[i]! * t;
    return out;
  }
  const from: Vec3 = p <= 2 ? a : b;
  const to: Vec3 = p <= 2 ? b : c;
  const t = ease(p <= 2 ? p - 1 : p - 2);
  for (let i = 0; i < 3; i++) out[i] = from[i]! + (to[i]! - from[i]!) * t;
  return out;
}

export interface Step { at: number; en: string; ru: string }
/** Stops along the first level, in the order a technician works. */
export const STEPS: readonly Step[] = [
  { at: 0, en: 'Assembled', ru: 'Собран' },
  { at: 0.2, en: 'Rear glass off', ru: 'Снято заднее стекло' },
  { at: 0.3, en: 'Screws out', ru: 'Выкручены винты' },
  { at: 0.36, en: 'Charging coil out', ru: 'Снята катушка зарядки' },
  { at: 0.48, en: 'Antennas and speaker out', ru: 'Сняты антенны и динамик' },
  { at: 0.56, en: 'Flexes unplugged', ru: 'Отключены шлейфы' },
  { at: 0.66, en: 'Cameras out', ru: 'Извлечены камеры' },
  { at: 0.8, en: 'Boards out', ru: 'Извлечены платы' },
  { at: 0.9, en: 'Battery out', ru: 'Извлечён аккумулятор' },
  { at: 1, en: 'Main units', ru: 'Основные узлы' },
  { at: 2, en: 'Subsystems', ru: 'Подсистемы' },
  { at: 3, en: 'Every part', ru: 'Все детали' },
];
export const stepAt = (p: number): Step => [...STEPS].reverse().find((s) => p >= s.at - 0.02) ?? STEPS[0]!;
