// Titles, light flashes and the live scale of the dive, as transparent frames: node film/titles.mjs <out dir>
import { chromium } from '@playwright/test';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const font = readdirSync('dist/assets').filter((f) => f.startsWith('roboto-flex-') && /cyrillic-full|latin-full/.test(f)).map((f) => [f.includes('cyrillic') ? 'U+0400-04FF' : 'U+0000-02FF,U+2000-20FF', readFileSync(`dist/assets/${f}`).toString('base64')]);
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.exposeBinding('__save', (_, n, b64) => writeFileSync(`${out}/${String(n).padStart(5, '0')}.png`, Buffer.from(b64, 'base64')));
await p.evaluate(async (font) => {
  for (const [r, d] of font) { const f = new FontFace('Flex', `url(data:font/woff2;base64,${d})`, { weight: '100 1000', stretch: '25% 151%', unicodeRange: r }); document.fonts.add(await f.load()); }
  const W = 1080, c = Object.assign(document.createElement('canvas'), { width: W, height: 1920 }), g = c.getContext('2d');
  const LIGHT = '#ffffff', DARK = '#14181d';
  // from, to, lines, y of the first line, size, colour
  const T = [
    [0.25, 1.95, ['samsung peak'], 1480, 124, LIGHT],
    [27.03, 27.97, ['Рентген'], 1500, 78, DARK], [28.03, 28.97, ['Разрез'], 1500, 78, LIGHT], [32.65, 34.9, ['Свет внутри', 'перископа'], 1430, 78, LIGHT],
    [45.05, 46.47, ['Экран по слоям'], 1500, 78, LIGHT], [51.1, 52.47, ['Процессор'], 1500, 78, DARK], [52.53, 53.97, ['Антенны'], 1500, 78, LIGHT],
    [70.35, 71.5, ['Всё это один сайт'], 1500, 88, LIGHT], [71.55, 72.85, ['Какой флагман', 'следующий?'], 1440, 96, LIGHT],
    [3.65, 5.6, ['Это 3D-сайт'], 250, 76, LIGHT],
    [5.65, 7.9, ['Прямо в браузере'], 250, 76, LIGHT],
    [8.1, 11.05, ['Крутите мышкой'], 250, 76, LIGHT],
    [11.1, 13.9, ['Меняйте цвет'], 250, 76, LIGHT],
    [13.95, 15.45, ['Включайте рентген'], 250, 76, LIGHT],
    [15.6, 17.95, ['Разбирайте до винтика'], 250, 76, LIGHT],
    [23.1, 26.95, ['Нажмите на любую деталь'], 250, 76, LIGHT],
    [29.1, 32.45, ['Загляните в камеры'], 250, 76, LIGHT],
    [35.1, 36.95, ['Крутите колёсико'], 250, 76, LIGHT],
    [41.6, 44.95, ['Разберите экран'], 250, 76, LIGHT],
    [46.6, 50.95, ['Нагрузите процессор'], 250, 76, LIGHT],
    [54.1, 60.45, ['Соберите телефон сами'], 250, 76, LIGHT],
    [60.6, 63.45, ['Устройте фотосессию'], 250, 76, LIGHT],
    [63.55, 65.45, ['Сравните с другими'], 250, 76, LIGHT],
  ];
  const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  const text = (s, y, size, ink, a, track, w = 560) => {
    g.globalAlpha = a; g.fillStyle = ink; g.textAlign = 'center'; g.fontStretch = 'expanded'; g.font = `${w} ${size}px Flex`; g.letterSpacing = `${(track * size).toFixed(2)}px`;
    g.shadowColor = ink === LIGHT ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.6)'; g.shadowBlur = 34; g.fillText(s, W / 2 + (track * size) / 2, y); g.shadowBlur = 0;
  };
  const num = (v, d) => v.toFixed(d).replace('.', ',');
  const FAR = 46, NEAR = 0.00055;
  window.__title = (n) => {
    const t = n / 60; g.globalAlpha = 1; g.clearRect(0, 0, W, 1920); let any = false;
    const flash = (at, d, s) => { const k = (t - at) / d; if (k >= 0 && k < 1) { any = true; g.globalAlpha = s * (1 - k) ** 2.4; g.fillStyle = '#fff'; g.fillRect(0, 0, W, 1920); } };
    flash(3.5, 0.3, 0.6); flash(18, 0.38, 0.85); flash(51, 0.3, 0.5); flash(69, 0.42, 0.7);
    for (const [a, z, lines, y, size, ink] of T) if (t >= a && t < z) { any = true; const quick = z - a < 1.3; const al = smooth((t - a) / (quick ? 0.12 : 0.35)) * smooth((z - t) / (quick ? 0.08 : 0.25)); const tr = 0.045 * (1 - smooth((t - a) / Math.min(1.2, z - a)));
      lines.forEach((l, i) => text(l, y + i * size * 1.16, size, ink, al, tr)); }
    if (t >= 20.2 && t < 22.95) { any = true; const k = smooth((t - 18.6) / 3.8); const al = smooth((t - 20.2) / 0.3) * smooth((22.95 - t) / 0.12); const v = Math.max(1, Math.round(178 * k)); text(String(v), 262, 160, DARK, al, 0, 600); text(v % 10 === 1 && v % 100 !== 11 ? 'деталь' : [2, 3, 4].includes(v % 10) && ![12, 13, 14].includes(v % 100) ? 'детали' : 'деталей', 338, 58, DARK, al, 0.01, 480); }
    if (t >= 37.2 && t < 41.45) { any = true; const k = (t - 37) / 4.5; const f = smooth((k - 0.34) / 0.22); const z = 0.02 + 0.8 * k + 0.165 * f;
      const mm = 2 * FAR * (NEAR / FAR) ** z * Math.tan((14 * Math.PI) / 180) * 0.5625 * 10; const al = smooth((t - 37.2) / 0.3) * smooth((41.45 - t) / 0.15);
      { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(0.55, 'rgba(0,0,0,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.globalAlpha = al * smooth((k - 0.4) / 0.2); g.translate(W / 2, 1448); g.scale(620, 260); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
      text(mm >= 10 ? `${Math.round(mm)} мм` : mm >= 1 ? `${num(mm, 1)} мм` : mm >= 0.1 ? `${num(mm, 2)} мм` : mm * 1000 >= 10 ? `${Math.round(mm * 1000)} мкм` : `${num(mm * 1000, 1)} мкм`, 1440, 130, LIGHT, al, 0, 600); text(t < 40.4 ? 'ширина кадра' : 'пиксели камеры вблизи', 1515, 54, LIGHT, al * (Math.abs(t - 40.4) < 0.12 ? Math.abs(t - 40.4) / 0.12 : 1), 0.01, 480); }
    const dark = t < 0.25 ? 1 - smooth(t / 0.25) : smooth((t - 72.55) / 0.42); if (dark > 0) { any = true; g.globalAlpha = dark; g.fillStyle = '#000'; g.fillRect(0, 0, W, 1920); }
    return any;
  };
  window.__run = async (a, z) => { for (let n = a; n < z; n++) { window.__title(n); await window.__save(n, c.toDataURL('image/png').split(',')[1]); } };
}, font);
await p.evaluate(([a, z]) => window.__run(a, z), (process.argv[3] ?? '0-4380').split('-').map(Number)); await b.close();
