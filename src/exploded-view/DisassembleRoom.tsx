import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { goal, live } from '@/animations/live';
import { useApp } from '@/app/store';
import { sfx } from '@/audio/sound';
import { HoverName, PartCard } from '@/components/PartCard';
import { Button, Caliper } from '@/components/ui';
import { useL } from '@/data/i18n';
import { rig } from '@/scenes/CameraRig';
import { stepAt, STEPS } from './explode';

export default function DisassembleRoom() {
  const L = useL();
  const [p, setP] = useState(0);
  const [playing, setPlaying] = useState<0 | 1 | -1>(0);
  const tween = useRef<gsap.core.Tween | null>(null);
  const last = useRef(0);
  const { selected, hidden, set } = useApp();

  const apply = (v: number): void => {
    goal.explode = v;
    setP(v);
    const s = STEPS.indexOf(stepAt(v));
    if (s !== last.current) { sfx.latch(); last.current = s; }
  };
  const stop = (): void => { tween.current?.kill(); tween.current = null; setPlaying(0); };
  const run = (to: number): void => {
    stop();
    const o = { v: goal.explode };
    const dist = Math.abs(to - o.v);
    if (dist < 0.001) return;
    setPlaying(to > o.v ? 1 : -1);
    if (useApp.getState().isolated) set({ isolated: false });
    set({ selected: null });
    // the first level holds ten operations, so it gets most of the time
    tween.current = gsap.to(o, { v: to, duration: Math.max(0.5, dist * 3.6), ease: 'power1.inOut', onUpdate: () => apply(o.v), onComplete: () => setPlaying(0) });
  };
  useEffect(() => {
    const t = setTimeout(() => run(1), 700); // the room opens by taking the phone apart
    return () => { clearTimeout(t); tween.current?.kill(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const i = STEPS.indexOf(stepAt(p));
  const s = STEPS[i]!;
  return (
    <>
      <aside className="bench">
        {selected ? <PartCard /> : (
          <>
            <h2 key={i} className="swap">{L(s.en, s.ru)}</h2>
            <p>{L('Click any part to read about it. Drag the scale to stop at any moment.', 'Нажмите на деталь, чтобы узнать о ней. Ведите шкалу, чтобы остановиться в любой момент.')}</p>
            <ol className="stops">{STEPS.map((q, k) => <li key={q.at}><button type="button" aria-current={k === i || undefined} onClick={() => run(q.at)}>{L(q.en, q.ru)}</button></li>)}</ol>
          </>
        )}
        {hidden.length > 0 && <Button small onClick={() => set({ hidden: [] })}>{L(`Show hidden parts (${hidden.length})`, `Показать скрытые детали (${hidden.length})`)}</Button>}
        <HoverName />
      </aside>
      <div className="deck">
        <div className="line">
          {playing ? <Button primary onClick={stop}>{L('PAUSE', 'Пауза')}</Button> : <Button primary disabled={p > 2.99} onClick={() => run(p < 0.99 ? 1 : p < 1.99 ? 2 : 3)}>{L('DISASSEMBLE', 'Разобрать')}</Button>}
          <Button disabled={p < 0.01 && !playing} onClick={() => run(0)}>{L('ASSEMBLE', 'Собрать')}</Button>
        </div>
        <Caliper label={L('Disassembly', 'Разборка')} min={0} max={3} step={0.005} value={p} marks={[1, 2]} onGrab={stop} onChange={apply} format={(v) => (v < 0.01 ? 'L0' : `L${Math.min(3, Math.ceil(v - 0.01))}, ${Math.round((v / 3) * 100)}%`)} />
        <div className="line">
          {[0, 1, 2, 3].map((l) => <Button key={l} small active={Math.abs(p - l) < 0.02} onClick={() => run(l)}>{`L${l}`}</Button>)}
          <Button small onClick={() => { set({ selected: null, isolated: false }); live.explode += 0.003; rig.reset(); }}>{L('Reset view', 'Сбросить вид')}</Button>
        </div>
      </div>
    </>
  );
}
