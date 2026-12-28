import { useMemo, useRef, useState } from 'react';
import { Caliper, Choice, Note } from '@/components/ui';
import { cssInk, useCanvas } from '@/components/useCanvas';
import { useL, useV } from '@/data/i18n';
import { roundTripNs, snr } from './models';

/** Shot-noise bench for 3x3 pixel binning. */
export function NonaBench() {
  const L = useL();
  const V = useV();
  const [light, setLight] = useState(0.35);
  const photons = 1.5 * Math.pow(400, light);
  const N = 54;
  const img = useMemo(() => { const c = document.createElement('canvas'); c.width = N * 2; c.height = N; return c; }, []);
  const tick = useRef(0);
  const ref = useCanvas((g, w, h) => {
    if (tick.current++ % 6 === 0) {
      const b = img.getContext('2d')!;
      const d = b.createImageData(N * 2, N);
      const gauss = (): number => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random());
      const scene = (x: number, y: number): [number, number, number] => {
        const u = x / N - 0.5, v = y / N - 0.5, r = Math.hypot(u + 0.08, v);
        const k = r < 0.3 ? 0.55 + 0.45 * Math.max(0, 1 - Math.hypot(u + 0.2, v + 0.14) * 3) : 0.16 + 0.14 * (v + 0.5);
        return r < 0.3 ? [k, k * 0.55, k * 0.3] : u > 0.28 && Math.floor(y / 3) % 2 ? [0.75, 0.78, 0.8] : [k * 0.8, k, k * 1.3];
      };
      const raw = new Float32Array(N * N * 3);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) scene(x, y).forEach((c, i) => { const m = c * photons; raw[(y * N + x) * 3 + i] = Math.max(0, m + gauss() * Math.sqrt(m + 4.84)) / photons; });
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let i = 0; i < 3; i++) {
        d.data[(y * N * 2 + x) * 4 + i] = 255 * Math.min(1, raw[(y * N + x) * 3 + i]!) ** 0.6;
        let s = 0;
        const bx = x - (x % 3), by = y - (y % 3);
        for (let j = 0; j < 9; j++) s += raw[((by + Math.floor(j / 3)) * N + bx + (j % 3)) * 3 + i]!;
        d.data[(y * N * 2 + x + N) * 4 + i] = 255 * Math.min(1, s / 9) ** 0.6;
      }
      for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255;
      b.putImageData(d, 0, 0);
    }
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, w, h);
    g.fillStyle = '#fff'; g.fillRect(w / 2 - 1, 0, 2, h);
  });
  return (
    <div className="demo">
      <h3>{L('Why nine pixels work as one', 'Зачем девять пикселей работают как один')}</h3>
      <canvas ref={ref} style={{ aspectRatio: '2 / 1' }} aria-label={L('Noise comparison', 'Сравнение шума')} />
      <div className="pair"><span>{L('0.8 µm pixels', 'Пиксели 0,8 мкм')}<b>{L('signal to noise', 'сигнал/шум')} {V(snr(photons, 1).toFixed(1))}</b></span><span>{L('3 by 3 combined', 'Объединение 3 на 3')}<b>{L('signal to noise', 'сигнал/шум')} {V(snr(photons, 9).toFixed(1))}</b></span></div>
      <Caliper label={L('Light per pixel', 'Света на пиксель')} min={0} max={1} step={0.005} value={light} onChange={setLight} format={() => `${photons < 10 ? photons.toFixed(1) : Math.round(photons)} ${L('photons', 'фотонов')}`} />
      <Note>{L('Combining trades detail for cleaner colour. The darker the scene, the better the trade.', 'Объединение меняет детализацию на чистый цвет. Чем темнее сцена, тем выгоднее обмен.')}</Note>
    </div>
  );
}

