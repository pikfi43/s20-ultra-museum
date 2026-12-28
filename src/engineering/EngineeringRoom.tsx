import { useEffect, useRef, useState } from 'react';
import { goal } from '@/animations/live';
import { useApp, type EngTopic } from '@/app/store';
import { sfx } from '@/audio/sound';
import { HoverName, PartCard } from '@/components/PartCard';
import { Button, Caliper, Choice, Note, Rows, Toggle } from '@/components/ui';
import { cssInk, useCanvas } from '@/components/useCanvas';
import { useL, useV } from '@/data/i18n';
import { RADIOS } from '@/device/looks';
import { shared } from '@/device/materials';
import { ChipDiagram } from './ChipDiagram';
import { stepCell, stepThermal, type Cell, type Thermal } from './models';

function Chip() {
  const L = useL();
  useEffect(() => { goal.chip = 1; return () => { goal.chip = 0; }; }, []);
  return (
    <>
      <p>{L('The memory sits on top of the processor like a second floor. Lift it, and the Exynos 990 shows its die: 10.74 by 8.55 mm.', 'Память стоит на процессоре, как второй этаж. Под ней кристалл Exynos 990 размером 10,74 на 8,55 мм.')}</p>
      <Rows rows={[[L('Process', 'Техпроцесс'), '7 nm EUV'], ['CPU', '2 M5, 2 Cortex-A76, 4 Cortex-A55'], ['GPU', 'Mali-G77 MP11'], ['NPU', L('dual core, over 10 TOPS with DSP', 'два ядра, свыше 10 TOPS вместе с DSP')], [L('Memory', 'Память'), 'LPDDR5, 5500 Mb/s']]} />
      <ChipDiagram />
    </>
  );
}

function Cooling() {
  const L = useL();
  const [cpu, setCpu] = useState(60);
  const [gpu, setGpu] = useState(30);
  const [chamber, setChamber] = useState(true);
  const state = useRef<Thermal>({ chip: 30, body: 27, power: 0 });
  const [view, setView] = useState(state.current);
  useEffect(() => {
    const t = setInterval(() => {
      for (let i = 0; i < 10; i++) state.current = stepThermal(state.current, cpu / 100, gpu / 100, chamber, 0.4); // forty seconds of phone time per second
      const s = state.current;
      const rise = s.chip - s.body;
      const [a, b, c, d] = shared.heat.value;
      a!.set(17.2, 38.7, rise * 0.55, chamber ? 9 : 7);
      b!.set(14, 34, rise * (chamber ? 0.45 : 0.18), chamber ? 26 : 13);
      c!.set(9.7, 24.7, 3 + cpu * 0.03, 6);
      d!.set(-14, 21, 2, 7);
      shared.ambient.value = s.body;
      setView({ ...s });
    }, 100);
    return () => clearInterval(t);
  }, [cpu, gpu, chamber]);
  return (
    <>
      <p>{L('Heat starts in one square centimetre. The copper chamber has to spread it over the whole frame before the chip slows down.', 'Тепло рождается на одном квадратном сантиметре. Медная камера должна разнести его по раме раньше, чем чип начнёт сбавлять ход.')}</p>
      <Caliper label={L('CPU load', 'Нагрузка CPU')} min={0} max={100} step={1} unit="%" value={cpu} onChange={setCpu} />
      <Caliper label={L('GPU load', 'Нагрузка GPU')} min={0} max={100} step={1} unit="%" value={gpu} onChange={setGpu} />
      <Toggle on={chamber} onChange={setChamber}>{L('Vapour chamber in place', 'Испарительная камера на месте')}</Toggle>
      <Rows rows={[[L('Chip', 'Чип'), `${view.chip.toFixed(1)} °C`], [L('Frame', 'Рама'), `${view.body.toFixed(1)} °C`], [L('Heat produced', 'Выделяется тепла'), `${view.power.toFixed(1)} ${L('W', 'Вт')}`], [L('Speed', 'Скорость'), view.chip > 80 ? L('reduced to cool down', 'снижена из-за нагрева') : L('full', 'полная')]]} />
      <div className="ramp"><i /><span>24 °C</span><span>70 °C</span></div>
      <Note>{L('A two-stage teaching model running forty times faster than life. The chamber is confirmed by a teardown; temperatures are not measurements of a real phone.', 'Учебная модель из двух ступеней, время ускорено в сорок раз. Камера подтверждена разборкой, но температуры не измерены на реальном телефоне.')}</Note>
    </>
  );
}

