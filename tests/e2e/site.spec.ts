import { expect, test, type Page } from '@playwright/test';

type Probe = { parts: number; maxOffset: number; explode: number };
const probe = (p: Page): Promise<Probe> => p.evaluate(() => (window as unknown as { __probe: () => Probe }).__probe());
const problems: string[] = [];
const open = async (page: Page, hash = 'overview'): Promise<void> => {
  problems.length = 0;
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('requestfailed', (r) => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') problems.push(`${r.url()} ${r.failure()?.errorText}`); });
  await page.goto(`/#${hash}`);
  await expect(page.locator('.ui-in')).toBeVisible({ timeout: 30000 });
  await expect.poll(async () => (await probe(page)).parts, { timeout: 30000 }).toBe(178);
};
/** The previous panel stays until the next is ready, so wait for the right one. */
const enter = async (page: Page, room: string): Promise<void> => {
  await page.evaluate((x) => { location.hash = x; }, room);
  await expect(page.locator(`main.room-${room}:not([inert])`)).toBeAttached();
};
test.afterEach(() => { expect(problems).toEqual([]); });

test('every room opens and the phone stays on screen', async ({ page }) => {
  await open(page);
  for (const link of await page.locator('.gauge a').all()) {
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('main > *').first()).toBeAttached();
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => (window as unknown as { __stats: { calls: number } }).__stats.calls)).toBeGreaterThan(8);
  }
});
test('disassembles, pauses, and assembles back to the origin', async ({ page }) => {
  await open(page, 'disassemble');
  await page.getByRole('button', { name: 'Pause' }).click({ timeout: 5000 });
  const paused = await probe(page);
  await page.waitForTimeout(1200);
  const later = await probe(page);
  await page.waitForTimeout(500);
  expect(Math.abs((await probe(page)).explode - later.explode)).toBeLessThan(0.01);
  expect(paused.explode).toBeLessThan(1);
  const slider = page.getByRole('slider', { name: 'Disassembly' });
  await slider.focus();
  await page.keyboard.press('End');
  await expect.poll(async () => (await probe(page)).explode, { timeout: 8000 }).toBeGreaterThan(2.99);
  expect((await probe(page)).maxOffset).toBeGreaterThan(80);
  await page.getByRole('button', { name: 'ASSEMBLE', exact: true }).click();
  await expect.poll(async () => (await probe(page)).explode, { timeout: 20000 }).toBe(0);
  await page.waitForTimeout(200);
  expect((await probe(page)).maxOffset).toBeLessThan(0.0001);
});
test('part card: select, isolate, hide and bring back', async ({ page }) => {
  await open(page, 'device');
  await page.getByRole('button', { name: 'USB-C receptacle' }).click();
  await expect(page.getByRole('heading', { name: 'USB-C receptacle' })).toBeVisible();
  await enter(page, 'disassemble');
  await page.waitForTimeout(5500);
  await page.mouse.click(500, 330);
  await expect(page.locator('.card h2')).toBeVisible();
  await page.getByRole('button', { name: 'Isolate' }).click();
  await expect(page.getByRole('button', { name: 'Isolate' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Isolate' }).click();
  await page.getByRole('button', { name: 'Hide' }).click();
  await page.getByRole('button', { name: /Show hidden parts/ }).click();
});
test('a piece in hand goes home when the visitor leaves the build room', async ({ page }) => {
  await open(page, 'build');
  await page.getByRole('button', { name: /^Camera modules/ }).click();
  await page.mouse.move(420, 300);
  await page.mouse.move(440, 320);
  await expect.poll(async () => (await probe(page)).maxOffset).toBeGreaterThan(20);
  await enter(page, 'studio');
  await expect.poll(async () => (await probe(page)).maxOffset).toBeLessThan(0.0001);
});
test('leaving in the middle of disassembly does not leave the phone half open', async ({ page }) => {
  await open(page, 'disassemble');
  for (const [wait, room] of [[1500, 'studio'], [2600, 'arena'], [700, 'device']] as const) {
    await enter(page, 'disassemble');
    await expect.poll(async () => (await probe(page)).explode, { timeout: 8000 }).toBeGreaterThan(0.05);
    await page.waitForTimeout(wait);
    await enter(page, room);
    await page.waitForTimeout(1500);
    expect((await probe(page)).explode).toBe(0);
    expect((await probe(page)).maxOffset).toBeLessThan(0.0001);
  }
});
test('the quality menu closes with a new room and with a click elsewhere', async ({ page }) => {
  await open(page, 'device');
  const menu = page.locator('.popover');
  const key = page.getByRole('button', { name: 'Quality' });
  await key.click();
  await expect(menu).toBeVisible();
  await page.locator('.gauge a').nth(4).click();
  await expect(menu).toHaveCount(0);
  await key.click();
  await page.mouse.click(400, 600);
  await expect(menu).toHaveCount(0);
});
test('the visitor cannot lose the phone by zooming or dragging it away', async ({ page }) => {
  await open(page, 'device');
  await page.waitForTimeout(1200);
  await page.mouse.move(500, 400);
  for (let i = 0; i < 25; i++) await page.mouse.wheel(0, 400);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(1200, 60, { steps: 6 });
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(900);
  const c = await page.evaluate(() => (window as unknown as { __view: () => { distance: number; x: number; y: number } }).__view());
  expect(c.distance).toBeLessThan(90);
  expect(Math.max(Math.abs(c.x), Math.abs(c.y))).toBeLessThanOrEqual(10.5);
});
test('labs respond', async ({ page }) => {
  await open(page, 'camera');
  for (const m of ['Wide, 108 MP', 'Ultra-wide, 12 MP', 'DepthVision', 'Periscope, 48 MP']) await page.getByRole('radio', { name: m }).click();
  await page.getByRole('radio', { name: 'Optical zoom' }).click();
  await expect(page.locator('.finder')).toBeVisible();
  await enter(page, 'display');
  for (const m of ['Refresh', 'Black', 'Colour', 'Touch', 'Layers']) await page.getByRole('radio', { name: m, exact: true }).click();
  await enter(page, 'engineering');
  await page.getByRole('radio', { name: 'Cooling' }).click();
  const t0 = parseFloat(await page.locator('.rows dd').first().innerText());
  await page.waitForTimeout(1500);
  expect(parseFloat(await page.locator('.rows dd').first().innerText())).toBeGreaterThan(t0);
  await page.getByRole('radio', { name: 'Battery' }).click();
  await page.waitForTimeout(1500);
  expect(parseInt(await page.locator('.big-read output').innerText())).toBeGreaterThan(8);
  await page.getByRole('radio', { name: 'Sound' }).click();
  await page.getByRole('button', { name: 'Play tone' }).click();
  await expect(page.getByRole('button', { name: 'Sound on' })).toBeVisible();
  await page.getByRole('button', { name: 'Stop' }).click();
  await page.getByRole('radio', { name: 'Connectivity' }).click();
  await page.getByRole('button', { name: 'NFC' }).click();
});
test('build challenge explains a wrong order', async ({ page }) => {
  await open(page, 'build');
  await page.getByRole('button', { name: /^Rear glass/ }).click();
  await page.waitForTimeout(400);
  await page.mouse.move(620, 420);
  await page.waitForTimeout(300);
  await page.mouse.click(620, 420);
  await expect(page.locator('.verdict-order')).toContainText('Missing');
});
test('the outline turns green exactly where a piece can be set down', async ({ page }) => {
  await open(page, 'build');
  await page.getByRole('button', { name: /^Battery/ }).click();
  const fits = (): Promise<boolean> => page.evaluate(() => (window as unknown as { __fits: boolean }).__fits);
  await page.mouse.move(300, 120);
  await page.waitForTimeout(100);
  expect(await fits()).toBe(false);
  for (let y = 300; y <= 620 && !(await fits()); y += 22) for (let x = 480; x <= 760 && !(await fits()); x += 28) { await page.mouse.move(x, y); await page.waitForTimeout(35); }
  expect(await fits()).toBe(true);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.getByRole('button', { name: /^Battery/ })).toBeDisabled();
});
test('language and quality profiles switch without errors', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Русский' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await page.getByRole('button', { name: 'Качество' }).click();
  for (const q of ['Скорость', 'Ультра', 'Баланс']) { await page.getByRole('radio', { name: q }).click(); await expect.poll(async () => (await probe(page)).parts, { timeout: 20000 }).toBe(178); }
});
test('phone layout: nothing overflows and rooms are reachable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'device');
  for (const s of ['device', 'disassemble', 'camera', 'engineering', 'arena']) {
    await enter(page, s);
    const panel = page.locator('.bench, .arena').first();
    await expect(panel).toBeVisible();
    const box = (await panel.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(await panel.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  }
});
test.describe('phone sideways', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  test('panel, scale and rooms do not cover each other', async ({ page }) => {
    await open(page, 'disassemble');
    const [bench, deck, rooms] = await Promise.all(['.bench', '.deck', '.gauge'].map(async (s) => (await page.locator(s).boundingBox())!));
    expect(deck!.x + deck!.width).toBeLessThanOrEqual(bench!.x);
    expect(bench!.y + bench!.height).toBeLessThanOrEqual(rooms!.y);
    expect(deck!.y + deck!.height).toBeLessThanOrEqual(rooms!.y);
  });
});

test('the page runs without eval, only the texture decoder has it', async ({ page }) => {
  const workers: string[] = [];
  page.on('worker', (w) => workers.push(new URL(w.url()).pathname));
  const answer = await page.goto('/');
  const policy = answer!.headers()['content-security-policy'] ?? '';
  expect(policy).toContain("default-src 'none'");
  expect(policy).not.toContain("'unsafe-eval'");
  await page.waitForSelector('.ui-in');
  await expect.poll(() => workers).toContain('/basis/ktx2-worker.js');
  const decoder = await page.request.get('/basis/ktx2-worker.js');
  expect(decoder.headers()['content-security-policy']).toContain("'unsafe-eval'");
});
