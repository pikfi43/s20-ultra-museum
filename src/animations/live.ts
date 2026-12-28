/**
 * Values that change every frame. They live outside React so that animation never triggers a render.
 * `goal` is what the interface asks for, `live` is what the scene shows (damped towards the goal).
 */
export interface LiveValues {
  explode: number;
  glass: number;
  energy: number;
  cut: number;
  bench: number;
  compare: number;
  layers: number;
  chip: number;
  zoomPath: number;
  heat: number;
  charge: number;
  screen: number;
  spin: number;
  buzz: number;
  tone: number;
}

const base: LiveValues = { explode: 0, glass: 0, energy: 0.35, cut: 0, bench: 0, compare: 0, layers: 0, chip: 0, zoomPath: 0, heat: 0, charge: 0.6, screen: 1, spin: 0, buzz: 0, tone: 0 };
export const goal: LiveValues = { ...base };
export const live: LiveValues = { ...base };
export const resetLive = (): void => void Object.assign(goal, base, { charge: goal.charge });

/** How fast each value follows its goal, 1/s. Scrubbed values follow closely; mood values drift. */
const RATE: Partial<LiveValues> = { explode: 9, cut: 14, energy: 10, zoomPath: 6, heat: 2.5, tone: 18, buzz: 18, bench: 5, layers: 5, chip: 5, compare: 4 };

export function stepLive(dt: number): boolean {
  let moving = false;
  for (const k of Object.keys(live) as (keyof LiveValues)[]) {
    const d = goal[k] - live[k];
    if (Math.abs(d) < 1e-4) {
      live[k] = goal[k];
      continue;
    }
    live[k] += d * (1 - Math.exp(-(RATE[k] ?? 5) * dt));
    moving = true;
  }
  return moving;
}
