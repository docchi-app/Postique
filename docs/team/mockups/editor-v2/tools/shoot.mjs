// Captures the key states of one direction (or the current editor with dir=0) into OUT/<dir>/NN-name.png (raw app screenshots).
import { launch, openTemplate, SAMPLES } from './lib.mjs';
import fs from 'node:fs';
const [dir, OUT = 'shots/raw', only] = process.argv.slice(2);
const out = `${OUT}/${dir}`;
fs.mkdirSync(out, { recursive: true });
const files = fs.readdirSync(SAMPLES + '/full').filter((f) => f.endsWith('.jpg')).slice(0, 8).map((f) => SAMPLES + '/full/' + f);
const want = (n) => !only || only.split(',').includes(n);
const snap = async (page, name, wait = 700) => { await page.waitForTimeout(wait); await page.screenshot({ path: `${out}/${name}.png` }); console.log(dir, name); };
const tool = async (page, re) => { await page.locator('.v2-tool', { hasText: re }).first().click(); await page.waitForTimeout(700); };
const add = async (page, n = 4) => { await page.setInputFiles('input[type=file][multiple]', files.slice(0, n)); await page.waitForTimeout(2200); };
const typeIn = async (page, text) => { const f = page.locator('.field input, .field textarea').first(); await f.focus(); await f.fill(text); };

const mk = async (opts = {}) => launch(opts);
if (dir === '0') {
  // The editor as it is today, for before/after
  const { browser, page } = await mk({ viewport: { width: 390, height: 844 } });
  await openTemplate(page, '0', 'Photo dump story');
  await snap(page, '01-open');
  await add(page);
  await page.screenshot({ path: `${out}/02-photos-top.png` });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await snap(page, '02-photos-scrolled');
  await browser.close();
  process.exit(0);
}
// 1-4, 6: the story
{
  const { browser, page } = await mk();
  await openTemplate(page, dir, 'Photo dump story');
  if (want('01')) await snap(page, '01-open');
  await add(page);
  if (want('02')) await snap(page, '02-photos');
  if (dir === 'a' && want('02')) { await page.locator('.a-grab').click(); await snap(page, '02b-photos-full'); await page.locator('.a-grab').click(); await page.waitForTimeout(300); }
  if (want('04')) {
    await tool(page, /^Look/);
    if (dir === 'c') { await page.locator('.subs .chip', { hasText: 'Filter' }).click(); await page.waitForTimeout(500); }
    await page.locator('.filter').nth(2).click();
    await page.waitForTimeout(1200);
    await snap(page, '04-look');
    if (dir === 'a') { await page.locator('.a-grab').click(); await snap(page, '04b-look-full'); await page.locator('.a-grab').click(); }
  }
  if (want('06')) {
    await tool(page, /^Words/);
    await typeIn(page, 'diwali dump');
    await page.locator('.v2-title').click();
    await page.waitForTimeout(500);
    await tool(page, /^Look/);
    if (dir === 'c') { await page.locator('.subs .chip', { hasText: 'Colour' }).click(); await page.waitForTimeout(400); await page.locator('.swatch').nth(2).click(); }
    else { await tool(page, /^Colour/); await page.locator('.swatch').nth(2).click(); }
    await page.waitForTimeout(3600);
    await snap(page, '06-ready', 1000);
  }
  await browser.close();
}
// 3: words with the keyboard (raw: the app at the height the keyboard leaves; framing adds the keyboard)
if (want('03')) {
  const { browser, page } = await mk();
  await openTemplate(page, dir, 'Photo dump story');
  await add(page);
  await tool(page, /^Words/);
  await page.waitForTimeout(500);
  await page.locator('.field input, .field textarea').first().focus();
  await page.setViewportSize({ width: 390, height: 544 });
  await page.waitForTimeout(900);
  await page.locator('.field.cur input, .field.cur textarea').first().fill('diwali dump');
  await snap(page, '03-words-kb', 7500);
  await browser.close();
}
// 5: carousel (Photo dump)
if (want('05')) {
  const { browser, page } = await mk();
  await openTemplate(page, dir, 'Photo dump');
  await add(page, 5);
  await page.locator('.pchip', { hasText: '2' }).first().click();
  await page.waitForTimeout(1500);
  await snap(page, '05-carousel');
  await tool(page, /^Words/);
  await page.waitForTimeout(500);
  await snap(page, '05b-carousel-words');
  await browser.close();
}
// 7: Festive card (look chips = occasions)
if (want('07')) {
  const { browser, page } = await mk();
  await openTemplate(page, dir, 'Festive card');
  await add(page, 3);
  await tool(page, /^Look/);
  if (dir === 'c') { await page.locator('.subs .chip').first().click(); await page.waitForTimeout(500); }
  await snap(page, '07-festive');
  await browser.close();
}
// 8: small phone 360x640
if (want('08')) {
  const { browser, page } = await mk({ viewport: { width: 360, height: 640 } });
  await openTemplate(page, dir, 'Photo dump story');
  await add(page);
  await tool(page, /^Look/);
  await snap(page, '08-small-look');
  await tool(page, /^Words/);
  await page.waitForTimeout(500);
  await page.locator('.field input, .field textarea').first().focus();
  await page.setViewportSize({ width: 360, height: 400 });
  await page.waitForTimeout(900);
  await snap(page, '08-small-words-kb');
  await browser.close();
}
// 9: desktop 1280
if (want('09')) {
  const { browser, page } = await mk({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  await openTemplate(page, dir, 'Photo dump story');
  await add(page);
  await tool(page, /^Look/);
  await snap(page, '09-wide');
  await browser.close();
}
// 10: Hindi
if (want('10')) {
  const { browser, page } = await mk();
  await openTemplate(page, dir, 'Photo dump story', { lang: 'hi' });
  await add(page);
  await tool(page, /^शब्द/);
  await snap(page, '10-hindi-words');
  await tool(page, /^लुक/);
  await snap(page, '10-hindi-look');
  await browser.close();
}
