// Records the desktop site as a visitor uses it: real cursor, clicks and drags, one exact frame at a time.
// node film/desktop.mjs <out dir> <session> [preview]
import { chromium } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const [out, session, preview] = process.argv.slice(2);
const [W, H, FPS] = [1280, 1000, 60];
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, locale: 'ru-RU' });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => localStorage.setItem('s20u.quality', 'ultra'));
await p.addInitScript(() => {
  const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), d0 = Date.now() - real();
  const native = { st: setTimeout.bind(window), si: setInterval.bind(window), ct: clearTimeout.bind(window), ci: clearInterval.bind(window) };
  let now = 0, id = 1e9, queue = []; const timers = new Map(); const seen = new WeakMap();
  const c = window.__clock = { manual: false, start() { now = real(); c.manual = true; }, step(ms) {
    now += ms;
    for (const [k, t] of [...timers]) if (t.at <= now) { if (t.every) t.at = now + t.every; else timers.delete(k); t.f(...t.a); }
    const q = queue; queue = []; for (const f of q) f(now);
    // CSS motion follows the same clock
    for (const a of document.getAnimations()) { if (!seen.has(a)) { seen.set(a, now); a.pause(); } const t = now - seen.get(a) + 16; const end = a.effect?.getComputedTiming().endTime ?? 0; if (Number.isFinite(end) && t >= end) a.finish(); else a.currentTime = t; }
  } };
  performance.now = () => (c.manual ? now : real()); Date.now = () => d0 + performance.now();
  window.requestAnimationFrame = (f) => { if (c.manual) { queue.push(f); return 0; } return raf((t) => (c.manual ? queue.push(f) : f(t))); };
  window.setTimeout = (f, d = 0, ...a) => { if (!c.manual || typeof f !== 'function') return native.st(f, d, ...a); timers.set(++id, { f, a, at: now + d }); return id; };
  window.setInterval = (f, d = 0, ...a) => { if (!c.manual) return native.si(f, d, ...a); timers.set(++id, { f, a, at: now + d, every: Math.max(4, d) }); return id; };
  window.clearTimeout = (i) => { if (!timers.delete(i)) native.ct(i); }; window.clearInterval = (i) => { if (!timers.delete(i)) native.ci(i); };
});

