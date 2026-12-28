/** Finger instead of mouse: hints, sharpness and automatic quality depend on it. */
export const TOUCH = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
/** The panel stands beside the phone on a wide window and on a phone turned sideways, below it otherwise. */
export const panelBeside = (w: number, h: number): boolean => w > 820 || (h <= 500 && w > h);
