// How long a room has no panel after a click, on a slow connection: node scripts/transitions.mjs [url]
import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const p = await b.newPage({ viewport: { width: 1366, height: 768 }, locale: 'ru-RU' });
const c = await p.context().newCDPSession(p);
await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 200, downloadThroughput: 390e3, uploadThroughput: 200e3 });
await p.goto(process.argv[2] ?? 'http://localhost:4173/'); await p.waitForSelector('.ui-in', { timeout: 60000 });
const out = [];
for (const s of ['device', 'disassemble', 'camera', 'zoom', 'display', 'engineering', 'build', 'studio', 'timeline', 'arena']) {
  const r = await p.evaluate((s) => new Promise((done) => {
    const t0 = performance.now(); let empty = 0, last = t0, worst = 0;
    document.querySelector(`.gauge a[href="#${s}"]`).click();
    const f = () => { const t = performance.now(), dt = t - last; last = t; worst = Math.max(worst, dt); const box = document.querySelector('main .bench, main .arena, main .hero-side'); if (!box) empty += dt;
      if (t - t0 > 2500 && document.querySelector(`main.room-${s} :is(.bench, .arena)`)) done([Math.round(empty), Math.round(worst)]); else requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }), s);
  out.push(`${s}: no panel ${r[0]} ms, longest frame ${r[1]} ms`);
}
console.log(out.join('\n')); await b.close();
