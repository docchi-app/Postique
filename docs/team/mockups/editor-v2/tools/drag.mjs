// Drag the A sheet in steps and check the sheet never covers the card (story, 360x640 and 390x844), plus a flick and small closing pulls.
import { launch } from './lib.mjs';
const URL = 'http://127.0.0.1:4173';
for (const [W, H, tpl] of [[360, 640, 'dump'], [390, 844, 'dump'], [360, 640, 'w0-dump']]) {
  const { browser, page } = await launch({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.goto(`${URL}/#mock=1&dir=a&tpl=${tpl}`); await page.waitForSelector('.editor.v2'); await page.waitForTimeout(1200);
  await page.locator('.h-add').click(); await page.waitForTimeout(2200); await page.locator('.v2-title').click(); await page.waitForTimeout(500);
  const geo = () => page.evaluate(() => { const c = document.querySelector('.preview .live').getBoundingClientRect(); const sh = document.querySelector('.a-sheet').getBoundingClientRect(); return { cardBottom: Math.round(c.bottom), sheetTop: Math.round(sh.top) }; });
  const state = () => page.evaluate(() => { const sh = document.querySelector('.a-sheet'); return sh ? sh.className.split(' ')[1] : 'closed'; });
  const b = await page.locator('.a-head').boundingBox(); const x = b.x + 120, y = b.y + 24;
  await page.mouse.move(x, y); await page.mouse.down();
  let worst = 999;
  for (let i = 1; i <= 24; i++) { await page.mouse.move(x, y - i * 8); await page.waitForTimeout(30); const g = await geo(); worst = Math.min(worst, g.sheetTop - g.cardBottom); }
  console.log(`${W}x${H} ${tpl}: pulling up 192 px, smallest gap between card and sheet:`, worst, 'px');
  await page.mouse.up(); await page.waitForTimeout(900); console.log('  released ->', await state());
  // small downward pull from half is a snap back; 90 px closes
  await page.locator('.a-exp').click(); await page.waitForTimeout(700); // to half if full
  const pull = async (dy, steps = 8, dt = 25) => { const bb = await page.locator('.a-head').boundingBox(); const px = bb.x + 120, py = bb.y + 24; await page.mouse.move(px, py); await page.mouse.down(); for (let i = 1; i <= steps; i++) { await page.mouse.move(px, py + (dy * i) / steps); await page.waitForTimeout(dt); } await page.mouse.up(); await page.waitForTimeout(800); return state(); };
  const st0 = await state();
  console.log('  state before pulls:', st0, '| 40 px slow pull ->', await pull(40, 8, 60), '| 100 px pull ->', await pull(100));
  await browser.close();
}
