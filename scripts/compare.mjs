// Two builds side by side, taking turns so that background load hits both alike: node scripts/compare.mjs <old url> <new url>
import { chromium } from '@playwright/test';
const args = ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'];
const rooms = ['device', 'disassemble', 'camera', 'display', 'engineering', 'build', 'studio', 'arena'];
const med = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
const res = {};
const fast = await chromium.launch({ channel: 'chrome', args: [...args, '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const slow = await chromium.launch({ channel: 'chrome', args });
for (let i = 0; i < 2; i++) for (const [n, url] of [['old', process.argv[2]], ['new', process.argv[3]]]) {
  // opening a room for the first time on a processor slowed six times
  const h = await slow.newPage({ viewport: { width: 1920, height: 1080 } });
  await h.goto(url); await h.waitForSelector('.ui-in'); await h.waitForFunction(() => window.__probe().parts === 178); await h.waitForTimeout(3000);
  await (await h.context().newCDPSession(h)).send('Emulation.setCPUThrottlingRate', { rate: 6 });
  for (const r of rooms) (res[r] ??= { old: [[], []], new: [[], []] })[n][0].push(await h.evaluate(async (x) => { let last = performance.now(), worst = 0; const end = last + 600; location.hash = x; while (last < end) { const t = await new Promise(requestAnimationFrame); worst = Math.max(worst, t - last); last = t; } return Math.round(worst); }, r));
  await h.close();
  const f = await fast.newPage({ viewport: { width: 1920, height: 1080 } });
  await f.goto(url); await f.waitForSelector('.ui-in'); await f.waitForFunction(() => window.__probe().parts === 178);
  for (const r of ['device', 'disassemble', 'engineering']) { await f.evaluate((x) => { location.hash = x; }, r); await f.waitForTimeout(r === 'disassemble' ? 2600 : 1100); res[r][n][1].push(await f.evaluate(async () => { const t = performance.now(); let k = 0; while (performance.now() - t < 700) { await new Promise(requestAnimationFrame); k++; } return Math.round(k / 0.7); })); }
  await f.close();
}
for (const [r, v] of Object.entries(res)) console.log(r.padEnd(12), `longest frame ${med(v.old[0])} -> ${med(v.new[0])} ms`, v.old[1].length ? `fps ${med(v.old[1])} -> ${med(v.new[1])}` : '');
await fast.close(); await slow.close();
