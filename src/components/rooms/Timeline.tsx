import { useState } from 'react';
import { MOMENTS } from '@/data/timeline';
import { useL, useT, useV } from '@/data/i18n';
import { rig, timelineIndex } from '@/scenes/CameraRig';
import { Button } from '../ui';

export default function Timeline() {
  const L = useL();
  const T = useT();
  const V = useV();
  const [i, setI] = useState(() => { timelineIndex.value = 0; return 0; });
  const go = (n: number): void => { timelineIndex.value = n; setI(n); rig.reset(); };
  const m = MOMENTS[i]!;
  return (
    <aside className="bench">
      <h2>{L('What changed in 2020', 'Что изменилось в 2020 году')}</h2>
      <ol className="stops">{MOMENTS.map((q, k) => <li key={q.en}><button type="button" aria-current={k === i || undefined} onClick={() => go(k)}>{L(q.en, q.ru)}</button></li>)}</ol>
      <div key={i} className="swap moment">
        <p className="figure">{V(m.value)}</p>
        <h3>{L('Before', 'До')}</h3><p>{L(m.beforeEn, m.beforeRu)}</p>
        <h3>{L('S20 Ultra and after', 'S20 Ultra и дальше')}</h3><p>{L(m.afterEn, m.afterRu)}</p>
        <p className="sources">{L('Sources: ', 'Источники: ')}{m.sources.map(([n, u], k) => <span key={u}>{k > 0 && ', '}<a href={u} target="_blank" rel="noreferrer">{T(n)}</a></span>)}</p>
      </div>
      <div className="line"><Button small disabled={i === 0} onClick={() => go(i - 1)}>{L('Previous', 'Назад')}</Button><Button small disabled={i === MOMENTS.length - 1} onClick={() => go(i + 1)}>{L('Next', 'Дальше')}</Button></div>
    </aside>
  );
}
