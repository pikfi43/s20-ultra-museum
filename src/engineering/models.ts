/** Small physical models behind the demos. Kept pure for testing; every one is a teaching simplification. */
export const C_LIGHT = 299_792_458;
/** Round trip of a light pulse, in nanoseconds. */
export const roundTripNs = (metres: number): number => ((2 * metres) / C_LIGHT) * 1e9;

/** Pixels of a 12 MP frame (4000 across) left after cropping to a zoom factor. */
export const OUTPUT_WIDTH = 4000;
export const MAIN_MM = 26;
export const TELE_MM = 102;
export const sampledPixels = (zoom: number, focalMm: number): number => Math.min(OUTPUT_WIDTH, (OUTPUT_WIDTH * (focalMm / MAIN_MM)) / zoom);

/** Signal to noise of one output pixel: shot noise plus read noise per physical pixel. */
export const snr = (photonsPerPixel: number, binned: number, readNoise = 2.2): number => {
  const s = photonsPerPixel * binned;
  return s / Math.sqrt(s + binned * readNoise * readNoise);
};

export interface Thermal { chip: number; body: number; power: number }
/** Two-node lumped model: chip to midframe to air. The chamber lowers the first resistance. */
export function stepThermal(s: Thermal, cpu: number, gpu: number, chamber: boolean, dt: number, air = 25): Thermal {
  const throttle = s.chip > 80 ? Math.max(0.35, 1 - (s.chip - 80) / 20) : 1;
  const power = 0.35 + (cpu * 4.2 + gpu * 3.6) * throttle;
  const toBody = (s.chip - s.body) / (chamber ? 4.2 : 9);
  const toAir = (s.body - air) / 3.1;
  return { chip: s.chip + ((power - toBody) / 1.4) * dt, body: s.body + ((toBody - toAir) / 46) * dt, power };
}

export const CELL_WH = 19.3;
export interface Cell { charge: number; temp: number; flow: number }
/** Constant current, then taper. Positive flow = charging, in watts at the cell. */
export function stepCell(s: Cell, chargerW: number, loadW: number, hours: number): Cell {
  const taper = s.charge < 0.55 ? 1 : Math.max(0.06, 1 - ((s.charge - 0.55) / 0.45) * 0.94);
  const into = s.charge >= 1 ? 0 : chargerW * 0.86 * taper;
  const out = s.charge <= 0 && !chargerW ? 0 : loadW;
  const flow = into - out;
  const charge = Math.min(1, Math.max(0, s.charge + (flow * hours) / CELL_WH));
  const aim = 25 + Math.abs(into) * 0.32 + out * 1.1;
  return { charge, temp: s.temp + (aim - s.temp) * (1 - Math.exp(-hours * 7)), flow };
}