/** One light pulse, slowed down a hundred million times. */
export function PulseTimer() {
  const L = useL();
  const V = useV();
  const [m, setM] = useState(2);
  const ref = useCanvas((g, w, h, t) => {
    const ink = cssInk();
    g.clearRect(0, 0, w, h);
    const x0 = 26, x1 = x0 + ((w - 60) * m) / 5, y = h / 2;
    g.fillStyle = ink; g.fillRect(12, y - 30, 7, 60); g.fillRect(x1 + 4, 14, 5, h - 28);
    const T = 0.5 + m * 0.5;
    const p = (t % (T + 0.5)) / T;
    const front = (cx: number, dir: number, r: number, a: number): void => { g.globalAlpha = Math.max(0, a); g.beginPath(); g.arc(cx, y, r, dir > 0 ? -0.6 : Math.PI - 0.6, dir > 0 ? 0.6 : Math.PI + 0.6); g.stroke(); g.globalAlpha = 1; };
    g.strokeStyle = '#ff5d6e'; g.lineWidth = 2.5;
    if (p < 0.5) for (let i = 0; i < 3; i++) front(x0, 1, Math.max(0, (x1 - x0) * p * 2 - i * 7), 1 - i * 0.3);
    else if (p < 1) for (let i = 0; i < 3; i++) front(x1, -1, Math.max(0, (x1 - x0) * (p - 0.5) * 2 - i * 7), 0.7 - i * 0.2);
    g.fillStyle = ink; g.font = '500 13px "Roboto Flex Variable", sans-serif'; g.textAlign = 'center';
    g.fillText(`${V((roundTripNs(m) * Math.min(1, p)).toFixed(1))} ${L('ns', 'нс')}`, (x0 + x1) / 2, h - 10);
  });
  return (
    <div className="demo">
      <h3>{L('Measuring distance with a stopwatch', 'Расстояние по секундомеру')}</h3>
      <canvas ref={ref} style={{ height: 130 }} aria-label={L('Light pulse travelling to a wall and back', 'Импульс света летит до стены и обратно')} />
      <Caliper label={L('Distance to the wall', 'До стены')} min={0.3} max={5} step={0.05} value={m} onChange={setM} format={(v) => `${v.toFixed(2)} ${L('m', 'м')}, ${roundTripNs(v).toFixed(1)} ${L('ns', 'нс')}`} />
      <Note>{L('Light covers 30 cm in a nanosecond, so one centimetre of depth is a difference of 67 picoseconds. Real sensors measure the phase of modulated light; this shows the principle.', 'За наносекунду свет проходит 30 см, так что сантиметр глубины это разница в 67 пикосекунд. Настоящие сенсоры измеряют фазу модулированного света, здесь показан принцип.')}</Note>
    </div>
  );
}

/** What the phone would look like if the 102 mm lens stood upright. */
export function UprightLens() {
  const L = useL();
  const [fold, setFold] = useState(100);
  const ref = useCanvas((g, w, h) => {
    const ink = cssInk();
    const k = Math.min(w / 62, h / 46);
    const f = fold / 100;
    g.clearRect(0, 0, w, h);
    const base = h - 10;
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1.5;
    const rr = (x: number, y: number, a: number, b: number, r: number): void => { g.beginPath(); g.roundRect(x, y, a, b, r); g.stroke(); };
    rr(w / 2 - 28 * k, base - 8.8 * k, 56 * k, 8.8 * k, 3 * k);
    // 29 mm tunnel swings from lying flat to standing up
    g.save();
    g.translate(w / 2 - 14 * k, base - 1.6 * k);
    g.rotate((-Math.PI / 2) * (1 - f));
    g.globalAlpha = 0.16; g.fillRect(0, -5.9 * k, 29 * k, 5.9 * k); g.globalAlpha = 1;
    rr(0, -5.9 * k, 29 * k, 5.9 * k, 0.6 * k);
    [9, 11.5, 15, 17.5, 20].forEach((x) => { g.beginPath(); g.ellipse(x * k, -2.95 * k, 0.6 * k, 2.3 * k, 0, 0, 7); g.stroke(); });
    g.fillRect(27 * k, -5.4 * k, 0.8 * k, 4.9 * k);
    if (f > 0.97) { g.beginPath(); g.moveTo(1 * k, -5.3 * k); g.lineTo(6.4 * k, -5.3 * k); g.lineTo(6.4 * k, -0.6 * k); g.closePath(); g.stroke(); }
    g.restore();
  });
  const height = 8.8 * (fold / 100) + 30.6 * (1 - fold / 100);
  return (
    <div className="demo">
      <h3>{L('What if the lens stood upright?', 'А если поставить объектив вертикально?')}</h3>
      <canvas ref={ref} style={{ height: 170 }} aria-label={L('Side view of the periscope', 'Перископ сбоку')} />
      <Caliper label={L('Folded', 'Сложен')} min={0} max={100} step={1} unit="%" value={fold} onChange={setFold} format={(v) => `${Math.round(v)}%, ${L('phone', 'телефон')} ${height.toFixed(0)} ${L('mm', 'мм')}`} />
      <Note>{L('The tunnel is 29 mm long in the X-ray. A prism lays it on its side, and the phone stays 8.8 mm thick.', 'Тоннель на рентгене имеет длину 29 мм. Призма укладывает его на бок, и телефон остаётся толщиной 8,8 мм.')}</Note>
    </div>
  );
}

