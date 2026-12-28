import { useApp } from '@/app/store';
import { getPart, partById, registry, relatedTo, sizeOf } from '@/device/registry';
import { useL, useT, useV } from '@/data/i18n';
import { rig } from '@/scenes/CameraRig';
import { sfx } from '@/audio/sound';
import { Button, Rows } from './ui';

const STATUS = {
  confirmed: { en: 'Confirmed by a source', ru: 'Подтверждено источником' },
  approximated: { en: 'Exists, but shape or position is approximate', ru: 'Деталь есть, форма или место приблизительны' },
  schematic: { en: 'Schematic: shown to explain, not measured', ru: 'Схематично: для объяснения, без замеров' },
} as const;

export function PartCard({ tools = true }: { tools?: boolean }) {
  const L = useL();
  const T = useT();
  const V = useV();
  const id = useApp((s) => s.selected);
  const isolated = useApp((s) => s.isolated);
  const { set, select, toggleHidden } = useApp.getState();
  if (!id || !partById.has(id)) return null;
  const p = getPart(id);
  const [w, h, d] = sizeOf(p);
  const f = (v: number): string => (v < 1 ? v.toFixed(2) : v.toFixed(1));
  const side = p.pivot[1] > 0.03 ? L('upper part', 'верхняя часть') : p.pivot[1] < -0.055 ? L('lower part', 'нижняя часть') : L('middle', 'середина');
  const depth = (p.pivot[2] + 0.0044) * 1000;
  return (
    <article className="card" key={id} aria-live="polite">
      <h2>{T(p.part_name)}</h2>
      <p>{T(p.description)}</p>
      {p.note && <p className="card-fact">{T(p.note)}</p>}
      <Rows rows={[
        ...p.specs.map(([k, v]) => [T(k), V(T(v))] as const),
        [L('Material', 'Материал'), T(p.material)],
        [L('Model size', 'Размер в модели'), `${f(w)} × ${f(h)} × ${f(d)} ${L('mm', 'мм')}`],
        [L('Location', 'Расположение'), `${side}, ${f(Math.max(0, depth))} ${L('mm from the screen', 'мм от экрана')}`],
        [L('Accuracy', 'Точность'), <span key="s" className={`status status-${p.geometry_status}`}>{L(STATUS[p.geometry_status].en, STATUS[p.geometry_status].ru)}</span>],
        [L('Source', 'Источник'), T(registry.sources[p.source_reference] ?? p.source_reference)],
      ]} />
      {tools && (
        <div className="line">
          <Button small onClick={() => rig.focus(id)}>{L('Move closer', 'Приблизить')}</Button>
          <Button small active={isolated} onClick={() => { set({ isolated: !isolated }); if (!isolated) rig.focus(id); }}>{L('Isolate', 'Изолировать')}</Button>
          <Button small onClick={() => toggleHidden(id)}>{L('Hide', 'Скрыть')}</Button>
          <Button small onClick={() => select(null)}>{L('Close', 'Закрыть')}</Button>
        </div>
      )}
      <div className="related">
        <h3>{L('Works with', 'Работает вместе с')}</h3>
        {relatedTo(p).map((r) => <button key={r} type="button" onClick={() => { sfx.pick(r); select(r); }}>{T(getPart(r).part_name)}</button>)}
      </div>
    </article>
  );
}

/** Name of whatever is under the cursor, so the visitor knows what a click will open. */
export function HoverName() {
  const T = useT();
  const id = useApp((s) => s.hovered);
  const selected = useApp((s) => s.selected);
  if (!id || id === selected || !partById.has(id)) return null;
  return <div className="hover-name">{T(getPart(id).part_name)}</div>;
}
