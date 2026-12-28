import { useState } from 'react';
import { goal } from '@/animations/live';
import { useApp, type Finish, type ScreenMode, type StudioId } from '@/app/store';
import { useL } from '@/data/i18n';
import { FINISHES } from '@/device/materials';
import { rig } from '@/scenes/CameraRig';
import { Button, Choice, Toggle } from '../ui';

export default function Studio() {
  const L = useL();
  const s = useApp();
  const [spin, setSpin] = useState(false);
  const save = (): void => {
    const a = document.createElement('a');
    a.href = rig.capture();
    a.download = `galaxy-s20-ultra-${s.studio}.png`;
    a.click();
  };
  return (
    <>
      <aside className="bench">
        <h2>{L('Photo studio', 'Фотостудия')}</h2>
        <Choice<StudioId> label={L('Studio', 'Студия')} value={s.studio} onChange={(studio) => s.set({ studio })}
          options={[{ id: 'black', label: L('Black', 'Чёрная') }, { id: 'white', label: L('White', 'Белая') }, { id: 'blue', label: L('Blue tech', 'Синяя') }, { id: 'macro', label: L('Macro', 'Макро') }, { id: 'float', label: L('Dusk', 'Сумерки') }]} />
        <h3>{L('Finish', 'Цвет')}</h3>
        <Choice<Finish> label={L('Finish', 'Цвет')} value={s.finish} onChange={(finish) => s.set({ finish })} options={(Object.keys(FINISHES) as Finish[]).map((id) => ({ id, label: L(FINISHES[id].en, FINISHES[id].ru) }))} />
        <h3>{L('Screen', 'Экран')}</h3>
        <Choice<ScreenMode> label={L('Screen', 'Экран')} value={s.screen} onChange={(screen) => { s.set({ screen }); goal.screen = screen === 'off' ? 0 : 1; }} options={[{ id: 'home', label: L('Home', 'Главный') }, { id: 'colour', label: L('Colour', 'Цвета') }, { id: 'off', label: L('Off', 'Выключен') }]} />
        <h3>{L('Position', 'Положение')}</h3>
        <div className="line">
          <Button small onClick={() => rig.reset()}>{L('Three quarter', 'Три четверти')}</Button><Button small onClick={() => rig.face('back')}>{L('Back', 'Сзади')}</Button><Button small onClick={() => rig.face('front')}>{L('Front', 'Спереди')}</Button><Button small onClick={() => rig.face('side')}>{L('Edge', 'Торец')}</Button>
        </div>
        <h3>{L('Macro targets', 'Что снять крупно')}</h3>
        <div className="line">
          <Button small onClick={() => rig.focus('wide-lens-1')}>{L('Lens coating', 'Покрытие линзы')}</Button><Button small onClick={() => { rig.face('port'); setTimeout(() => rig.focus('usb-c-contacts'), 700); }}>{L('USB contacts', 'Контакты USB')}</Button><Button small onClick={() => rig.focus('periscope-window')}>{L('Periscope', 'Перископ')}</Button>
        </div>
        <Toggle on={s.dof} onChange={(dof) => s.set({ dof })}>{L('Shallow depth of field', 'Малая глубина резкости')}</Toggle>
        <Toggle on={spin} onChange={(v) => { setSpin(v); goal.spin = v ? 1 : 0; }}>{L('Turntable', 'Поворотный стол')}</Toggle>
        <div className="line"><Button primary onClick={save}>{L('Save PNG', 'Сохранить PNG')}</Button><Button onClick={() => s.set({ uiHidden: true })}>{L('Hide interface', 'Скрыть интерфейс')}</Button></div>
      </aside>
      {s.uiHidden && <button type="button" className="restore" onClick={() => s.set({ uiHidden: false })}>{L('Show interface', 'Показать интерфейс')}</button>}
    </>
  );
}
