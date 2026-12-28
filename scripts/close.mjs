// Close-ups for judging materials: node scripts/close.mjs <folder>
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const dir = `blender/out/shots/${process.argv[2]}`; mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const run = async (steps) => {
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, locale: 'ru-RU' });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text().slice(0, 300)));
  await p.goto(`${process.env.URL ?? 'http://localhost:4173/'}#${steps[0][0]}`); await p.waitForSelector('.ui-in'); await p.waitForFunction(() => window.__probe().parts === 178);
  for (const [room, name, act] of steps) {
    await p.evaluate((x) => { location.hash = x; }, room); await p.waitForTimeout(900); if (act) await act(p);
    await p.mouse.move(700, 880); await p.waitForTimeout(2600); await p.screenshot({ path: `${dir}/${name}.png`, clip: { x: 260, y: 0, width: 920, height: 900 } });
  }
  await p.close();
};
const press = (t) => (p) => p.locator('main button', { hasText: t }).first().click();
await Promise.all([
  run([['device', 'device'], ['studio', 'macro', press('Макро')], ['studio', 'lens', press('Покрытие линзы')], ['studio', 'usb', press('Контакты USB')]]),
  run([['engineering', 'chip'], ['camera', 'wide', press('Основная')], ['camera', 'tele', press('Перископ')], ['studio', 'white', press('Белая')]]),
  run([['device', 'front', press('Спереди')], ['device', 'edge', press('Торец')], ['disassemble', 'open', (p) => p.waitForTimeout(4500)], ['device', 'port', press('Разъём')]]),
]);
await b.close();
