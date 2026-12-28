import { useEffect, useState } from 'react';
import { goal } from '@/animations/live';
import { useApp, type CutAxis, type Finish, type ViewMode } from '@/app/store';
import { TOUCH } from '@/app/input';
import { useL, useT } from '@/data/i18n';
import { FINISHES, shared } from '@/device/materials';
import { PARTS } from '@/device/registry';
import { rig } from '@/scenes/CameraRig';
import { HoverName, PartCard } from '../PartCard';
import { Button, Caliper, Choice, Note } from '../ui';

const HALF: Record<CutAxis, number> = { x: 38.6, y: 84, z: 4.5 };
/** Plane keeps the side away from the viewer. Device space equals world space here except for scale. */
function setCut(axis: CutAxis, mm: number): void {
  shared.cutPlane.normal.set(axis === 'x' ? -1 : 0, axis === 'y' ? -1 : 0, axis === 'z' ? -1 : 0);
  shared.cutPlane.constant = mm / 10;
}

function Cut() {
  const L = useL();
  const T = useT();
  const axis = useApp((s) => s.cutAxis);
  const set = useApp((s) => s.set);
  const [mm, setMm] = useState(axis === 'z' ? 0.4 : -14);
  useEffect(() => { setCut(axis, mm); }, [axis, mm]);
  const i = { x: 0, y: 1, z: 2 }[axis];
  const crossed = PARTS.filter((p) => p.bounds.min[i]! * 1000 <= mm && p.bounds.max[i]! * 1000 >= mm && !p.part_id.startsWith('screw-') && !p.part_id.includes('passives'));
  const names = [...crossed].sort((a, b) => b.triangles - a.triangles).slice(0, 9);
  return (
    <>
      <Choice<CutAxis> label={L('Cut direction', 'Направление среза')} value={axis} onChange={(a) => { set({ cutAxis: a }); setMm(a === 'z' ? 0.4 : a === 'y' ? 38.4 : -14); if (a === 'z') rig.face('back'); else rig.reset(); }}
        options={[{ id: 'x', label: L('Lengthwise', 'Вдоль') }, { id: 'y', label: L('Across', 'Поперёк') }, { id: 'z', label: L('By depth', 'По глубине') }]} />
      <Caliper label={axis === 'z' ? L('Depth from the screen', 'Глубина от экрана') : L('Cut position', 'Положение среза')} min={-HALF[axis]} max={HALF[axis] + (axis === 'z' ? 2.4 : 0)} value={mm} step={axis === 'z' ? 0.02 : 0.2} onChange={setMm}
        format={(v) => `${(axis === 'z' ? v + 4.4 : v + HALF[axis]).toFixed(axis === 'z' ? 2 : 1)} ${L('mm', 'мм')}`} />
      <h3>{L(`The blade passes through ${crossed.length} parts`, `Срез проходит через детали: ${crossed.length}`)}</h3>
      <ul className="names">{names.map((p) => <li key={p.part_id}>{T(p.part_name)}</li>)}</ul>
    </>
  );
}

export default function Device() {
  const L = useL();
  const s = useApp();
  const [energy, setEnergy] = useState(35);
  const setView = (view: ViewMode): void => {
    s.set({ view, selected: null, isolated: false });
    goal.glass = view === 'solid' ? 0 : 1;
  };
  useEffect(() => { goal.energy = energy / 100; }, [energy]);
  return (
    <aside className="bench">
      {s.selected ? <PartCard /> : (
        <>
          <h2>{L('The device', 'Устройство')}</h2>
          <p>{TOUCH ? L('Drag to turn it, pinch to come closer, tap any part to read about it.', 'Тяните, чтобы повернуть, разводите пальцы, чтобы приблизить. Нажмите на деталь, чтобы узнать о ней.') : L('Drag to turn it, scroll to come closer, click any part to read about it.', 'Тяните, чтобы повернуть, крутите колесо, чтобы приблизить. Нажмите на деталь, чтобы узнать о ней.')}</p>
          <Choice<ViewMode> label={L('View', 'Вид')} value={s.view} onChange={setView}
            options={[{ id: 'solid', label: L('Solid', 'Обычный') }, { id: 'glass', label: L('X-ray', 'Насквозь') }, { id: 'xray', label: L('Radiograph', 'Рентген') }, { id: 'cut', label: L('Cutaway', 'Разрез') }]} />
          {s.view === 'solid' && (
            <>
              <div className="line">
                <Button small onClick={() => rig.face('back')}>{L('Back', 'Сзади')}</Button><Button small onClick={() => rig.face('front')}>{L('Front', 'Спереди')}</Button>
                <Button small onClick={() => rig.face('side')}>{L('Edge, 8.8 mm', 'Торец, 8,8 мм')}</Button><Button small onClick={() => rig.face('port')}>{L('Port', 'Разъём')}</Button>
              </div>
              <h3>{L('Finish', 'Цвет')}</h3>
              <div className="finishes" role="radiogroup" aria-label={L('Finish', 'Цвет')}>
                {(Object.keys(FINISHES) as Finish[]).map((f) => (
                  <button key={f} type="button" role="radio" aria-checked={s.finish === f} onClick={() => s.set({ finish: f })}><i style={{ background: FINISHES[f].back }} />{L(FINISHES[f].en, FINISHES[f].ru)}</button>
                ))}
              </div>
              <h3>{L('Start with', 'С чего начать')}</h3>
              <div className="related">
                {(['camera-glass', 'periscope-window', 'button-power', 'usb-c-shell', 'antenna-breaks', 'sim-tray'] as const).map((id) => <PartLink key={id} id={id} />)}
              </div>
            </>
          )}
          {s.view === 'glass' && <Note>{L('The shell turns to glass and everything inside stays solid. Click a component to read about it.', 'Корпус становится стеклянным, а всё внутри остаётся на виду. Нажмите на компонент, чтобы узнать о нём.')}</Note>}
          {s.view === 'xray' && (
            <>
              <Caliper label={L('Beam energy', 'Энергия пучка')} min={0} max={100} value={energy} step={1} unit="%" onChange={setEnergy} />
              <Note>{L('Raise the energy and light materials vanish first: glass, plastic, graphite. Steel, solder and magnets stay dark the longest. Compare it with the real scan in the iFixit teardown. Densities here are ranked, not measured.', 'Поднимайте энергию, и первыми исчезнут лёгкие материалы: стекло, пластик, графит. Дольше всех тёмными остаются сталь, припой и магниты. Сравните с настоящим снимком из разборки iFixit. Плотности здесь упорядочены, а не измерены.')}</Note>
            </>
          )}
          {s.view === 'cut' && <Cut />}
        </>
      )}
      <HoverName />
    </aside>
  );
}

function PartLink({ id }: { id: string }) {
  const T = useT();
  const p = PARTS.find((q) => q.part_id === id)!;
  return <button type="button" onClick={() => { if (id === 'camera-glass' || id === 'periscope-window') rig.face('back'); if (id === 'usb-c-shell') rig.face('port'); else rig.focus(id); useApp.getState().select(id); }}>{T(p.part_name)}</button>;
}
