import { useEffect, useState } from 'react';
import { goal } from '@/animations/live';
import { useApp, type CamModule } from '@/app/store';
import { HoverName, PartCard } from '@/components/PartCard';
import { Button, Caliper, Choice, Note, Rows, Toggle } from '@/components/ui';
import { useL, useV } from '@/data/i18n';
import { rig } from '@/scenes/CameraRig';
import { NonaBench, PulseTimer, UprightLens } from './demos';
import { Viewfinder } from './Viewfinder';

type Demo = 'module' | 'zoom' | 'extra';

export default function CameraRoom() {
  const L = useL();
  const V = useV();
  const s = useApp();
  const [open, setOpen] = useState(0);
  const [demo, setDemo] = useState<Demo>('module');
  useEffect(() => { const t = setTimeout(() => setOpen(100), 900); return () => clearTimeout(t); }, [s.camModule]);
  useEffect(() => { goal.bench = s.camCompare ? 0 : open / 100; goal.compare = s.camCompare ? 1 : 0; }, [open, s.camCompare]);
  const M: Record<CamModule, { name: string; text: string; rows: [string, string][] }> = {
    wide: { name: L('Wide, 108 MP', 'Основная, 108 МП'), text: L('The largest module. Light falls straight through the stack onto a 1/1.33 inch sensor, and four coils shift the lens to cancel hand shake.', 'Самый крупный модуль. Свет идёт прямо через линзы на сенсор 1/1,33 дюйма, а четыре катушки сдвигают объектив и гасят дрожание рук.'), rows: [[L('Sensor', 'Сенсор'), 'ISOCELL Bright HM1'], [L('Aperture', 'Светосила'), 'f/1.8'], [L('Equivalent', 'Эквивалент'), '26 mm'], [L('Pixel', 'Пиксель'), '0.8 µm, 2.4 µm 3×3']] },
    tele: { name: L('Periscope, 48 MP', 'Перископ, 48 МП'), text: L('Light enters through the rectangular window, a prism turns it sideways, and the lenses lie along the phone. The prism itself tilts to cancel hand shake.', 'Свет входит в прямоугольное окно, призма поворачивает его вбок, а линзы лежат вдоль телефона. Дрожание рук гасит сама призма, она наклоняется.'), rows: [[L('Sensor', 'Сенсор'), '1/2", 0.8 µm'], [L('Aperture', 'Светосила'), 'f/3.5'], [L('Equivalent', 'Эквивалент'), '102–103 mm'], [L('Optical reach', 'Оптический зум'), '4x']] },
    uw: { name: L('Ultra-wide, 12 MP', 'Сверхширокая, 12 МП'), text: L('Fewer pixels, but each is 1.4 µm across. The bulging front element collects light from 120 degrees.', 'Пикселей меньше, зато каждый по 1,4 мкм. Выпуклая передняя линза собирает свет с угла 120 градусов.'), rows: [[L('Pixel', 'Пиксель'), '1.4 µm'], [L('Aperture', 'Светосила'), 'f/2.2'], [L('Equivalent', 'Эквивалент'), '13 mm']] },
    tof: { name: L('DepthVision', 'Датчик глубины'), text: L('It takes no pictures. An infrared emitter lights the scene, and the sensor times the light on its way back.', 'Он не снимает фото. Инфракрасный излучатель освещает сцену, а сенсор засекает, когда свет вернётся.'), rows: [[L('Resolution', 'Разрешение'), '0.3 MP'], [L('Method', 'Метод'), L('time of flight', 'время пролёта')]] },
  };
  const m = M[s.camModule];
  const extra = s.camModule === 'wide' ? L('Pixel binning', 'Объединение пикселей') : s.camModule === 'tele' ? L('Why fold it', 'Зачем складывать') : s.camModule === 'tof' ? L('Time of flight', 'Время пролёта') : null;
  return (
    <aside className="bench">
      {s.selected ? <PartCard tools={false} /> : (
        <>
          <h2>{L('Camera lab', 'Лаборатория камер')}</h2>
          <Choice<CamModule> label={L('Camera', 'Камера')} value={s.camModule} onChange={(camModule) => { setOpen(0); setDemo('module'); s.set({ camModule, camCompare: false }); }} options={(Object.keys(M) as CamModule[]).map((id) => ({ id, label: M[id].name }))} />
          <Choice<Demo> label={L('Topic', 'Тема')} value={demo} onChange={(d) => { setDemo(d); s.set({ camCompare: false }); }} options={[{ id: 'module' as const, label: L('Inside', 'Устройство') }, ...(s.camModule === 'wide' || s.camModule === 'tele' ? [{ id: 'zoom' as const, label: L('Optical zoom', 'Оптический зум') }] : []), ...(extra ? [{ id: 'extra' as const, label: extra }] : [])]} />
          {demo === 'module' && (
            <>
              <p>{m.text}</p>
              <Rows rows={m.rows.map(([k, v]) => [k, V(v)] as const)} />
              <Caliper label={L('Opened', 'Раскрытие')} min={0} max={100} step={0.5} unit="%" value={open} onChange={(v) => { setOpen(v); if (s.camCompare) s.set({ camCompare: false }); }} />
              <Toggle on={s.camRays} onChange={(camRays) => s.set({ camRays })}>{L('Show the light path', 'Показать путь света')}</Toggle>
              <div className="line"><Button small active={s.camCompare} onClick={() => s.set({ camCompare: !s.camCompare })}>{L('Compare sizes', 'Сравнить размеры')}</Button><Button small onClick={() => rig.reset()}>{L('Reset view', 'Сбросить вид')}</Button></div>
              <Note>{s.camCompare ? L('All modules at one scale: periscope, wide, ultra-wide, DepthVision.', 'Все модули в одном масштабе: перископ, основная, сверхширокая, датчик глубины.') : L('Click any element to see what it does. Element count, shapes and rays are schematic; modules, sensors and prism are confirmed by teardowns.', 'Нажмите на любой элемент, чтобы узнать его роль. Число линз, их форма и лучи условны, а модули, сенсоры и призма подтверждены разборками.')}</Note>
            </>
          )}
          {demo === 'zoom' && <Viewfinder />}
          {demo === 'extra' && (s.camModule === 'wide' ? <NonaBench /> : s.camModule === 'tele' ? <UprightLens /> : <PulseTimer />)}
        </>
      )}
      <HoverName />
    </aside>
  );
}