/** Side by side motion sampled at two refresh rates. */
export function RefreshRace() {
  const L = useL();
  const [slow, setSlow] = useState<'1' | '4' | '12'>('4');
  const sim = useRef(0);
  const ref = useCanvas((g, w, h, _t, dt) => {
    sim.current += dt / Number(slow);
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    [60, 120].forEach((hz, i) => {
      const t = Math.floor(sim.current * hz) / hz;
      const y = i * (h / 2);
      g.save(); g.beginPath(); g.rect(0, y, w, h / 2 - 1); g.clip();
      const span = 260;
      const x = -((t * 900) % span);
      for (let k = -1; k < w / span + 2; k++) {
        const a = x + k * span;
        g.fillStyle = '#4fb4ff'; g.beginPath(); g.roundRect(a, y + h / 4 - 22, 44, 44, 10); g.fill();
        g.fillStyle = '#e8edf2'; g.font = '600 19px "Roboto Flex Variable", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Galaxy S20 Ultra', a + 56, y + h / 4);
      }
      g.fillStyle = '#000b'; g.fillRect(0, y, 74, 24); g.fillStyle = '#fff'; g.font = '500 13px "Roboto Flex Variable", sans-serif'; g.fillText(`${hz} ${L('Hz', 'Гц')}`, 12, y + 13);
      g.restore();
    });
  });
  return (
    <div className="demo">
      <h3>{L('60 against 120 Hz', '60 против 120 Гц')}</h3>
      <canvas ref={ref} style={{ height: 170 }} aria-label={L('Two scrolling lanes', 'Две бегущие дорожки')} />
      <Choice label={L('Slow motion', 'Замедление')} value={slow} onChange={setSlow} options={[{ id: '1', label: L('Real time', 'Реальное время') }, { id: '4', label: L('4 times slower', 'Медленнее в 4 раза') }, { id: '12', label: L('12 times slower', 'Медленнее в 12 раз') }]} />
      <Note>{L('Slowed down, the difference shows on any monitor. In real time you need a 120 Hz screen to see the lower lane properly. The phone runs 120 Hz at FHD+ and 60 Hz at QHD+.', 'В замедлении разница видна на любом мониторе. В реальном времени нижняя дорожка раскроется только на экране 120 Гц. Телефон даёт 120 Гц в FHD+ и 60 Гц в QHD+.')}</Note>
    </div>
  );
}

