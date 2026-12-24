#!/usr/bin/env node
/* The app's designs from Home, English and Hindi, 360 px: open, photos in, add and remove a slide, type, leave and continue the draft. URL=… node qa/design-engine/six.mjs */
import '../shell-on.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { FILES } from './files.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.env.URL || 'http://localhost:4173';
const dir = new URL('../../public/samples/full/', import.meta.url).pathname;
const shots = readdirSync(dir).filter((f) => f.endsWith('.jpg')).slice(0, 6).map((f) => dir + f);
const browser = await chromium.launch();
let bad = 0;
async function run(d, hi) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript((l) => localStorage.setItem('postique.lang', l), hi ? 'hi' : 'en');
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  let step = 'open';
  try {
    page.on('pageerror', (e) => { bad++; console.log('FAIL', d.id, 'page error', e.message.slice(0, 90)); });
    await page.goto(url);
    await page.locator('.grid .card', { has: page.getByText(hi ? d.nameHi : d.name, { exact: true }) }).first().click();
    const canvas = page.locator('.v2 .preview-canvas canvas').first();
    await canvas.waitFor();
    const pic = async () => (await page.waitForTimeout(1500), canvas.evaluate((c) => c.toDataURL()));
    step = 'photos';
    await page.locator('input[type=file][multiple]').first().setInputFiles(shots);
    await pic();
    const count = () => page.locator('.a-row .pchip:not(.add)').count();
    const n = await count();
    step = 'add and remove';
    await page.locator('.a-row .pchip.add:not(.rm)').click();
    await page.waitForTimeout(500);
    const more = await count();
    await page.locator('.a-row .pchip.add.rm').click();
    const a = await pic();
    if (more !== n + 1 || (await count()) !== n) throw new Error(`${n}, ${more}, ${await count()} slides`);
    step = 'type';
    const words = new RegExp(`^${hi ? 'शब्द' : 'Words'}$`);
    await page.getByRole('button', { name: words }).or(page.getByRole('tab', { name: words })).first().click();
    const box = page.locator('input:not([type=file]):not([type=range]), textarea').first();
    await box.fill(hi ? 'आशा' : 'Asha', { timeout: 4000 });
    await box.blur();
    if ((await pic()) === a) throw new Error('the word does not show');
    // Leave, reload, open the draft, leave again: still one draft, with the word in it.
    step = 'draft';
    const drafts = () => page.locator('.grid .card').first().waitFor().then(() => page.waitForTimeout(1200)).then(() => page.getByText(hi ? 'अभी' : 'Just now', { exact: true }).count());
    const leave = () => page.locator('.v2 header button, .v2 button').first().click();
    await leave();
    await page.waitForTimeout(1500);
    await page.reload();
    const one = await drafts();
    if (one !== 1) throw new Error(one + ' drafts after leaving');
    await page.getByText(hi ? 'अभी' : 'Just now', { exact: true }).first().click();
    await canvas.waitFor();
    await page.waitForTimeout(1200);
    if (!(await box.isVisible())) await page.getByRole('button', { name: words }).or(page.getByRole('tab', { name: words })).first().click();
    if ((await box.inputValue()) !== (hi ? 'आशा' : 'Asha')) throw new Error('the draft lost the word');
    await leave();
    await page.waitForTimeout(1500);
    if ((await drafts()) !== 1) throw new Error((await drafts()) + ' drafts after Continue editing');
    console.log('ok  ', d.id, hi ? 'hi' : 'en');
  } catch (e) { bad++; console.log('FAIL', d.id, hi ? 'hi' : 'en', step + ':', e.message.split('\n')[0].slice(0, 110)); }
  await ctx.close();
}
const jobs = FILES.filter((f) => f.includes('templates')).map((f) => JSON.parse(readFileSync(f))).flatMap((d) => [[d, false], [d, true]]);
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift()); ) await run(...j); }));
await browser.close();
console.log(bad ? bad + ' failed' : 'all ok');
process.exit(bad ? 1 : 0);
