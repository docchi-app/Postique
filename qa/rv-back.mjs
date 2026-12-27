// Review probe: what Back closes, in order, with a photo picked and the preview open; and a mouse drag of a picked photo that ends outside the picture.
import './shell-on.mjs';
import { launch, photos, URL_ } from './drafts-lib.mjs';
const w = +(process.env.W || 412);
const L = await launch({ w, h: { 360: 640, 412: 915 }[w] || 800, dpr: 1 });
const { page } = L;
page.setDefaultTimeout(8000);
const st = () => page.evaluate(() => [document.querySelector('.pv') ? 'preview' : '', document.querySelector('.pick-ring path')?.getAttribute('d') ? 'ring' : '', document.querySelector('.v2-outline') ? 'words' : '', document.querySelector('.editor.v2') ? 'editor' : 'HOME', 'h' + history.length].filter(Boolean).join('+'));
const p = (ms = 700) => page.waitForTimeout(ms);
await page.goto(URL_); await page.waitForSelector('.grid .card');
await page.setInputFiles('input[data-start-photos]', photos.slice(0, 8));
await page.waitForSelector('.editor.v2'); await p(3000);
const chips = page.locator('.pchip[aria-pressed]:not(.tog)');
const pick = async () => { for (const k of [0.42, 0.3, 0.62, 0.75]) { const b = await page.locator('.preview .live').first().boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height * k); await p(); if ((await st()).includes('ring')) return [b.x + b.width / 2, b.y + b.height * k]; } };
await chips.nth(1).click(); await p();
const at = await pick(); const log = [await st()];
if (w > 900) {
  const s = await page.locator('.v2-stage').boundingBox();
  await page.mouse.move(...at); await page.mouse.down(); await page.mouse.move(at[0] - 40, at[1], { steps: 5 }); await page.mouse.move(s.x + 5, at[1], { steps: 8 }); await page.mouse.up(); await p();
  log.push('mouse up outside: ' + (await st()));
} else {
  await page.locator('.v2-preview').click(); await p(1200); log.push('open: ' + (await st()));
  await page.goBack(); await p(); log.push('back: ' + (await st()));
  await page.locator('.v2-preview').click(); await p(1200); await page.locator('.pv-dots button').nth(3).click(); await p(); log.push('open, slide 4: ' + (await st()));
  for (let i = 0; i < 4 && !(await st()).includes('HOME'); i++) { await page.goBack(); await p(900); log.push('back: ' + (await st())); }
}
console.log(w, log.join(' | '), 'errors', L.errors.length);
await L.close();