let cur = { x: 760, y: 560 }, down = false, seg = null;
const cam = { s: 0.8, x: W / 2, y: H / 2 };
const ease = (k) => k * k * k * (k * (6 * k - 15) + 10);
const cdp = await p.context().newCDPSession(p);
/** The clock stands still while a frame is taken, so a second try gives the same picture. */
const grab = async (path) => {
  for (let i = 0; i < 6; i++) {
    const r = await Promise.race([cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true, clip: { x: 0, y: 0, width: W, height: H, scale: 2 } }), new Promise((f) => setTimeout(f, 2500))]);
    if (r) { writeFileSync(path, Buffer.from(r.data, 'base64')); return; }
    console.log('stuck', path.slice(-20), i); // Chrome sometimes stops drawing: a change of size by one pixel wakes it
    void p.setViewportSize({ width: W, height: H + 1 }).catch(() => {}); await new Promise((f) => setTimeout(f, 300)); void p.setViewportSize({ width: W, height: H }).catch(() => {}); await new Promise((f) => setTimeout(f, 300));
  }
  console.log('GIVE UP'); process.exit(3);
};
const frame = async () => {
  await p.evaluate((ms) => window.__clock.step(ms), 1000 / FPS);
  if (!seg) return;
  if (!preview || seg.n % 24 === 0) await grab(`${out}/${seg.id}/${String(seg.n).padStart(4, '0')}.jpg`);
  seg.log.push([+cur.x.toFixed(1), +cur.y.toFixed(1), down ? 1 : 0, cam.s, cam.x, cam.y]); seg.n++;
};
const wait = async (s) => { for (let i = 0; i < Math.round(s * FPS); i++) await frame(); };
const spot = async (t) => { if (Array.isArray(t)) return t; const q = await (typeof t === 'string' ? p.locator(t) : t).first().boundingBox({ timeout: 3000 }); return [q.x + q.width / 2, q.y + q.height / 2]; };
/** A hand never moves in a perfectly straight line. */
const to = async (t, s = 0.5, bow = 0.08) => { const [x, y] = await spot(t); const a = { ...cur }; const n = Math.max(1, Math.round(s * FPS)); for (let i = 1; i <= n; i++) { const k = ease(i / n), q = Math.sin(Math.PI * k) * bow; cur = { x: a.x + (x - a.x) * k + (y - a.y) * q, y: a.y + (y - a.y) * k - (x - a.x) * q }; await p.mouse.move(cur.x, cur.y); await frame(); } };
const press = async () => { down = true; await p.mouse.down(); if (seg) seg.clicks.push(seg.n / FPS); };
const release = async () => { down = false; await p.mouse.up(); };
const click = async (t, s = 0.5) => { if (t) await to(t, s); await press(); await wait(0.07); await release(); await p.waitForTimeout(120); };
const drag = async (path, s) => { await press(); for (const q of path) await to(q, s / path.length, 0.05); await release(); };
const wheel = async (dy, s) => { const n = Math.round(s * FPS); for (let i = 0; i < n; i++) { if (i % 4 === 0) await p.mouse.wheel(0, dy); await frame(); } };
const look = (s, x, y) => Object.assign(cam, { s: Math.min(s, 1.45), x: x ?? cam.x, y: y ?? cam.y });
const nav = (r) => p.locator(`.gauge a[href="#${r}"]`);
const radio = (n) => p.getByRole('radio', { name: n, exact: true });
const button = (n) => p.getByRole('button', { name: n });
/** Moves a scale by its jaw. */
const slide = async (n, a, z, s) => { const q = await p.getByRole('slider', { name: n }).first().boundingBox(); const at = (k) => [q.x + q.width * k, q.y + q.height / 2]; await to(at(a), 0.35); await drag([at(z)], s); };
const world = (kind, id) => p.evaluate(async ([kind, id]) => {
  const { worldCentre } = await import('/src/device/pose.ts'); const { rig } = await import('/src/scenes/CameraRig.tsx'); const { PARTS } = await import('/src/device/registry.ts');
  const v = worldCentre(kind === 'part' ? id : 'battery-cell');
  if (kind === 'seat') { const q = PARTS.filter((x) => x.group === id); const mid = (i) => (Math.min(...q.map((x) => x.bounds.min[i])) + Math.max(...q.map((x) => x.bounds.max[i]))) * 50; v.set(mid(0), mid(1), 5.2); }
  const cam = rig.controls._camera; cam.updateMatrixWorld(); v.project(cam); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
}, [kind, id]);
/** The view may still be gliding: go there, then correct. */
const seat = async (id, s) => { await to(await world('seat', id), s); await to(await world('seat', id), 0.2, 0); };
const open = async (room) => { seg = null; await p.evaluate((r) => { location.hash = r; }, room); await p.waitForTimeout(500); for (let i = 0; i < 12; i++) { await p.evaluate(() => { for (let k = 0; k < 12; k++) window.__clock.step(33); }); await p.waitForTimeout(60); } };
const only = process.env.ONLY?.split(',');
const film = async (id, dur, play) => { if (only && !only.includes(id.slice(0, 2))) return; rmSync(`${out}/${id}.json`, { force: true }); mkdirSync(`${out}/${id}`, { recursive: true }); seg = { id, n: 0, log: [], clicks: [] }; await p.evaluate((x) => { window.__pick = x; }, id === '04-part'); const t0 = Date.now(); try { await play(); } catch (e) { console.log('FAIL', id, e.message.slice(0, 300)); } const n = Math.round(dur * FPS); const over = seg.n - n; while (seg.n < n) await frame(); writeFileSync(`${out}/${id}.json`, JSON.stringify({ log: seg.log.slice(0, n), clicks: seg.clicks })); console.log(id, `${((Date.now() - t0) / 1000).toFixed(0)} s`, over > 0 ? `OVER by ${(over / FPS).toFixed(2)} s` : `spare ${(-over / FPS).toFixed(2)} s`); seg = null; };

