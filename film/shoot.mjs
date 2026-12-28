// Shoots the trailer frame by frame: node film/shoot.mjs still | node film/shoot.mjs film <out> [shot ids…]
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const [mode, outDir, ...only] = process.argv.slice(2);
const [W, H, FPS] = [1080, 1920, 60];
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const clock = () => {
  const real = performance.now.bind(performance); const raf = window.requestAnimationFrame.bind(window); const d0 = Date.now() - real(); const every = window.setInterval.bind(window);
  let now = 0; let queue = []; const c = window.__clock = { manual: false, start() { now = real(); c.manual = true; }, step(ms) { now += ms; const q = queue; queue = []; for (const f of q) f(now); } };
  performance.now = () => (c.manual ? now : real()); Date.now = () => d0 + performance.now();
  window.requestAnimationFrame = (f) => { if (c.manual) { queue.push(f); return 0; } return raf((t) => (c.manual ? queue.push(f) : f(t))); };
  window.setInterval = (...a) => (c.manual ? 0 : every(...a));
};
const open = async () => {
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5, locale: 'ru-RU' });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text().slice(0, 300)));
  await p.addInitScript(() => localStorage.setItem('s20u.quality', 'ultra')); await p.addInitScript(clock);
  await p.goto(url, { timeout: 60000 }); await p.waitForSelector('.ui-in', { timeout: 60000 }); await p.waitForFunction(() => window.__probe().parts === 178, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  await p.exposeBinding('__save', (_, name, b64) => writeFileSync(name, Buffer.from(b64, 'base64')));
  await p.evaluate(async ([w, h]) => {
    window.__stage = await import('/film/stage.ts'); window.__clock.start(); window.__stage.init(w, h);
    window.__shootOne = async (t, fps, blur, name) => { const blob = await window.__stage.frame(t, fps, blur); const b64 = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(blob); }); await window.__save(name, b64); };
  }, [W, H]);
  return p;
};
if (mode === 'site') { // the site as a visitor sees it on a phone, panels included
  const c = await b.newContext({ viewport: { width: 390, height: 693 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ru-RU' });
  const p = await c.newPage(); await p.addInitScript(clock); await p.goto(url); await p.waitForSelector('.ui-in', { timeout: 60000 }); await p.waitForFunction(() => window.__probe().parts === 178, null, { timeout: 60000 });
  await p.evaluate(async () => { window.__clock.start(); window.__rig = (await import('/src/scenes/CameraRig.tsx')).rig; });
  mkdirSync(outDir, { recursive: true }); let f = 1500;
  for (const r of ['device', 'camera', 'display', 'engineering', 'arena']) {
    await p.evaluate((x) => { location.hash = x; }, r);
    for (let i = 0; i < 14; i++) { await p.evaluate(() => { for (let k = 0; k < 9; k++) window.__clock.step(33); }); await p.waitForTimeout(120); }
    for (let i = 0; i < 30; i++) { await p.evaluate(() => { void window.__rig.controls.rotate(-0.012, 0.001, false); window.__clock.step(16.67); }); await p.screenshot({ path: `${outDir}/${String(f++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 96 }); }
  }
  await b.close(); await server.close(); process.exit(0);
}
const p = await open();
let shots = await p.evaluate(() => window.__stage.SHOTS.map(({ id, from, to }) => ({ id, from, to })));
if (only.length) shots = shots.filter((s) => only.some((o) => s.id.startsWith(o)));
mkdirSync(outDir, { recursive: true });
for (const s of shots) {
  const t0 = Date.now();
  await p.evaluate((id) => window.__stage.enter(id), s.id);
  if (mode === 'still') { for (const k of (process.env.KS ?? '0.04,0.35,0.65,0.97').split(',').map(Number)) await p.evaluate(([t, n]) => window.__shootOne(t, 60, 2, n), [s.from + (s.to - s.from) * k, `${outDir}/${s.id}-${String(Math.round(k * 100)).padStart(3, '0')}.jpg`]); }
  else {
    const [a, z] = [Math.round(s.from * FPS), Math.round(s.to * FPS)];
    await p.evaluate(async ([a, z, fps, dir]) => { for (let f = a; f < z; f++) await window.__shootOne(f / fps, fps, 6, `${dir}/${String(f).padStart(5, '0')}.jpg`); }, [a, z, FPS, outDir]);
  }
  console.log(s.id, ((Date.now() - t0) / 1000).toFixed(1), 's');
}
await b.close(); await server.close(); process.exit(0);
