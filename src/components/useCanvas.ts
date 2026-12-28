import { useEffect, useRef, type RefObject } from 'react';

/** Animated 2D canvas at device resolution. Stops when off screen. */
export function useCanvas(draw: (g: CanvasRenderingContext2D, w: number, h: number, t: number, dt: number) => void): RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null);
  const fn = useRef(draw);
  useEffect(() => { fn.current = draw; });
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    let f = 0;
    let last = performance.now();
    let seen = true;
    const io = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; });
    io.observe(c);
    const loop = (now: number): void => {
      f = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!seen) return;
      const r = Math.min(2, window.devicePixelRatio || 1);
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w || !h) return; // on its way out of the page
      if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
      g.setTransform(r, 0, 0, r, 0, 0);
      fn.current(g, w, h, now / 1000, dt);
    };
    f = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(f); io.disconnect(); };
  }, []);
  return ref;
}
export const cssInk = (): string => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#fff';