/** Black on a backlit panel against black on OLED. */
export function BlackLevel() {
  const L = useL();
  const [room, setRoom] = useState(5);
  const ref = useCanvas((g, w, h, t) => {
    const amb = room / 100;
    [0.055, 0].forEach((leak, i) => {
      const x = i * (w / 2);
      const v = Math.round(255 * (leak + amb * 0.16));
      g.fillStyle = `rgb(${v},${v},${Math.round(v * 1.08)})`; g.fillRect(x, 0, w / 2, h);
      for (let k = 0; k < 16; k++) { const a = k * 2.4 + t * 0.12, r = 8 + k * 4.2; g.fillStyle = ['#ffffff', '#ffd27a', '#8fd0ff'][k % 3]!; g.beginPath(); g.arc(x + w / 4 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * 0.8, 1.7, 0, 7); g.fill(); }
      g.fillStyle = '#fff'; g.font = '500 13px "Roboto Flex Variable", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(i ? 'AMOLED' : L('Backlit LCD', 'LCD с подсветкой'), x + 12, 10);
    });
  });
  return (
    <div className="demo">
      <h3>{L('What black means', 'Что значит чёрный')}</h3>
      <canvas ref={ref} style={{ height: 150 }} aria-label={L('Black level comparison', 'Сравнение чёрного')} />
      <Caliper label={L('Light in the room', 'Свет в комнате')} min={0} max={100} step={1} unit="%" value={room} onChange={setRoom} />
      <Note>{L('An LCD always leaks a little backlight. An AMOLED pixel that shows black is off. The advantage shrinks as the room gets brighter.', 'LCD всегда пропускает немного подсветки. Чёрный пиксель AMOLED просто выключен. Чем светлее в комнате, тем меньше разница.')}</Note>
    </div>
  );
}

const XY = { srgb: [[0.64, 0.33], [0.3, 0.6], [0.15, 0.06]], p3: [[0.68, 0.32], [0.265, 0.69], [0.15, 0.06]] } as const;
const LOCUS: [number, number][] = [[0.1741, 0.005], [0.144, 0.0297], [0.1241, 0.0578], [0.0913, 0.1327], [0.0454, 0.295], [0.0082, 0.5384], [0.0139, 0.7502], [0.0743, 0.8338], [0.1547, 0.8059], [0.2296, 0.7543], [0.3016, 0.6923], [0.3731, 0.6245], [0.4441, 0.5547], [0.5125, 0.4866], [0.5752, 0.4242], [0.627, 0.3725], [0.6915, 0.3083], [0.7347, 0.2653]];
export function Gamut() {
  const L = useL();
  const base = useRef<HTMLCanvasElement | null>(null);
  const ref = useCanvas((g, w, h) => {
    const X = (x: number): number => 10 + (x / 0.8) * (w - 20);
    const Y = (y: number): number => h - 8 - (y / 0.9) * (h - 16);
    if (!base.current || base.current.width !== Math.round(w)) {
      const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h);
      const b = c.getContext('2d')!; const d = b.createImageData(c.width, c.height);
      for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
        const x = ((i - 10) / (w - 20)) * 0.8, y = ((h - 8 - j) / (h - 16)) * 0.9;
        if (y < 0.004) continue;
        const Xc = x / y, Zc = (1 - x - y) / y;
        let r = 3.24 * Xc - 1.54 - 0.5 * Zc, gg = -0.97 * Xc + 1.88 + 0.04 * Zc, bb = 0.056 * Xc - 0.2 + 1.06 * Zc;
        const m = Math.max(r, gg, bb); r = Math.max(0, r / m); gg = Math.max(0, gg / m); bb = Math.max(0, bb / m);
        const o = (j * c.width + i) * 4; d.data[o] = 255 * r ** 0.45; d.data[o + 1] = 255 * gg ** 0.45; d.data[o + 2] = 255 * bb ** 0.45; d.data[o + 3] = 255;
      }
      b.putImageData(d, 0, 0); base.current = c;
    }
    g.clearRect(0, 0, w, h);
    const path = (p: readonly (readonly number[])[]): void => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(X(x!), Y(y!)) : g.moveTo(X(x!), Y(y!)))); g.closePath(); };
    g.save(); path(LOCUS); g.clip(); g.globalAlpha = 0.35; g.drawImage(base.current, 0, 0); g.globalAlpha = 1; path(XY.p3); g.clip(); g.drawImage(base.current, 0, 0); g.restore();
    g.lineWidth = 2; g.strokeStyle = '#fff'; path(XY.p3); g.stroke(); g.setLineDash([5, 4]); path(XY.srgb); g.stroke(); g.setLineDash([]);
  });
  return (
    <div className="demo">
      <h3>{L('Colour range', 'Цветовой охват')}</h3>
      <canvas ref={ref} style={{ height: 250 }} aria-label={L('Chromaticity diagram with sRGB and P3', 'Диаграмма цветности с sRGB и P3')} />
      <Note>{L('Solid line: DCI-P3, the space wide-gamut phone screens aim for. Dashed: sRGB, the space of most web pages. These are the standard definitions, not a measurement of this panel.', 'Сплошная линия: DCI-P3, на него рассчитаны экраны с широким охватом. Пунктир: sRGB, пространство большинства сайтов. Это определения стандартов, а не замер этой панели.')}</Note>
    </div>
  );
}