function Power() {
  const L = useL();
  const V = useV();
  const [src, setSrc] = useState<'0' | '15' | '25' | '45'>('45');
  const [load, setLoad] = useState<'0.6' | '2.2' | '6.5'>('0.6');
  const cell = useRef<Cell>({ charge: 0.08, temp: 25, flow: 0 });
  const log = useRef<number[]>([]);
  const [v, setV] = useState(cell.current);
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => {
      cell.current = stepCell(cell.current, Number(src), Number(load), 0.1 / 24); // two and a half minutes per second
      goal.charge = cell.current.charge;
      if (n++ % 4 === 0) { log.current.push(cell.current.charge); if (log.current.length > 240) log.current.shift(); }
      setV({ ...cell.current });
    }, 100);
    return () => clearInterval(t);
  }, [src, load]);
  const chart = useCanvas((g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = cssInk(); g.globalAlpha = 0.25; g.lineWidth = 1;
    [0, 0.5, 1].forEach((q) => { const y = 4 + (h - 8) * (1 - q); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); });
    g.globalAlpha = 1; g.strokeStyle = '#2d8fe0'; g.lineWidth = 2.5; g.beginPath();
    log.current.forEach((q, i) => { const x = (i / 239) * w, y = 4 + (h - 8) * (1 - q); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.stroke();
  });
  const left = v.flow > 0.05 ? ((1 - v.charge) * 19.3) / v.flow : v.flow < -0.05 ? (v.charge * 19.3) / -v.flow : 0;
  return (
    <>
      <div className="big-read"><output>{Math.round(v.charge * 100)}%</output><span>{v.flow >= 0 ? L('charging', 'зарядка') : L('discharging', 'разрядка')}, {V(Math.abs(v.flow).toFixed(1))} {L('W', 'Вт')}</span></div>
      <canvas ref={chart} style={{ height: 80 }} aria-label={L('Charge over time', 'Заряд во времени')} />
      <h3>{L('Charger', 'Зарядное устройство')}</h3>
      <Choice label={L('Charger', 'Зарядное устройство')} value={src} onChange={setSrc} options={[{ id: '0', label: L('None', 'Нет') }, { id: '15', label: L('15 W pad', 'Площадка 15 Вт') }, { id: '25', label: L('25 W', '25 Вт') }, { id: '45', label: L('45 W', '45 Вт') }]} />
      <h3>{L('Use', 'Нагрузка')}</h3>
      <Choice label={L('Use', 'Нагрузка')} value={load} onChange={setLoad} options={[{ id: '0.6', label: L('Standby', 'Ожидание') }, { id: '2.2', label: L('Video', 'Видео') }, { id: '6.5', label: L('Game', 'Игра') }]} />
      <Rows rows={[[L('Cell temperature', 'Температура'), `${v.temp.toFixed(1)} °C`], [L('At this power', 'При такой мощности'), left ? `${Math.floor(left)} ${L('h', 'ч')} ${Math.round((left % 1) * 60)} ${L('min', 'мин')}` : L('balanced', 'в балансе')], [L('Capacity', 'Ёмкость'), L('5000 mAh, 19.30 Wh', '5000 мА·ч, 19,30 Вт·ч')]]} />
      <Note>{L('A visual model, not electrochemistry. It shows why the last 20 percent take so long: the charger has to ease off to protect the cell.', 'Визуальная модель, а не электрохимия. Она показывает, почему последние 20 процентов идут так долго: зарядка снижает мощность, чтобы беречь элемент.')}</Note>
    </>
  );
}