const SESSIONS = {
  async a() {
    await open('overview'); cur = { x: 1010, y: 700 }; look(0.8, 640, 500);
    await film('01-home', 4.5, async () => { await wait(1.5); look(1.12, 640, 560); await to([700, 300], 0.9); look(1.5, 640, 720); await click(button('Рассмотреть телефон'), 0.9); await wait(0.2); look(1.3, 560, 500); });
    await film('02-device', 7.5, async () => {
      look(1.45, 500, 520); await to([560, 480], 0.45); await drag([[330, 470], [690, 520], [480, 500]], 2.1); await wheel(-90, 0.55); await wheel(90, 0.35);
      look(1.1, 800, 520); await click(radio('Космический чёрный'), 0.5); await wait(0.3); await click(radio('Облачный белый'), 0.25); await wait(0.35); await click(radio('Космический серый'), 0.25); await wait(0.15); look(1.4, 860, 440); await click(radio('Рентген'), 0.4); look(1.3, 560, 500); });
    await open('device'); cur = { x: 760, y: 420 }; look(1.3, 420, 500);
    await film('03-apart', 2.5, async () => { await click(nav('disassemble'), 0.55); look(1.35, 560, 480); await to([520, 520], 0.9); });
    await open('disassemble'); await p.evaluate(() => { for (let k = 0; k < 150; k++) window.__clock.step(33); }); cur = { x: 640, y: 700 }; look(1.4, 560, 720);
    await film('04-part', 4, async () => { await slide('Разборка', 0.333, 0.62, 0.8); look(1.4, 520, 480); await slide('Разборка', 0.62, 0.333, 0.45); await wait(0.1); await click(await world('part', 'battery-cell'), 0.45); await wait(0.15); look(1.55, 860, 460); await to([1050, 330], 0.5); });
  },
  async b() {
    await open('device'); cur = { x: 600, y: 420 }; look(1.3, 420, 500);
    await film('05-camera', 3.5, async () => { await click(nav('camera'), 0.4); look(1.35, 620, 480); await wait(0.9); look(1.45, 820, 480); await click(radio('Основная, 108 МП'), 0.45); await wait(0.35); look(1.35, 560, 480); });
    await open('camera'); cur = { x: 600, y: 420 }; look(1.3, 420, 500);
    await film('06-zoom', 2, async () => { await click(nav('zoom'), 0.35); look(1.4, 520, 480); await to([500, 470], 0.3); await wheel(120, 1.1); });
    await open('zoom'); cur = { x: 600, y: 420 }; look(1.3, 420, 500);
    await film('07-display', 3.5, async () => { await click(nav('display'), 0.35); look(1.35, 560, 480); await wait(0.75); await to([560, 480], 0.3); await drag([[400, 460]], 0.6); look(1.5, 860, 470); await click(radio('Частота'), 0.45); await wait(0.3); });
  },
  async c() {
    await open('display'); cur = { x: 600, y: 420 }; look(1.3, 420, 500);
    await film('08-lab', 4.5, async () => { await click(nav('engineering'), 0.35); look(1.35, 600, 480); await wait(0.85); look(1.45, 860, 430); await click(radio('Охлаждение'), 0.4); await wait(0.2); await slide('Нагрузка CPU', 0.6, 1, 0.6); look(1.35, 560, 480); await wait(0.5); });
    await open('engineering'); cur = { x: 600, y: 420 }; look(1.3, 420, 500);
    await film('09-build', 6.5, async () => {
      await click(nav('build'), 0.35); await wait(0.5); look(1.45, 860, 470); await click(button('Аккумулятор'), 0.4); look(1.45, 560, 520); await seat('batt', 0.8); await click(); await wait(0.45);
      look(1.45, 820, 480); await click(button('Стопка основных плат'), 0.45); look(1.45, 560, 460); await seat('main', 0.7); await click(); await wait(0.4); look(1.45, 820, 480); await click(button('Модули камер'), 0.4); look(1.45, 560, 460); await seat('cam', 0.55); await click(); });
  },
  async d() {
    await open('build'); cur = { x: 600, y: 420 }; look(1.3, 420, 500);
    await film('10-studio', 3, async () => { await click(nav('studio'), 0.3); look(1.1, 780, 430); await wait(0.35); await click(radio('Белая'), 0.35); await wait(0.3); await click(radio('Синяя'), 0.2); await wait(0.3); await click(radio('Макро'), 0.2); look(1.35, 560, 480); });
    await open('studio'); cur = { x: 600, y: 420 }; look(1.3, 420, 500);
    await film('11-rivals', 2, async () => { await click(nav('arena'), 0.3); look(1.4, 860, 440); await wait(0.45); await click(radio('Камеры'), 0.35); });
  },
};
await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { timeout: 60000 });
await p.waitForSelector('.ui-in', { timeout: 60000 }); await p.waitForFunction(() => window.__probe().parts === 178, null, { timeout: 60000 }); await p.waitForTimeout(2500);
await p.addStyleTag({ content: '.hover-name{display:none}' }); // the caption of the film takes its place
// the blue mark under the cursor belongs to picking parts: elsewhere it would only recolour the phone
await p.evaluate(async () => { const { useApp } = await import('/src/app/store.ts'); useApp.subscribe((s) => { if (s.hovered && !window.__pick) useApp.setState({ hovered: null }); }); });
await p.evaluate(() => window.__clock.start());
try { await SESSIONS[session](); } catch (e) { console.log('FAIL', session, seg?.id, e.message.slice(0, 500)); }
await b.close(); await server.close(); process.exit(0);
