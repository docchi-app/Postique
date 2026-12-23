#!/usr/bin/env node
/* The first-open photo pulse sits on a photo that is on screen. Needs a built site (URL, default http://localhost:4173). */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let failed = 0;
for (const card of (process.env.CARDS || 'Photo dump,Birthday').split(',')) {
  const page = await (await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' })).newPage();
  await page.goto(process.env.URL || 'http://localhost:4173');
  await page.locator('.grid .card', { hasText: card }).first().tap();
  const boxes = await page.waitForSelector('.v2-intro.photo', { timeout: 15000 }).then(
    () => page.locator('.v2-intro.photo').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2].map(Math.round); })),
    () => [],
  );
  const ok = boxes.length > 0 && boxes.every(([x, y]) => x > 0 && x < 360 && y > 0 && y < 780);
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${card}: photo pulse on screen ${JSON.stringify(boxes)}`);
}
await browser.close();
process.exit(failed ? 1 : 0);
