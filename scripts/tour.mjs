// Screenshot of every room and first-level tab: node scripts/tour.mjs WxH ru|en room,room
import { chromium } from '@playwright/test';
const [w, h] = process.argv[2].split('x').map(Number);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const p = await b.newPage({ viewport: { width: w, height: h }, locale: process.argv[3] === 'ru' ? 'ru-RU' : 'en-US' });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await p.goto(process.env.URL ?? 'http://localhost:5173/');
await p.waitForSelector('.ui-in');
await p.waitForFunction(() => window.__probe().parts === 178);
for (const s of process.argv[4].split(',')) {
  await p.evaluate((x) => { location.hash = x; }, s);
  await p.waitForTimeout(s === 'disassemble' ? 5600 : 1500);
  const tabs = p.locator(s === 'zoom' || s === 'timeline' ? 'main .stops button' : 'main .choice >> nth=0 >> button');
  const n = Math.max(1, await tabs.count());
  for (let i = 0; i < n; i++) {
    if (await tabs.count()) await tabs.nth(i).click();
    await p.mouse.move(5, 5);
    await p.waitForTimeout(2300);
    await p.screenshot({ path: `blender/out/shots/tour-${s}-${i}.png` });
  }
}
await b.close();
