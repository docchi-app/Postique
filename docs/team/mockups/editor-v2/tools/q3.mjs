import { launch } from './lib.mjs';
const URL = 'http://127.0.0.1:4173';
const OUT = process.argv[2];
const st = (page) => page.evaluate(() => { const sh = document.querySelector('.a-sheet'); return { sheet: sh ? sh.className.replace('a-sheet ', '') + ' h' + Math.round(sh.getBoundingClientRect().height) : 'closed', url: location.pathname }; });
{ // back per detent + drag
  const { browser, page } = await launch({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await page.goto(`${URL}/#mock=1&dir=a&tpl=dump`); await page.waitForSelector('.editor.v2'); await page.waitForTimeout(1200);
  await page.locator('.h-add').click(); await page.waitForTimeout(2000);
  console.log('start', JSON.stringify(await st(page)));
  // drag the head up
  const hb = await page.locator('.a-head').boundingBox();
  const drag = async (dy) => { const x = hb.x + 120; const y = (await page.locator('.a-head').boundingBox()).y + 25; await page.touchscreen; await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(x, y + (dy * i) / 8); await page.mouse.up(); await page.waitForTimeout(700); };
  await drag(-80); console.log('after drag up', JSON.stringify(await st(page)));
  await page.evaluate(() => history.back()); await page.waitForTimeout(600); console.log('back 1 (full->half)', JSON.stringify(await st(page)));
  await page.evaluate(() => history.back()); await page.waitForTimeout(600); console.log('back 2 (half->closed)', JSON.stringify(await st(page)), 'editor still there:', await page.locator('.editor.v2').count());
  await page.locator('.v2-tool', { hasText: /^Look/ }).click(); await page.waitForTimeout(500);
  await drag(90); console.log('drag down from half', JSON.stringify(await st(page)));
  // strip swipe must not move the sheet
  await page.locator('.v2-tool', { hasText: /^Photos/ }).click(); await page.waitForTimeout(500);
  const strip = await page.locator('.hrow').first().boundingBox();
  await page.mouse.move(strip.x + 250, strip.y + 40); await page.mouse.down(); await page.mouse.move(strip.x + 60, strip.y + 42, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(500);
  console.log('after strip swipe', JSON.stringify(await st(page)));
  // tap on a word on the card while sheet is half: card not covered
  const c = await page.locator('.preview .live').boundingBox();
  const sh = await page.locator('.a-sheet').boundingBox();
  console.log('card bottom', Math.round(c.y + c.height), 'sheet top', Math.round(sh.y));
  await browser.close();
}
{ // desktop
  const { browser, page } = await launch({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  await page.goto(`${URL}/#mock=1&dir=a&tpl=dump`); await page.waitForSelector('.editor.v2'); await page.waitForTimeout(1200);
  await page.locator('.h-add').first().click().catch(() => {}); await page.waitForTimeout(1500);
  await page.screenshot({ path: OUT + '/desk1.png' });
  await page.locator('.v2-tool', { hasText: /^Words/ }).click(); await page.waitForTimeout(600); await page.screenshot({ path: OUT + '/desk2.png' });
  await browser.close();
}
