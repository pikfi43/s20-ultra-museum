import { useState } from 'react';
import { RIVALS, type Rival } from '@/data/arena';
import { useL, useV } from '@/data/i18n';
import { Choice, Note } from '../ui';

type Topic = 'size' | 'display' | 'camera' | 'speed' | 'battery' | 'charging' | 'body' | 'network';

export default function Arena() {
  const L = useL();
  const V = useV();
  const [topic, setTopic] = useState<Topic>('size');
  const none = L('not stated', 'не указано');
  const T: Record<Topic, { label: string; num: ((r: Rival) => number | null) | null; text: (r: Rival) => string; note: string }> = {
    size: { label: L('Size and weight', 'Размер и вес'), num: (r) => r.h, text: (r) => `${r.h} × ${r.w} × ${r.d} ${L('mm', 'мм')}, ${r.g} ${L('g', 'г')}`, note: L('Outlines are drawn to one scale. The S20 Ultra is the tallest here; the iPhone is the heaviest.', 'Контуры в одном масштабе. S20 Ultra здесь самый высокий, а iPhone самый тяжёлый.') },
    display: { label: L('Display', 'Дисплей'), num: (r) => r.hz, text: (r) => `${r.screen}", ${r.res}, ${r.hz ? `${r.hz} ${L('Hz', 'Гц')}` : `${L('refresh rate not stated', 'частота не указана')}`}`, note: L('Bars show the maximum refresh rate. The S20 Ultra reaches 120 Hz only after switching down to FHD+.', 'Полосы показывают максимальную частоту. S20 Ultra даёт 120 Гц только после переключения на FHD+.') },
    camera: { label: L('Cameras', 'Камеры'), num: (r) => r.mp, text: (r) => `${r.mp} ${L('MP', 'МП')}, ${r.sensor}, ${L('zoom', 'зум')} ${r.zoom}${r.zoomMm ? ` (${r.zoomMm} ${L('mm', 'мм')})` : ''}`, note: L('Bars show main camera megapixels, which say little about picture quality on their own. Sensor size and optical reach matter as much. The 10x of the Mi 10 Pro is hybrid, not optical.', 'Полосы показывают мегапиксели основной камеры, а сами по себе они мало говорят о качестве. Размер сенсора и оптика важны не меньше. 10x у Mi 10 Pro это гибридный зум, а не оптический.') },
    speed: { label: L('Processor', 'Процессор'), num: null, text: (r) => r.chip, note: L('No scores here: benchmark results depend on the test, the version and the temperature. The Exynos and Snapdragon versions of the S20 Ultra are different machines.', 'Баллов здесь нет: результаты зависят от теста, версии и нагрева. Версии S20 Ultra на Exynos и Snapdragon это разные устройства.') },
    battery: { label: L('Battery', 'Аккумулятор'), num: (r) => r.mah, text: (r) => `${r.mah} ${L('mAh', 'мА·ч')}`, note: L('Capacity is not running time. A 120 Hz screen and an early 5G modem use more of it.', 'Ёмкость это не время работы. Экран 120 Гц и ранний модем 5G расходуют её быстрее.') },
    charging: { label: L('Charging', 'Зарядка'), num: (r) => r.wired, text: (r) => `${r.wired ? `${r.wired} ${L('W wired', 'Вт по кабелю')}` : L('wired not stated', 'проводная не указана')}, ${r.wireless ? `${r.wireless} ${L('W wireless', 'Вт без кабеля')}` : `${L('wireless power not stated', 'беспроводная не указана')}`}`, note: L('The iPhone figure is its bundled adapter. The 45 W charger for the S20 Ultra was sold separately.', 'Для iPhone указан адаптер из комплекта. Зарядка 45 Вт для S20 Ultra продавалась отдельно.') },
    body: { label: L('Materials', 'Материалы'), num: null, text: (r) => r.body ?? none, note: L('Only what the linked source states. A gap means the source is silent, not that the material is worse.', 'Только то, что сказано в источнике. Пробел значит, что источник молчит, а не что материал хуже.') },
    network: { label: L('5G', '5G'), num: null, text: (r) => (r.fiveG ? L('Yes', 'Есть') : L('No, LTE only', 'Нет, только LTE')), note: L('Spring 2020 was the first season when most new flagships had 5G.', 'Весна 2020 года стала первым сезоном, когда 5G был у большинства новых флагманов.') },
  };
  const t = T[topic];
  const max = t.num ? Math.max(...RIVALS.map((r) => t.num!(r) ?? 0)) : 1;
  return (
    <section className="arena">
      <h2>{L('Five flagships, one season', 'Пять флагманов одного сезона')}</h2>
      <Choice<Topic> label={L('Compare', 'Сравнить')} value={topic} onChange={setTopic} options={(Object.keys(T) as Topic[]).map((id) => ({ id, label: T[id].label }))} />
      {topic === 'size' && (
        <svg className="outlines" viewBox="0 0 480 180" role="img" aria-label={L('Phone outlines to scale', 'Контуры телефонов в масштабе')}>
          {RIVALS.map((r, i) => <g key={r.id} className={i ? '' : 'own'}><rect x={i * 96 + 48 - r.w / 2} y={174 - r.h} width={r.w} height={r.h} rx={9} /><rect x={i * 96 + 48 - r.w / 2 + 3} y={174 - r.h + 4} width={r.w - 6} height={r.h - 8} rx={6.5} className="scr" /><text x={i * 96 + 48} y={100}>{V(String(r.h))}</text></g>)}
        </svg>
      )}
      <ul className="duel">
        {RIVALS.map((r, i) => {
          const v = t.num?.(r);
          return (
            <li key={r.id} className={i ? '' : 'own'}>
              <a href={r.source} target="_blank" rel="noreferrer" title={L('Open source', 'Открыть источник')}>{r.name}</a>
              {t.num && topic !== 'size' && <span className="bar"><i style={{ width: `${((v ?? 0) / max) * 100}%` }} /></span>}
              <span>{V(t.text(r))}</span>
            </li>
          );
        })}
      </ul>
      <Note>{t.note} {L('Each name links to its source.', 'Каждое название ведёт к источнику.')}</Note>
    </section>
  );
}
