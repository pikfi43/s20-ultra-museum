import { useMemo, useRef, useState } from 'react';
import { Caliper, Note, Toggle } from '@/components/ui';
import { useCanvas } from '@/components/useCanvas';
import { useL } from '@/data/i18n';
import { MAIN_MM, sampledPixels, TELE_MM } from './models';

/** Drawn harbour, 1000 units wide at 1x. The plate on the lighthouse stays sharp down to 100x because it is vector art. */
function harbour(g: CanvasRenderingContext2D, L: (en: string, ru: string) => string): void {
  const sky = g.createLinearGradient(0, -400, 0, 120);
  sky.addColorStop(0, '#2d4a6d'); sky.addColorStop(0.7, '#c99b86'); sky.addColorStop(1, '#f0c9a0');
  g.fillStyle = sky; g.fillRect(-1100, -800, 2200, 920);
  g.fillStyle = '#7d8ea0'; g.beginPath(); g.moveTo(-1100, 120); for (let x = -1100; x <= 1100; x += 60) g.lineTo(x, 60 - 46 * Math.abs(Math.sin(x * 0.0061) * Math.cos(x * 0.0023 + 1))); g.lineTo(1100, 120); g.fill();
  g.fillStyle = '#33506b'; g.fillRect(-1100, 100, 2200, 700);
  g.fillStyle = '#ffffff22'; for (let i = 0; i < 90; i++) g.fillRect(((i * 397) % 2000) - 1000, 112 + ((i * 53) % 330), 26 + ((i * 17) % 60), 1.4);
  g.fillStyle = '#27333d'; g.beginPath(); g.moveTo(-150, 130); g.quadraticCurveTo(0, 62, 170, 130); g.fill();
  g.fillStyle = '#efe9df'; g.beginPath(); g.moveTo(-17, 92); g.lineTo(-11, -40); g.lineTo(11, -40); g.lineTo(17, 92); g.fill();
  g.fillStyle = '#b23b32'; g.fillRect(-15.4, 40, 30.8, 24); g.fillRect(-12.6, -16, 25.2, 8);
  g.fillStyle = '#252b31'; g.fillRect(-15, -44, 30, 4); g.fillRect(-9, -62, 18, 18); g.beginPath(); g.moveTo(-11, -62); g.lineTo(0, -74); g.lineTo(11, -62); g.fill();
  g.fillStyle = '#ffe9a8'; g.fillRect(-6, -59, 12, 12);
  // plate, 9 by 6 units: what 100x is pointed at
  g.fillStyle = '#1d3f5c'; g.fillRect(-4.6, -3.1, 9.2, 6.4); g.strokeStyle = '#d8c48a'; g.lineWidth = 0.14; g.strokeRect(-4.35, -2.85, 8.7, 5.9);
  g.fillStyle = '#f6f1e2'; g.textAlign = 'center'; g.textBaseline = 'middle';
  [[L('HARBOUR LIGHT', 'МАЯК ГАВАНИ'), 0.92, -1.95], [L('EST. 1886', 'С 1886 ГОДА'), 0.72, -0.85], [L('HEIGHT 41 M  RANGE 18 NM', 'ВЫСОТА 41 М  ВИДЕН НА 18 МИЛЬ'), 0.46, 0.1], [L('KEEPER RINGS TWICE IN FOG', 'В ТУМАН ЗВОНЯТ ДВАЖДЫ'), 0.33, 0.85], [L('PLEASE CLOSE THE GATE', 'ЗАКРЫВАЙТЕ КАЛИТКУ'), 0.24, 1.45], [L('IF YOU CAN READ THIS YOU ARE USING THE PERISCOPE', 'ЕСЛИ ВЫ ЭТО ЧИТАЕТЕ, РАБОТАЕТ ПЕРИСКОП'), 0.15, 2.0]].forEach(([t, s, y]) => {
    g.save(); g.translate(0, y as number); g.scale((s as number) / 20, (s as number) / 20); g.font = '600 20px "Roboto Flex Variable", sans-serif'; g.fillText(t as string, 0, 0); g.restore();
  });
}

export function Viewfinder() {
  const L = useL();
  const [z, setZ] = useState(20);
  const [ois, setOis] = useState(true);
  const buf = useMemo(() => document.createElement('canvas'), []);
  const n = useRef(0);
  const main = sampledPixels(z, MAIN_MM);
  const tele = sampledPixels(z, TELE_MM);
  const canvas = useCanvas((g, w, h, t) => {
    n.current += 1;
    // hand tremor around 8 Hz plus slow drift, in degrees of the same size whatever the zoom
    const a = ois ? 0.1 : 1;
    const sx = (Math.sin(t * 7.9) + Math.sin(t * 11.3 + 1) * 0.6 + Math.sin(t * 1.1) * 1.6) * 0.45 * a;
    const sy = (Math.cos(t * 8.7) + Math.sin(t * 13.1) * 0.5 + Math.cos(t * 0.9) * 1.7) * 0.45 * a;
    const shot = (px: number, x0: number): void => {
      const bw = Math.max(8, Math.min(Math.round(px), Math.round(w * 1.5)));
      const bh = Math.round((bw * h) / w);
      buf.width = bw; buf.height = bh;
      const b = buf.getContext('2d')!;
      const k = (bw / 1000) * z;
      b.setTransform(k, 0, 0, k, bw / 2 + sx * k, bh / 2 + sy * k);
      harbour(b, L);
      g.save(); g.beginPath(); g.rect(x0, 0, w / 2, h); g.clip(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(buf, 0, 0, w, h); g.restore();
    };
    shot(main, 0);
    shot(z < 4 ? main : tele, w / 2);
    g.fillStyle = '#fff'; g.fillRect(w / 2 - 0.75, 0, 1.5, h);
    g.font = '500 12px "Roboto Flex Variable", sans-serif'; g.textBaseline = 'top'; g.shadowColor = '#000a'; g.shadowBlur = 5;
    g.textAlign = 'left'; g.fillText(L('Main camera, cropped', 'Основная, кадрирование'), 10, 9);
    g.textAlign = 'right'; g.fillText(z < 4 ? L('Periscope starts at 4x', 'Перископ работает с 4x') : L('Periscope', 'Перископ'), w - 10, 9);
    g.shadowBlur = 0;
  });
  return (
    <div className="demo">
      <h3>{L('Optical zoom: same scene, two cameras', 'Оптический зум: одна сцена, две камеры')}</h3>
      <canvas ref={canvas} className="finder" aria-label={L('Simulated viewfinder', 'Симуляция видоискателя')} />
      <Caliper label={L('Zoom', 'Зум')} min={0} max={1} step={0.002} value={Math.log(z) / Math.log(100)} onChange={(v) => setZ(Math.pow(100, v))} format={() => `${z < 10 ? z.toFixed(1) : Math.round(z)}x`} marks={[Math.log(4) / Math.log(100), Math.log(10) / Math.log(100), Math.log(30) / Math.log(100)]} />
      <Toggle on={ois} onChange={setOis}>{L('Stabilisation', 'Стабилизация')}</Toggle>
      <Note>{L(`Real pixels across the frame: ${Math.round(main)} on the main camera, ${z < 4 ? 'not in use' : Math.round(tele)} on the periscope. Limits of sampling only; lens blur and processing are left out.`, `Настоящих пикселей по ширине кадра: ${Math.round(main)} у основной, ${z < 4 ? 'не используется' : Math.round(tele)} у перископа. Показан только предел дискретизации, без размытия оптики и обработки.`)}</Note>
    </div>
  );
}
