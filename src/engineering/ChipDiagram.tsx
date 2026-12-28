import { useState } from 'react';
import { Choice, Note } from '@/components/ui';
import { useL } from '@/data/i18n';

type Task = 'photo' | 'game' | 'call' | 'assistant';
const BLOCKS: Record<string, [number, number, number, number, string]> = {
  cam: [4, 8, 62, 34, 'Sensor'], isp: [96, 8, 62, 34, 'ISP'], npu: [92, 62, 74, 40, 'NPU + DSP'], gpu: [186, 62, 88, 40, 'Mali-G77 MP11'], cpu: [96, 122, 178, 46, '2 M5 + 2 A76 + 4 A55'],
  mem: [96, 190, 84, 34, 'LPDDR5'], ufs: [196, 190, 78, 34, 'UFS 3.0'], disp: [304, 62, 66, 40, 'Display'], modem: [304, 128, 66, 34, 'Modem'],
};
const ROUTES: Record<Task, [string, string][]> = {
  photo: [['cam', 'isp'], ['isp', 'npu'], ['npu', 'cpu'], ['cpu', 'mem'], ['cpu', 'ufs'], ['gpu', 'disp']], game: [['ufs', 'cpu'], ['cpu', 'mem'], ['cpu', 'gpu'], ['gpu', 'disp'], ['modem', 'cpu']], call: [['modem', 'cpu'], ['cpu', 'mem']], assistant: [['cpu', 'npu'], ['npu', 'cpu'], ['cpu', 'mem'], ['modem', 'cpu']],
};
const RU: Record<string, string> = { cam: 'Сенсор', isp: 'Снимок', npu: 'Нейроблок', gpu: 'Графика G77', cpu: 'Ядра: 2 M5, 2 A76, 4 A55', mem: 'Память', ufs: 'Накопитель', disp: 'Экран', modem: 'Модем' };
export function ChipDiagram() {
  const L = useL();
  const [task, setTask] = useState<Task>('photo');
  const on = new Set(ROUTES[task].flat());
  const c = (k: string): [number, number] => { const b = BLOCKS[k]!; return [b[0] + b[2] / 2, b[1] + b[3] / 2]; };
  const text: Record<Task, string> = {
    photo: L('The image processor cleans up the raw frame, the neural unit recognises the scene, and the result goes to storage while the preview stays on screen.', 'Процессор изображений чистит исходный кадр, нейроблок узнаёт сцену, результат уходит в накопитель, а на экране остаётся превью.'),
    game: L('The processor prepares each frame, the GPU draws it. Both work at full power, which is where most heat comes from.', 'Процессор готовит кадр, графика рисует его. Оба работают на полную, отсюда и основной нагрев.'),
    call: L('The modem does most of the work. The small A55 cores are enough for the rest.', 'Большую часть работы делает модем. Для остального хватает малых ядер A55.'),
    assistant: L('Speech recognition runs on the neural unit, which does it with less energy than the main cores.', 'Распознавание речи идёт на нейроблоке, он тратит меньше энергии, чем основные ядра.'),
  };
  return (
    <div className="demo">
      <h3>{L('Follow the data', 'Путь данных')}</h3>
      <Choice<Task> label={L('Task', 'Задача')} value={task} onChange={setTask} options={[{ id: 'photo', label: L('Take a photo', 'Снять фото') }, { id: 'game', label: L('Play a game', 'Играть') }, { id: 'call', label: L('Make a call', 'Позвонить') }, { id: 'assistant', label: L('Ask by voice', 'Спросить голосом') }]} />
      <svg viewBox="0 0 370 232" className="chip-map" role="img" aria-label={L('Block diagram', 'Блок-схема')}>
        <rect x={84} y={0} width={202} height={178} rx={10} className="die" />
        {ROUTES[task].map(([a, b], i) => { const [x1, y1] = c(a), [x2, y2] = c(b); const d = `M${x1} ${y1} L${(x1 + x2) / 2} ${y1} L${(x1 + x2) / 2} ${y2} L${x2} ${y2}`; return <g key={a + b + i}><path d={d} className="wire" />{[0, 0.5].map((o) => <circle key={o} r={3.4} className="packet"><animateMotion dur="1.5s" begin={`${-o * 1.5 - i * 0.2}s`} repeatCount="indefinite" path={d} /></circle>)}</g>; })}
        {Object.entries(BLOCKS).map(([k, [x, y, w, h, n]]) => <g key={k} className={on.has(k) ? 'block on' : 'block'}><rect x={x} y={y} width={w} height={h} rx={5} /><text x={x + w / 2} y={y + h / 2 + 4}>{L(n, RU[k]!)}</text></g>)}
      </svg>
      <p>{text[task]}</p>
      <Note>{L('A functional map, not a photo of the die. Block sizes and positions carry no meaning.', 'Это функциональная схема, а не фото кристалла. Размеры и места блоков ничего не означают.')}</Note>
    </div>
  );
}
