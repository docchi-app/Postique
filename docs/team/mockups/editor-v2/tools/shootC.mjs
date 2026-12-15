import { launch, openTemplate, SAMPLES } from './lib.mjs';
import fs from 'node:fs';
const OUT = process.argv[2] || 'shots/rawC';
fs.mkdirSync(OUT + '/c', { recursive: true });
const files = fs.readdirSync(SAMPLES + '/full').filter((f) => f.endsWith('.jpg')).slice(0, 8).map((f) => SAMPLES + '/full/' + f);
const snap = async (page, name, wait = 700) => { await page.waitForTimeout(wait); await page.screenshot({ path: `${OUT}/c/${name}.png` }); console.log(name); };
const tool = async (page, re, w = 700) => { await page.locator('.v2-tool', { hasText: re }).first().click(); await page.waitForTimeout(w); };
const add = async (page, n = 4) => { await page.setInputFiles('input[type=file][multiple]', files.slice(0, n)); await page.waitForTimeout(2400); };
const done = (page) => page.evaluate(() => [...document.querySelectorAll('.v2-tool')].map((e) => (e.classList.contains('done') ? 1 : 0)).join(''));
{
  const { browser, page } = await launch();
  await openTemplate(page, 'c', 'Photo dump story');
  await snap(page, '01-open', 1500);
  console.log('ticks at open', await done(page));
  await add(page);
  await snap(page, '02-photos', 500);
  console.log('ticks after add', await done(page));
  await tool(page, /^Words/, 300);
  console.log('ticks 0.3s after opening Words (want 100)', await done(page));
  await page.waitForTimeout(1500);
  console.log('ticks 1.8s after opening Words (want 110)', await done(page));
  await page.locator('.field input').first().focus().catch(() => {}); await page.waitForTimeout(500);
  await page.locator('.v2-title').click();
  await snap(page, '03b-words', 800);
  await tool(page, /^Look/, 300);
  await page.locator('.subs .chip', { hasText: 'Filter' }).click(); await page.waitForTimeout(500);
  console.log('ticks after tapping a look option (want 111)', await done(page));
  await page.locator('.filter').nth(2).click(); await page.waitForTimeout(1500);
  await snap(page, '04-look', 800);
  await page.waitForTimeout(2500);
  await snap(page, '06-ready', 500);
  await browser.close();
}
{ // keep samples ticks Photos
  const { browser, page } = await launch();
  await openTemplate(page, 'c', 'Photo dump story');
  await page.locator('.h-keep').click(); await page.waitForTimeout(500);
  console.log('keep samples ->', await done(page), '(want 100)');
  await browser.close();
}
{
  const { browser, page } = await launch();
  await openTemplate(page, 'c', 'Photo dump story');
  await add(page);
  await tool(page, /^Words/);
  await page.locator('.field input').first().focus();
  await page.setViewportSize({ width: 390, height: 544 });
  await page.waitForTimeout(900);
  await page.locator('.field.cur input').first().fill('diwali dump');
  await snap(page, '03-words-kb', 5200);
  await browser.close();
}
{
  const { browser, page } = await launch();
  await openTemplate(page, 'c', 'Photo dump');
  await add(page, 6);
  await page.locator('.pchip', { hasText: '2' }).first().click(); await page.waitForTimeout(1200);
  await snap(page, '05-carousel', 600);
  await page.locator('.pchip.rm').click(); await page.waitForTimeout(1200);
  await snap(page, '05b-carousel-spare', 600);
  await page.locator('.h-seeall').click();
  await snap(page, '05c-see-all', 600);
  await browser.close();
}
{
  const { browser, page } = await launch();
  await openTemplate(page, 'c', 'Festive card');
  await add(page, 3);
  await tool(page, /^Look/);
  await page.locator('.subs .chip').first().click();
  await snap(page, '07-festive', 800);
  await browser.close();
}
{
  const { browser, page } = await launch({ viewport: { width: 360, height: 640 } });
  await openTemplate(page, 'c', 'Photo dump story');
  await add(page);
  await tool(page, /^Look/);
  await snap(page, '08-small-look', 4500);
  await tool(page, /^Words/);
  await page.waitForTimeout(500);
  await page.locator('.field input').first().focus();
  await page.setViewportSize({ width: 360, height: 350 });
  await snap(page, '08-small-words-kb', 1500);
  await browser.close();
}
{
  const { browser, page } = await launch({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  await openTemplate(page, 'c', 'Photo dump story');
  await add(page);
  await tool(page, /^Look/);
  await snap(page, '09-wide');
  await browser.close();
}
{
  const { browser, page } = await launch();
  await openTemplate(page, 'c', 'Photo dump story', { lang: 'hi' });
  await add(page);
  await tool(page, /^शब्द/);
  await snap(page, '10-hindi-words', 1200);
  await tool(page, /^लुक/);
  await snap(page, '10-hindi-look', 1200);
  await browser.close();
}
