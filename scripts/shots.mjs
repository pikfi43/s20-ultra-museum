// node scripts/shots.mjs [WxH] [section,section] : one screenshot per room, plus console errors and render stats.
import { chromium } from '@playwright/test';
const [w, h] = (process.argv[2] ?? '1600x900').split('x').map(Number);
const all = 'overview,device,disassemble,camera,zoom,display,engineering,build,studio,timeline,arena';
const list = (process.argv[3] ?? all).split(',');
const lang = process.argv[4] ?? 'en';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const p = await b.newPage({ viewport: { width: w, height: h } });
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 400)); });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message.slice(0, 400)));
const url = process.env.URL ?? 'http://localhost:5173/';
await p.goto(`${url}#${list[0]}`);
await p.waitForSelector('.ui-in', { timeout: 60000 });
console.log('gpu', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
if (lang === 'ru') await p.click('text=Русский');
await p.waitForTimeout(3500);
for (const s of list) {
  await p.evaluate((x) => { location.hash = x; }, s);
  await p.waitForTimeout(Number(process.env.WAIT ?? 4200));
  if (process.env.DO) { await p.evaluate(process.env.DO); await p.waitForTimeout(Number(process.env.AFTER ?? 2500)); }
  await p.screenshot({ path: `blender/out/shots/${s}-${w}${lang === 'ru' ? '-ru' : ''}.png` });
  console.log(s, JSON.stringify(await p.evaluate(() => window.__stats)));
}
await b.close();
