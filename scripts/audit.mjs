// Walks every room and every tab: node scripts/audit.mjs [WxH] [ru|en]. Reports untranslated text, clipped or overlapping controls, errors.
import { chromium } from '@playwright/test';
const [w, h] = (process.argv[2] ?? '1600x900').split('x').map(Number);
const lang = process.argv[3] ?? 'ru';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const p = await b.newPage({ viewport: { width: w, height: h }, locale: lang === 'ru' ? 'ru-RU' : 'en-US' });
const seen = new Set();
const say = (kind, where, t) => { const k = `${kind} ${t}`; if (!seen.has(k)) { seen.add(k); console.log(`${kind} [${where}] ${t}`); } };
let where = '';
p.on('console', (m) => { if (m.type() === 'error') say('ERROR', where, m.text().slice(0, 200)); });
p.on('pageerror', (e) => say('ERROR', where, e.message.slice(0, 200)));
await p.goto(process.env.URL ?? 'http://localhost:5173/');
await p.waitForSelector('.ui-in');
await p.waitForFunction(() => window.__probe().parts === 178);
const inspect = async () => {
  for (const [k, t] of await p.evaluate((ru) => {
    const out = [];
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; };
    const walk = document.createTreeWalker(document.querySelector('.ui'), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) { const e = walk.currentNode.parentElement; const t = walk.currentNode.data.trim(); if (t && vis(e) && (ru ? /[a-z]{2,}/i.test(t) && !/[а-яё]/i.test(t) : /[а-яё]/i.test(t))) out.push(['LANG', t]); }
    if (ru) for (const e of document.querySelectorAll('.ui p, .ui dd, .ui dt, .ui output, .ui b, .ui li, .ui h2, .ui h3, .ui button')) { const t = e.innerText; if (/\d (mm|µm|MP|Hz|W|g|in|nm|GB|to|and)\b/.test(t) || /(?<!USB |UFS |Bluetooth |f\/)\b\d+\.\d/.test(t)) out.push(['UNIT', t.slice(0, 80)]); }
    if (ru) document.querySelectorAll('.ui [aria-label]').forEach((e) => { const t = e.getAttribute('aria-label'); if (!/[а-яё]/i.test(t)) out.push(['ARIA', t]); });
    document.querySelectorAll('.ui button, .ui h2, .ui h3, .ui p, .ui dd, .ui output, .ui svg text').forEach((e) => {
      const r = e.getBoundingClientRect(); if (!vis(e)) return;
      if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push(['CLIP', e.textContent.slice(0, 60)]);
      if (!e.closest('.gauge') && (r.left < -1 || r.right > innerWidth + 1)) out.push(['OUTSIDE', e.textContent.slice(0, 60)]);
    });
    document.querySelectorAll('.block').forEach((g) => { const t = g.querySelector('text').getBoundingClientRect(), r = g.querySelector('rect').getBoundingClientRect(); if (t.width > r.width) out.push(['CHIPTEXT', g.textContent]); });
    const boxes = [...document.querySelectorAll('.mark, .settings, .gauge, .bench, .arena, .deck, .hero-side')].filter(vis);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((c) => { const x = a.getBoundingClientRect(), y = c.getBoundingClientRect(); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) out.push(['OVERLAP', `${a.className} / ${c.className}`]); }));
    return out;
  }, lang === 'ru')) say(k, where, t);
};
for (const s of ['overview', 'device', 'disassemble', 'camera', 'zoom', 'display', 'engineering', 'build', 'studio', 'timeline', 'arena']) {
  where = s;
  await p.evaluate((x) => { location.hash = x; }, s);
  await p.waitForTimeout(900);
  await inspect();
  // open every tab, including those that appear inside another tab
  const groups = s === 'studio' ? 1 : 2;
  const first = await p.locator('main .choice').count() ? await p.locator('main .choice').first().locator('button').count() : 0;
  for (let i = 0; i < first; i++) {
    await p.locator('main .choice').first().locator('button').nth(i).click();
    await p.waitForTimeout(250);
    where = `${s}/${await p.locator('main .choice').first().locator('button').nth(i).innerText()}`;
    await inspect();
    if (groups > 1 && await p.locator('main .choice').count() > 1) {
      const n = await p.locator('main .choice').nth(1).locator('button').count();
      for (let j = 0; j < n; j++) { const x = p.locator('main .choice').nth(1).locator('button').nth(j); if (await x.count()) { await x.click(); await p.waitForTimeout(180); await inspect(); } }
    }
  }
  const stops = await p.locator('main .stops button').count();
  for (let i = 0; i < stops && s !== 'disassemble'; i++) { await p.locator('main .stops button').nth(i).click(); await p.waitForTimeout(150); await inspect(); }
}
await b.close();
