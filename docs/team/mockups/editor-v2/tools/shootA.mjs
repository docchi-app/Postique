// Stills of direction A in mock mode at dsf 2 -> OUT/*.png (converted to webp by the caller).
import { launch } from './lib.mjs';
import fs from 'node:fs';
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://127.0.0.1:4173';
const mk = async (W, H, tpl = 'dump', lang = 'en', extra = {}) => { const c = await launch({ viewport: { width: W, height: H }, deviceScaleFactor: 2, ...extra }); await c.page.goto(`${URL}/#mock=1&dir=a&tpl=${tpl}&lang=${lang}`); await c.page.waitForSelector('.editor.v2'); await c.page.waitForTimeout(1400); return c; };
const snap = async (page, n, w = 1000) => { await page.waitForTimeout(w); await page.screenshot({ path: `${OUT}/${n}.png` }); console.log(n); };
const tool = async (page, re, w = 700) => { await page.locator('.v2-tool', { hasText: re }).first().click(); await page.waitForTimeout(w); };
{ // 390x844 story
  const { browser, page } = await mk(390, 844);
  await snap(page, '01-open', 2800);
  await page.locator('.h-add').click(); await page.waitForTimeout(2600);
  await page.locator('.v2-title').click(); await page.waitForTimeout(8000); // coach gone
  await snap(page, '02-photos-half', 300);
  await page.locator('.a-all').click(); await snap(page, '03-photo-grid', 900);
  await page.locator('.pg-btn').nth(1).click(); await snap(page, '04-photo-selected', 600);
  await page.locator('.pg-actions .chip', { hasText: 'Crop' }).click(); await snap(page, '04b-crop', 500);
  await page.locator('.a-exp').click(); await tool(page, /^Words/); await snap(page, '05-words-half', 700);
  await page.locator('.field input').first().focus(); await snap(page, '06-words-kb', 1500);
  await page.locator('.wdone').tap(); await page.waitForTimeout(600); await page.locator('.v2-title').click({ force: true }).catch(() => {});
  await tool(page, /^Look/); await page.locator('.subs .chip').nth(1).click(); await page.waitForTimeout(600); await page.locator('.filter').nth(2).click(); await snap(page, '07-look-half', 1500);
  await page.locator('.a-exp').click(); await snap(page, '08-look-full', 1000);
  await page.locator('.a-exp').click(); await page.waitForTimeout(500);
  await page.locator('.v2-tool.on').click(); await snap(page, '09-closed', 1000);
  await page.locator('.v2-hbtn.q').click(); await snap(page, '10-how-to', 700);
  await page.locator('.how-got').click(); await page.locator('.fmt-b').nth(2).click(); await snap(page, '11-format-reels', 900);
  await browser.close();
}
{ // detents 390 and 360 (Look, filter)
  for (const [W, H] of [[390, 844], [360, 640]]) {
    const { browser, page } = await mk(W, H);
    await page.locator('.h-add').click(); await page.waitForTimeout(2400);
    await tool(page, /^Look/); await page.locator('.subs .chip').nth(1).click(); await page.waitForTimeout(500); await page.locator('.v2-title').click(); await page.waitForTimeout(7500);
    await snap(page, `d${W}-half`, 300);
    await page.locator('.a-exp').click(); await snap(page, `d${W}-full`, 900);
    await page.locator('.a-exp').click(); await page.waitForTimeout(500); await page.locator('.v2-tool.on').click(); await snap(page, `d${W}-closed`, 900);
    if (W === 360) {
      await tool(page, /^Words/); await page.locator('.field input').first().focus(); await snap(page, '12-kb-360', 1600);
      await page.locator('.wnext').click(); await snap(page, '12b-kb-360-next', 1200);
    }
    await browser.close();
  }
}
{ // carousel with spare
  const { browser, page } = await mk(390, 844, 'w0-dump');
  await page.locator('.h-add').click(); await page.waitForTimeout(2800);
  await page.locator('.nums .pchip').nth(2).click(); await page.waitForTimeout(900);
  await page.locator('.pin .rm').click(); await page.waitForTimeout(1200);
  await page.locator('.v2-title').click(); await page.waitForTimeout(7500);
  await snap(page, '13-carousel-spare', 300);
  await page.locator('.a-all').click(); await snap(page, '14-carousel-grid', 900);
  await browser.close();
}
{ // 360x640: carousel on slide 5 (chip scrolled in, fade, ↔ in the sheet header) and the grid with a photo selected
  const { browser, page } = await mk(360, 640, 'w0-dump');
  await page.locator('.h-add').click(); await page.waitForTimeout(2800);
  await page.locator('.nums .pchip').last().click(); await page.waitForTimeout(1200);
  await page.locator('.v2-title').click(); await page.waitForTimeout(7500);
  await snap(page, '17-carousel-360', 400);
  await browser.close();
}
{
  const { browser, page } = await mk(360, 640, 'dump');
  await page.locator('.h-add').click(); await page.waitForTimeout(2400);
  await page.locator('.a-all').click(); await page.waitForTimeout(800);
  await page.locator('.pg-btn').nth(3).click(); await snap(page, '18-grid-360-selected', 900);
  await browser.close();
}
{ // Hindi 390 + desktop
  const { browser, page } = await mk(360, 640, 'dump', 'hi');
  await page.locator('.h-add').click(); await page.waitForTimeout(2400); await page.locator('.v2-title').click(); await page.waitForTimeout(7500);
  await tool(page, /^(Look|लुक)/); await snap(page, '15-hindi-look', 900);
  await browser.close();
}
{
  const { browser, page } = await mk(1280, 800, 'dump', 'en', { isMobile: false, hasTouch: false });
  await page.locator('.pg-add').first().click(); await page.waitForTimeout(2600); await snap(page, '16-desktop', 600);
  await browser.close();
}
