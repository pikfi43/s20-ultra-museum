// Performance on the production preview: node scripts/measure.mjs fps|leak|load
import { chromium } from '@playwright/test';
const mode = process.argv[2];
const url = process.env.URL ?? 'http://localhost:4173/';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--js-flags=--expose-gc'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, locale: 'en-US' });
const stats = () => p.evaluate(() => ({ ...window.__stats }));
const ready = async () => { await p.waitForSelector('.ui-in'); await p.waitForFunction(() => window.__probe().parts === 178); };
const go = (s) => p.evaluate((x) => { location.hash = x; }, s);
const rooms = ['overview', 'device', 'disassemble', 'camera', 'zoom', 'display', 'engineering', 'build', 'studio', 'timeline', 'arena'];
if (mode === 'load') {
  for (const kbps of [0, 20000]) {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 } });
    const q = await c.newPage();
    let bytes = 0;
    const cdp = await c.newCDPSession(q);
    await cdp.send('Network.enable');
    cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
    if (kbps) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: (kbps * 1000) / 8, uploadThroughput: 1e6 });
    const t = Date.now();
    await q.goto(url);
    await q.waitForSelector('.ui-in', { timeout: 60000 });
    const first = Date.now() - t;
    const firstKb = Math.round(bytes / 1024);
    await q.waitForFunction(() => window.__probe().parts === 178, null, { timeout: 60000 });
    console.log(kbps ? `${kbps / 1000} Mbit/s, 40 ms` : 'local', `phone visible ${first} ms (${firstKb} KB), all parts ${Date.now() - t} ms (${Math.round(bytes / 1024)} KB)`);
    await c.close();
  }
} else {
  await p.goto(url);
  await ready();
  if (mode === 'fps') {
    for (const q of ['Performance', 'Balanced', 'Ultra']) {
      await p.click('text=Quality'); await p.getByRole('radio', { name: q }).click(); await p.click('text=Quality');
      await ready(); await p.waitForTimeout(1200);
      const out = [];
      for (const s of ['overview', 'disassemble', 'camera', 'display', 'engineering']) {
        await go(s); await p.waitForTimeout(s === 'disassemble' ? 3400 : 2200);
        const r = await stats(); out.push(`${s} ${r.fps} fps, ${r.calls} calls, ${Math.round(r.triangles / 1000)}k tris`);
      }
      console.log(q, '\n  ' + out.join('\n  '));
    }
  } else {
    for (let i = 0; i < 6; i++) {
      for (const s of rooms) { await go(s); await p.waitForTimeout(550); }
      await go('overview'); await p.waitForTimeout(900);
      await p.evaluate(() => window.gc?.());
      const r = await stats();
      console.log(`round ${i + 1}: geometries ${r.geometries}, textures ${r.textures}, JS heap ${Math.round(await p.evaluate(() => performance.memory.usedJSHeapSize / 1048576))} MB`);
    }
  }
}
await b.close();
