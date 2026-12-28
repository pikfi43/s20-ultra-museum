import { useEffect, useMemo, useState } from 'react';
import { TOUCH } from '@/app/input';
import { useApp } from '@/app/store';
import { Button } from '@/components/ui';
import { useL } from '@/data/i18n';
import { seating } from '@/device/pose';
import type { GroupId } from '@/device/registry';
import { pieceById, PIECES } from './assembly';
import { useBuild } from './BuildDrag';

export default function BuildRoom() {
  const L = useL();
  const { installed, carrying, set } = useApp();
  const b = useBuild();
  const [, tick] = useState(0);
  const tray = useMemo(() => [...PIECES].sort((a, z) => ((a.id.charCodeAt(0) * 7) % 11) - ((z.id.charCodeAt(0) * 7) % 11)), []);
  useEffect(() => { useBuild.getState().reset(); }, []);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const name = (id: GroupId): string => { const p = pieceById(id); return L(p.en, p.ru); };
  const secs = b.startedAt ? Math.floor(((b.finishedAt || Date.now()) - b.startedAt) / 1000) : 0;
  const done = installed.length === PIECES.length;
  const m = b.message;
  return (
    <aside className="bench">
      <h2>{done ? L('It works', 'Готово') : L('Build your S20 Ultra', 'Соберите S20 Ultra')}</h2>
      <p>{done ? L(`Assembled in ${secs} s with ${b.misses} wrong moves.`, `Собрано за ${secs} с, ошибок: ${b.misses}.`)
        : TOUCH ? L('Tap a piece in the list, then drag it over its outline and let go. Green means it will fit, red means something has to go in first.', 'Нажмите на узел в списке, ведите его пальцем к контуру и отпустите. Зелёный: можно ставить. Красный: сначала нужна другая деталь.') : L('Pick a piece, move it over its outline in the chassis and click to set it down. Green means it will fit, red means something has to go in first.', 'Возьмите узел, поднесите к контуру в корпусе и нажмите, чтобы установить. Зелёный: можно ставить. Красный: сначала нужна другая деталь.')}</p>
      <p className={`verdict${m ? ` verdict-${m.kind}` : ''}`} role="status">
        {m?.kind === 'order' && `${L(pieceById(m.piece).whyEn, pieceById(m.piece).whyRu)} ${L('Missing:', 'Не хватает:')} ${m.missing.map(name).join(', ')}.`}
        {m?.kind === 'place' && L('Right piece, wrong place. Compare its outline with the openings in the chassis.', 'Узел верный, место нет. Сравните его контур с вырезами в корпусе.')}
        {!m && (carrying ? L(`Holding: ${name(carrying as GroupId)}`, `В руке: ${name(carrying as GroupId)}`) : `${installed.length} / ${PIECES.length}, ${secs} ${L('s', 'с')}`)}
      </p>
      <ul className="tray">
        {tray.map((p) => {
          const inn = installed.includes(p.id);
          return <li key={p.id}><button type="button" disabled={inn} aria-pressed={carrying === p.id} onClick={() => { b.begin(); b.say(null); set({ carrying: carrying === p.id ? null : p.id }); }}><span>{L(p.en, p.ru)}</span><span>{inn ? L('set', 'на месте') : ''}</span></button></li>;
        })}
      </ul>
      <div className="line"><Button small onClick={() => { seating.clear(); b.reset(); set({ installed: [], carrying: null }); }}>{L('Start over', 'Начать заново')}</Button></div>
    </aside>
  );
}
