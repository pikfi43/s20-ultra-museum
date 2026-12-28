import { useEffect, useState } from 'react';
import { goal } from '@/animations/live';
import { useApp, type ScreenMode } from '@/app/store';
import { HoverName, PartCard } from '@/components/PartCard';
import { Button, Caliper, Choice, Note, Rows } from '@/components/ui';
import { useL } from '@/data/i18n';
import { rig } from '@/scenes/CameraRig';
import { BlackLevel, Gamut, RefreshRace, TouchTrace } from './demos';

type Tab = 'layers' | 'rate' | 'black' | 'colour' | 'touch';
export default function DisplayRoom() {
  const L = useL();
  const s = useApp();
  const [tab, setTab] = useState<Tab>('layers');
  const [open, setOpen] = useState(0);
  useEffect(() => { const t = setTimeout(() => setOpen(100), 1000); return () => clearTimeout(t); }, []);
  useEffect(() => { goal.layers = open / 100; }, [open]);
  const power = (): void => { goal.screen = 0; setTimeout(() => { goal.screen = 1; }, 900); };
  const pixels = (): void => {
    setOpen(0);
    s.set({ screen: 'home', selected: null });
    rig.face('front');
    setTimeout(() => { const c = rig.controls; if (!c) return; c.smoothTime = 1.4; void c.moveTo(0.3, 4.2, -0.37, true); void c.dollyTo(0.28, true); }, 900);
  };
  return (
    <aside className="bench">
      {s.selected ? <PartCard tools={false} /> : (
        <>
          <h2>Dynamic AMOLED 2X</h2>
          <Choice<Tab> label={L('Topic', 'Тема')} value={tab} onChange={(t) => { setTab(t); setOpen(t === 'touch' || t === 'layers' ? 100 : 0); if (t === 'layers' || t === 'touch') rig.reset(); else rig.face('front'); }} options={[{ id: 'layers', label: L('Layers', 'Слои') }, { id: 'rate', label: L('Refresh', 'Частота') }, { id: 'black', label: L('Black', 'Чёрный') }, { id: 'colour', label: L('Colour', 'Цвет') }, { id: 'touch', label: L('Touch', 'Касание') }]} />
          {tab === 'layers' && (
            <>
              <Caliper label={L('Layers apart', 'Расстояние между слоями')} min={0} max={100} step={0.5} unit="%" value={open} onChange={setOpen} />
              <Rows rows={[[L('Diagonal', 'Диагональ'), '6.9"'], [L('Resolution', 'Разрешение'), '3200 × 1440'], [L('Refresh', 'Частота'), L('60 Hz at QHD+, 120 Hz at FHD+', '60 Гц в QHD+, 120 Гц в FHD+')], ['HDR', 'HDR10+']]} />
              <h3>{L('Picture', 'Изображение')}</h3>
              <Choice<ScreenMode> label={L('Picture', 'Изображение')} value={s.screen} onChange={(screen) => s.set({ screen })} options={[{ id: 'home', label: L('Home', 'Главный') }, { id: 'colour', label: L('Colour wheel', 'Цветовой круг') }, { id: 'off', label: L('Black', 'Чёрный') }]} />
              <div className="line"><Button small onClick={power}>{L('Switch off and on', 'Выключить и включить')}</Button><Button small primary onClick={pixels}>{L('Fly to the subpixels', 'К субпикселям')}</Button><Button small onClick={() => { rig.reset(); setOpen(100); }}>{L('Reset view', 'Сбросить вид')}</Button></div>
              <Note>{L('From the outside in: cover glass, touch layer, AMOLED panel, cushion, copper, fingerprint sensor. The touch layer and cushion are separated for clarity. Subpixels follow the diamond PenTile pattern Samsung uses; their exact sizes are schematic.', 'Снаружи внутрь: защитное стекло, сенсорный слой, панель AMOLED, подложка, медь, сканер отпечатка. Сенсорный слой и подложка разделены для наглядности. Субпиксели повторяют схему Diamond PenTile от Samsung, их точные размеры условны.')}</Note>
            </>
          )}
          {tab === 'rate' && <RefreshRace />}
          {tab === 'black' && <BlackLevel />}
          {tab === 'colour' && <Gamut />}
          {tab === 'touch' && <TouchTrace />}
        </>
      )}
      <HoverName />
    </aside>
  );
}
