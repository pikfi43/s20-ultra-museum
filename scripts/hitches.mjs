// Longest frame while rooms open for the first time and again, on a CPU slowed six times: node scripts/hitches.mjs
import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const c = await b.newContext({ viewport: { width: 1920, height: 1080 } });
const p = await c.newPage(); const cdp = await c.newCDPSession(p);
await p.goto(process.env.URL ?? 'http://localhost:4173/'); await p.waitForSelector('.ui-in'); await p.waitForFunction(() => window.__probe().parts === 178); await p.waitForTimeout(6000);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
const rooms = ['device', 'disassemble', 'camera', 'zoom', 'display', 'engineering', 'build', 'studio', 'timeline', 'arena'];
for (const round of ['first', 'again']) { const out = [];
  for (const r of rooms) out.push(`${r} ${await p.evaluate(async (x) => { let last = performance.now(), worst = 0; const end = last + 2000; location.hash = x; while (last < end) { const t = await new Promise(requestAnimationFrame); worst = Math.max(worst, t - last); last = t; } return Math.round(worst); }, r)}`);
  console.log(round, out.join(', ')); }
await b.close();