/** Draw and see how many samples a digitiser would catch. */
export function TouchTrace() {
  const L = useL();
  const [hz, setHz] = useState<'60' | '120' | '240'>('240');
  const path = useRef<{ x: number; y: number; t: number }[]>([]);
  const ref = useCanvas((g, w, h) => {
    const ink = cssInk();
    g.clearRect(0, 0, w, h);
    const p = path.current;
    if (!p.length) { g.fillStyle = ink; g.globalAlpha = 0.6; g.font = '500 14px "Roboto Flex Variable", sans-serif'; g.textAlign = 'center'; g.fillText(L('Draw a fast curve here', 'Нарисуйте здесь быструю кривую'), w / 2, h / 2); g.globalAlpha = 1; return; }
    const step = 1000 / Number(hz);
    const s = [p[0]!];
    for (let t = p[0]!.t + step, i = 0; t < p[p.length - 1]!.t; t += step) { while (i < p.length - 2 && p[i + 1]!.t < t) i++; const a = p[i]!, b = p[i + 1]!, k = (t - a.t) / Math.max(0.01, b.t - a.t); s.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, t }); }
    g.strokeStyle = '#4fb4ff'; g.lineWidth = 2; g.beginPath(); s.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke();
    g.fillStyle = ink; s.forEach((q) => { g.beginPath(); g.arc(q.x, q.y, 2.6, 0, 7); g.fill(); });
  });
  const at = (e: React.PointerEvent): { x: number; y: number }[] => { const r = e.currentTarget.getBoundingClientRect(); const l = e.nativeEvent.getCoalescedEvents?.() ?? []; return (l.length ? l : [e.nativeEvent]).map((q) => ({ x: q.clientX - r.left, y: q.clientY - r.top, t: q.timeStamp })) as { x: number; y: number; t: number }[]; };
  return (
    <div className="demo">
      <h3>{L('Touch sampling', 'Опрос касаний')}</h3>
      <canvas ref={ref} className="draw" style={{ height: 170 }} aria-label={L('Drawing area', 'Область рисования')}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); path.current = at(e) as never; }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) path.current.push(...(at(e) as never[])); }} />
      <Choice label={L('Sampling rate', 'Частота опроса')} value={hz} onChange={setHz} options={[{ id: '60', label: `60 ${L('Hz', 'Гц')}` }, { id: '120', label: `120 ${L('Hz', 'Гц')}` }, { id: '240', label: `240 ${L('Hz', 'Гц')}` }]} />
      <Note>{L('Dots are the positions the phone would know about. GSMArena reports support for 240 Hz on this model.', 'Точки это положения, о которых узнал бы телефон. По данным GSMArena, эта модель поддерживает 240 Гц.')}</Note>
    </div>
  );
}
