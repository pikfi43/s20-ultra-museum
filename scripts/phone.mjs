// Real phone sizes with touch: node scripts/phone.mjs webkit|chrome portrait|landscape|se [shots]. Checks layout in every room, then the gestures.
import { chromium, webkit, devices } from '@playwright/test';
const [engine, shape] = process.argv.slice(2);
const exe = process.env.WEBKIT_EXE; // another installed WebKit build, if the one this Playwright wants is missing
const b = engine === 'webkit' ? await webkit.launch(exe ? { executablePath: exe } : {}) : await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const base = devices[engine === 'webkit' ? (shape === 'se' ? 'iPhone SE' : 'iPhone 14 Pro') : 'Pixel 7'];
const view = { portrait: engine === 'webkit' ? { width: 393, height: 660 } : { width: 412, height: 780 }, landscape: { width: 780, height: 343 }, se: { width: 320, height: 520 } }[shape];
const c = await b.newContext({ ...base, viewport: view, locale: 'ru-RU' });
const p = await c.newPage();
if (engine === 'webkit') await p.addInitScript(() => { const held = new Map(); const E = Element.prototype; const [set, has, rel] = [E.setPointerCapture, E.hasPointerCapture, E.releasePointerCapture]; E.setPointerCapture = function (i) { if (i === 7) held.set(i, this); else set.call(this, i); }; E.hasPointerCapture = function (i) { return i === 7 ? held.get(i) === this : has.call(this, i); }; E.releasePointerCapture = function (i) { if (i === 7) held.delete(i); else rel.call(this, i); }; });
const mid = shape === 'landscape' ? [view.width * 0.27, view.height * 0.45] : [view.width / 2, view.height * 0.28];
const bad = [];
const check = (ok, what) => { if (!ok) bad.push(what); };
p.on('console', (m) => { if (m.type() === 'error') bad.push(`console: ${m.text().slice(0, 200)}`); });
p.on('pageerror', (e) => bad.push(`error: ${e.message}`));
await p.goto(process.env.URL ?? 'http://localhost:4173/');
await p.waitForSelector('.ui-in', { timeout: 40000 });
await p.waitForFunction(() => window.__probe().parts === 178, null, { timeout: 40000 });
const app = (x) => p.evaluate(x);
const go = async (s, ms = 700) => { await p.evaluate((x) => { location.hash = x; }, s); await p.waitForTimeout(ms); };
for (const s of ['overview', 'device', 'disassemble', 'camera', 'zoom', 'display', 'engineering', 'build', 'studio', 'timeline', 'arena']) {
  await go(s, s === 'disassemble' ? 3000 : 1500);
  for (const t of await app(() => {
    const out = []; const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; };
    const boxes = [...document.querySelectorAll('.settings, .gauge, .bench, .arena, .deck, .hero-side')].filter(vis);
    boxes.forEach((a, i) => { const x = a.getBoundingClientRect(); if (x.left < -1 || x.right > innerWidth + 1 || x.top < -1 || x.bottom > innerHeight + 1) out.push(`outside: ${a.className}`);
      if (a.matches('.bench, .arena') && a.scrollWidth > a.clientWidth + 1) out.push(`sideways scroll: ${a.className}`);
      boxes.slice(i + 1).forEach((d) => { const y = d.getBoundingClientRect(); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) out.push(`overlap: ${a.className} / ${d.className}`); }); });
    if (document.scrollingElement.scrollHeight > innerHeight + 1) out.push('page scrolls');
    return out;
  })) bad.push(`${s}: ${t}`);
  await p.screenshot({ path: `blender/out/shots/ph-${engine}-${shape}-${s}.png` });
  check((await p.screenshot({ clip: { x: 0, y: 60, width: view.width / 2, height: 140 } })).length > 2500, `${s}: the picture is blank`);
}
// gestures
const cdp = engine === 'chrome' ? await c.newCDPSession(p) : null;
const swipe = async (x0, y0, x1, y1) => {
  if (cdp) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * i) / 12, y: y0 + ((y1 - y0) * i) / 12 }] }); await p.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else await p.evaluate(async ([a, d, e, f]) => { // this WebKit has no swipe input, so send the same events a finger produces
    const el = document.elementFromPoint(a, d); 
    const fire = (k, t, x, y) => { el.dispatchEvent(new PointerEvent(`pointer${k}`, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, button: k === 'move' ? -1 : 0, buttons: k === 'up' ? 0 : 1 }));
      const q = new Event(`touch${t}`, { bubbles: true, cancelable: true }); Object.defineProperty(q, 'touches', { value: t === 'end' ? [] : [{ identifier: 1, target: el, clientX: x, clientY: y }] }); el.dispatchEvent(q); };
    fire('down', 'start', a, d); for (let i = 1; i <= 12; i++) { fire('move', 'move', a + ((e - a) * i) / 12, d + ((f - d) * i) / 12); await new Promise((r) => setTimeout(r, 16)); } fire('up', 'end', e, f);
  }, [x0, y0, x1, y1]);
};
const image = async () => (await p.screenshot({ clip: { x: mid[0] - 60, y: mid[1] - 60, width: 120, height: 120 } })).toString('base64');
await go('device', 1600);
const before = await image();
await swipe(mid[0] - 60, mid[1], mid[0] + 60, mid[1]); await p.waitForTimeout(500);
check(before !== await image(), 'a swipe does not turn the phone');
await go('disassemble', 5500);
let card = false;
for (const [dx, dy] of [[0, 0], [-30, 10], [30, -10], [-60, 0], [60, 20], [0, 40]]) { await p.touchscreen.tap(mid[0] + dx, mid[1] + dy); await p.waitForTimeout(450); if (await p.locator('.card h2').count()) { card = true; break; } }
check(card, 'tapping a part opens no card');
await p.screenshot({ path: `blender/out/shots/ph-${engine}-${shape}-card.png` });
await go('zoom', 1200);
const z0 = await p.locator('.big-read output').innerText();
await swipe(mid[0], mid[1] + 60, mid[0], mid[1] - 60); await p.waitForTimeout(700);
const z1 = await p.locator('.big-read output').innerText(); check(parseFloat(z1) < parseFloat(z0) * 0.6, `(${z0} to ${z1}, ${await p.locator('.caliper-head output').innerText()}) a swipe does not descend in the zoom room`);
await go('camera', 900);
const jaw = p.locator('.caliper-track').first(); await jaw.scrollIntoViewIfNeeded(); const r = await jaw.boundingBox();
const v0 = await p.locator('.caliper-head output').first().innerText();
await swipe(r.x + r.width * 0.5, r.y + 12, r.x + r.width * 0.2, r.y + 12);
check(v0 !== await p.locator('.caliper-head output').first().innerText(), 'the slider does not follow a finger');
await go('build', 1800);
await p.locator('.tray button', { hasText: 'Аккумулятор' }).tap();
await swipe(mid[0] + 50, mid[1] + 60, mid[0], mid[1]); await p.waitForTimeout(300);
check(await p.locator('.verdict-order, .verdict-place, .tray button:disabled').count() > 0, 'a carried piece is not set down');
await p.locator('.settings .text-key').first().tap(); await p.waitForTimeout(200);
check((await p.locator('.settings .text-key').first().innerText()) === 'Звук включён', 'sound does not turn on');
if (engine === 'chrome') {
  await go('device', 500); await p.setViewportSize({ width: view.height, height: view.width }); await p.waitForTimeout(1500);
  const box = await p.locator('.bench').boundingBox();
  check(box.x >= 0 && box.x + box.width <= view.height && box.y + box.height <= view.width, 'the panel leaves the screen after rotation');
  await p.screenshot({ path: `blender/out/shots/ph-${engine}-${shape}-turned.png` });
}
console.log(`${engine} ${shape}: ${bad.length ? `\n  ${[...new Set(bad)].join('\n  ')}` : 'ok'}  fps ${(await app(() => window.__stats.fps))}`);
await b.close();
