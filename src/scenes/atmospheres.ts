import type { AppState } from '@/app/store';

export interface Panel { pos: [number, number, number]; size: [number, number]; power: number; color?: string }
export interface Atmosphere { top: string; bottom: string; glow: string; ink: 'light' | 'dark'; exposure: number; panels: Panel[] }

/** Softboxes around the phone. Tall strips give the long highlights that describe curved metal and glass. */
const studio = (k: number, side = '#ffffff', rim = '#ffffff'): Panel[] => [
  { pos: [-7, 2, 3], size: [1.6, 13], power: 5.5 * k, color: side },
  { pos: [7, 1, 4], size: [0.7, 13], power: 7 * k, color: rim },
  { pos: [0, 9, 1], size: [11, 3], power: 2.6 * k },
  { pos: [2, -1, 9], size: [5, 1.2], power: 1.1 * k },
  { pos: [-5, 1, -7], size: [2, 12], power: 3.4 * k, color: rim },
  { pos: [6, 0, -7], size: [1, 12], power: 5 * k, color: side },
  { pos: [0, -8, 0], size: [10, 6], power: 0.35 * k },
];

const A = {
  graphite: { top: '#3d434b', bottom: '#15181c', glow: '#6f7c8b', ink: 'light', exposure: 1, panels: studio(1, '#eaf2ff', '#ffffff') },
  bench: { top: '#d5dade', bottom: '#aab2b9', glow: '#f1f4f6', ink: 'dark', exposure: 0.95, panels: studio(1.05) },
  optics: { top: '#122437', bottom: '#060c14', glow: '#26507a', ink: 'light', exposure: 1.1, panels: studio(1.05, '#cfe4ff', '#ffffff') },
  void: { top: '#000000', bottom: '#000000', glow: '#0b0f14', ink: 'light', exposure: 1, panels: studio(0.7, '#dbe8ff') },
  film: { top: '#eef1f2', bottom: '#dfe4e6', glow: '#ffffff', ink: 'dark', exposure: 1, panels: studio(1) },
  titanium: { top: '#b9b4ab', bottom: '#8d8981', glow: '#d9d4cb', ink: 'dark', exposure: 0.95, panels: studio(1, '#fff3e2') },
  white: { top: '#f4f5f6', bottom: '#d9dcdf', glow: '#ffffff', ink: 'dark', exposure: 1, panels: studio(1.25) },
  black: { top: '#101114', bottom: '#020203', glow: '#2a2e34', ink: 'light', exposure: 1.05, panels: studio(0.85) },
  blue: { top: '#0d2f6e', bottom: '#030a1c', glow: '#1f6be0', ink: 'light', exposure: 1.05, panels: studio(1, '#5aa2ff', '#bfe0ff') },
  dusk: { top: '#59708a', bottom: '#c7a893', glow: '#f0d6bf', ink: 'light', exposure: 1, panels: studio(1, '#ffd9b8', '#cfe2ff') },
  heat: { top: '#14151c', bottom: '#050509', glow: '#2b2140', ink: 'light', exposure: 1, panels: studio(0.8) },
} satisfies Record<string, Atmosphere>;

export function atmosphereFor(s: AppState): Atmosphere {
  switch (s.section) {
    case 'device': return s.view === 'xray' ? A.film : s.view === 'glass' ? A.optics : A.graphite;
    case 'disassemble': return A.bench;
    case 'camera': return A.optics;
    case 'zoom': return A.black;
    case 'display': return A.void;
    case 'engineering': return s.topic === 'cooling' ? A.heat : s.topic === 'radio' ? A.optics : A.bench;
    case 'build': return A.bench;
    case 'studio': return { black: A.black, white: A.white, blue: A.blue, macro: A.bench, float: A.dusk }[s.studio];
    case 'timeline': return A.titanium;
    case 'arena': return A.titanium;
    default: return A.graphite;
  }
}
