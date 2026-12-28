import { useCallback, useEffect, useRef, useState } from 'react';
import { goal, live } from '@/animations/live';
import { useL, useV } from '@/data/i18n';
import { zoomBack } from '@/scenes/framing';
import { fieldWidthMm, stageAt, ZOOM_STAGES } from '@/scenes/zoomPath';
import { Caliper } from '../ui';

function scale(mm: number, L: (a: string, b: string) => string): string {
  if (mm >= 10) return `${Math.round(mm)} ${L('mm', 'мм')}`;
  if (mm >= 0.1) return `${mm.toFixed(2)} ${L('mm', 'мм')}`;
  return `${(mm * 1000).toFixed(mm < 0.01 ? 2 : 1)} ${L('µm', 'мкм')}`;
}

export default function Zoom() {
  const L = useL();
  const V = useV();
  const [t, setT] = useState(0);
  const read = useRef<HTMLOutputElement>(null);
  const finger = useRef(0); // survives the re-render that each step causes
  const move = useCallback((v: number) => {
    const c = Math.min(1, Math.max(0, v));
    goal.zoomPath = c;
    setT(c);
  }, []);
  useEffect(() => {
    const wheel = (e: WheelEvent): void => { if (!(e.target as Element).closest?.('.bench')) move(goal.zoomPath + Math.sign(e.deltaY) * Math.min(60, Math.abs(e.deltaY)) * 0.00042); };
    const down = (e: TouchEvent): void => { finger.current = e.touches[0]!.clientY; };
    const drag = (e: TouchEvent): void => { const n = e.touches[0]!.clientY; if (e.target instanceof HTMLCanvasElement) move(goal.zoomPath + (finger.current - n) * 0.0012); finger.current = n; };
    window.addEventListener('wheel', wheel, { passive: true });
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', drag, { passive: true });
    let f = 0;
    const loop = (): void => {
      if (read.current) read.current.textContent = V(scale(fieldWidthMm(live.zoomPath, 28, window.innerWidth / window.innerHeight) * zoomBack(live.zoomPath, window.innerWidth, window.innerHeight), L));
      f = requestAnimationFrame(loop);
    };
    loop();
    return () => { window.removeEventListener('wheel', wheel); window.removeEventListener('touchstart', down); window.removeEventListener('touchmove', drag); cancelAnimationFrame(f); };
  }, [move, L, V]);
  const i = stageAt(t);
  const s = ZOOM_STAGES[i]!;
  return (
    <aside className="bench">
      <h2 key={i} className="swap">{L(s.en, s.ru)}</h2>
      <p key={`p${i}`} className="swap">{L(s.bodyEn, s.bodyRu)}</p>
      <div className="big-read"><output ref={read} /><span>{L('across the screen', 'поперёк экрана')}</span></div>
      <Caliper label={L('Descent', 'Погружение')} min={0} max={100} value={t * 100} step={0.2} unit="%" marks={ZOOM_STAGES.map((z) => z.t * 100)} onChange={(v) => move(v / 100)} />
      <ol className="stops">{ZOOM_STAGES.map((z, k) => <li key={z.t}><button type="button" aria-current={k === i || undefined} onClick={() => move(z.t + (k === ZOOM_STAGES.length - 1 ? 0.05 : 0.02))}>{L(z.en, z.ru)}</button></li>)}</ol>
    </aside>
  );
}