function Audio() {
  const L = useL();
  const sound = useApp((s) => s.sound);
  const [hz, setHz] = useState(440);
  const [on, setOn] = useState(false);
  const [side, setSide] = useState<'-1' | '0' | '1'>('0');
  const [beat, setBeat] = useState<number[]>([1, 0, 0.5, 0, 1, 1, 0, 0]);
  const [step, setStep] = useState(-1);
  useEffect(() => { goal.tone = on ? 1 : 0; if (on) sfx.startTone(hz, Number(side)); else sfx.stopTone(); return () => sfx.stopTone(); }, [on, side, sound]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { sfx.setTone(hz); }, [hz]);
  useEffect(() => () => { goal.tone = 0; goal.buzz = 0; }, []);
  useEffect(() => {
    if (step < 0) { goal.buzz = 0; return; }
    const v = beat[step]!;
    goal.buzz = v;
    if (v) { sfx.buzz(0.1, v); navigator.vibrate?.(v * 100); }
    const off = setTimeout(() => { goal.buzz = 0; }, 90);
    const next = setTimeout(() => setStep(step + 1 < beat.length ? step + 1 : -1), 150);
    return () => { clearTimeout(off); clearTimeout(next); };
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <p>{L('Two speakers make stereo: a large one at the bottom edge, and the earpiece above the screen. Each has its own amplifier.', 'Стерео дают два динамика: большой в нижнем торце и разговорный над экраном. У каждого свой усилитель.')}</p>
      <Choice label={L('Channel', 'Канал')} value={side} onChange={setSide} options={[{ id: '-1', label: L('Bottom', 'Нижний') }, { id: '0', label: L('Both', 'Оба') }, { id: '1', label: L('Earpiece', 'Разговорный') }]} />
      <Caliper label={L('Tone', 'Тон')} min={0} max={1} step={0.005} value={Math.log(hz / 120) / Math.log(30)} onChange={(v) => setHz(120 * Math.pow(30, v))} format={() => `${Math.round(hz)} ${L('Hz', 'Гц')}`} />
      <Button primary={!on} onClick={() => { if (!sound && !on) useApp.getState().set({ sound: true }); setOn(!on); }}>{on ? L('Stop', 'Стоп') : L('Play tone', 'Включить тон')}</Button>
      <h3>{L('Compose a vibration', 'Сочините вибрацию')}</h3>
      <div className="beats">{beat.map((b, i) => <button key={i} type="button" className={step === i ? 'now' : ''} aria-label={`${L('Step', 'Шаг')} ${i + 1}: ${b * 100}%`} onClick={() => setBeat(beat.map((q, k) => (k === i ? (q + 0.5) % 1.5 : q)))}><i style={{ height: `${b * 100}%` }} /></button>)}</div>
      <Button onClick={() => setStep(0)} disabled={step >= 0}>{L('Feel it', 'Проиграть')}</Button>
      <Note>{L('Click a column to change its strength. On an Android phone this page vibrates for real. The motor is a mass on a spring: the driver chip pushes it to start and brakes it to stop. The movement here is exaggerated.', 'Нажмите на столбец, чтобы сменить силу. На телефоне с Android страница завибрирует по-настоящему. Мотор это груз на пружине: драйвер разгоняет его и тормозит. Движение здесь преувеличено.')}</Note>
    </>
  );
}

function Radio() {
  const L = useL();
  const V = useV();
  const { radio, set } = useApp();
  const r = RADIOS.find((q) => q.id === radio)!;
  return (
    <>
      <p>{L('Glass lets radio through, metal does not. So the antennas hide under the glass and in the breaks of the frame.', 'Стекло пропускает радиоволны, а металл нет. Поэтому антенны прячутся под стеклом и в разрывах рамки.')}</p>
      <ol className="stops">{RADIOS.map((q) => <li key={q.id}><button type="button" aria-current={q.id === radio || undefined} onClick={() => { sfx.tick(); set({ radio: q.id }); }}>{L(q.en, q.ru)}</button></li>)}</ol>
      <p className="figure">{V(r.band)}</p>
      <p>{L(r.en2, r.ru2)}</p>
      <Note>{L('Waves show where energy leaves the phone, not a measured pattern. Which trace serves which band is our reading of the photos.', 'Волны показывают, откуда уходит энергия, а не измеренную диаграмму. Какая дорожка отвечает за какой диапазон, мы определили по фотографиям.')}</Note>
    </>
  );
}

const VIEW: Record<EngTopic, () => React.JSX.Element> = { chip: Chip, cooling: Cooling, battery: Power, audio: Audio, radio: Radio };
export default function EngineeringRoom() {
  const L = useL();
  const { topic, set, selected } = useApp();
  const View = VIEW[topic];
  return (
    <aside className="bench">
      <Choice<EngTopic> label={L('System', 'Система')} value={topic} onChange={(t) => set({ topic: t, selected: null })} options={[{ id: 'chip', label: 'Exynos 990' }, { id: 'cooling', label: L('Cooling', 'Охлаждение') }, { id: 'battery', label: L('Battery', 'Аккумулятор') }, { id: 'audio', label: L('Sound', 'Звук') }, { id: 'radio', label: L('Connectivity', 'Связь') }]} />
      {selected && topic !== 'cooling' ? <PartCard tools={false} /> : <View key={topic} />}
      <HoverName />
    </aside>
  );
}
