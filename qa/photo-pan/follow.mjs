/* Part `follow`: a dragged photo's place goes with the photo (swap, slide removed and put back, layout change, draft reload), resets
   on Replace and Put back, and is separate for the same photo in two spots. */
import * as P from './ui.mjs';

const pans = (d) => (d.data.pan ?? []).map((p) => (p ? `${p.z.toFixed(2)}:${p.u.toFixed(2)},${p.v.toFixed(2)}` : '-'));
const at = (d) => pans(d).findIndex((p) => p !== '-');

export async function run(check) {
  if (process.env.ONLY !== 'spare') await main(check);
  await spare(check);
}

async function main(check) {
  const s = await P.open({ reduce: true });
  const { page } = s;
  const files = [];
  for (let i = 0; i < 6; i++) files.push(await P.makePhoto(page, `${P.SC}/m${i}.jpg`, 1600 + i * 40, 1200, true));
  await P.post(s, 'carousel', files);
  const chip = (name) => page.locator('.v2 button:visible', { hasText: name }).first();
  const spot = await P.pickOnCard(s);
  await P.pinch(s, spot, 2);
  await s.drag([spot], [[spot[0] + 40, spot[1] + 30]]);
  let d = await P.stored(page);
  const k = at(d);
  const value = pans(d)[k];
  check('a drag and a pinch are saved', k >= 0 && value.startsWith('2'), pans(d).join(' '));
  const unpick = async () => ((await page.locator('.h-thumb.on:visible').count()) && (await page.locator('.h-thumb.on:visible').first().click()), await P.sleep(900));
  const thumb = async (i) => (await page.locator('.h-thumb:not(.spare):visible').nth(i).click(), await P.sleep(700));
  await unpick();
  const before = await P.pic(page);

  // Draft reload.
  await P.U.backToHome(page);
  await P.U.openDraftCard(page, 0);
  await page.waitForSelector('.v2-bar');
  await P.sleep(3000);
  const reopened = await P.pic(page);
  d = await P.stored(page);
  check('draft reload keeps the place', pans(d)[k] === value && P.dist(before, reopened) < 2, `${pans(d)[k]} picture differs ${P.dist(before, reopened).toFixed(2)}`);

  // Swap.
  await thumb(k);
  const swapBtn = page.locator('button.chip:visible', { hasText: '⇄' }).first();
  // With more than two photos Swap asks which one: nothing moves until the other photo is tapped.
  // Thumbnails run in reading order, not slot order, so the photo is followed by its own id.
  const id = (i) => d.data.raw[i]?.p;
  const mine = id(k);
  await swapBtn.click();
  d = await P.stored(page);
  check('swap waits for the other photo', at(d) === k && pans(d)[k] === value && id(k) === mine, pans(d).join(' '));
  await thumb(k + 1);
  d = await P.stored(page);
  const j = at(d);
  check('swap: the place goes with the photo', j >= 0 && j !== k && id(j) === mine && id(k) !== mine && pans(d)[j] === value, `slot ${k} -> ${j} ${pans(d).join(' ')}`);
  await swapBtn.click();
  await thumb(k);
  d = await P.stored(page);
  check('swap back', at(d) === k && id(k) === mine && pans(d)[k] === value, pans(d).join(' '));
  await unpick();

  // Replace.
  await thumb(k);
  const chooser = page.waitForEvent('filechooser', { timeout: 5000 });
  await chip('Replace').click();
  await (await chooser).setFiles(files[5]);
  await P.sleep(1500);
  d = await P.stored(page);
  check('Replace resets the place', at(d) === -1, pans(d).join(' '));

  // Put back.
  await unpick();
  await thumb(k);
  const c = await P.card(page);
  await s.drag([spot], [[spot[0] - 50, spot[1] - 30]]);
  d = await P.stored(page);
  const had = at(d);
  await page.locator('.put-back:visible').first().click();
  d = await P.stored(page);
  check('Put back restores auto', had >= 0 && at(d) === -1 && (d.data.crop ?? []).every((x) => x === 'auto'), `${had} -> ${pans(d).join(' ')} ${JSON.stringify(d.data.crop)} card ${!!c}`);
  await s.close();

  // Format change (a Creator post between its real formats).
  const c1 = await P.open({ reduce: true });
  await P.post(c1, 'creator', [files[0]]);
  const cq = await P.pickOnCard(c1);
  if (cq) await P.pinch(c1, cq, 2);
  d = await P.stored(c1.page);
  const cv = pans(d).find((p) => p !== '-');
  const n0 = await c1.page.locator('.vp-b').count();
  for (let i = 0; i < n0; i++) {
    await c1.page.locator('.vp-b:visible').nth(i).click();
    await P.sleep(1500);
    d = await P.stored(c1.page);
    check(`format ${await c1.page.locator('.vp-b:visible').nth(i).innerText()}: the place stays`, !!cv && pans(d).includes(cv), `${d.data.creator?.fmt} ${pans(d).join(' ')}`);
  }
  await c1.close();

  // The same file in two spots.
  const t = await P.open({ reduce: true });
  await P.post(t, 'carousel', Array(6).fill(files[0]));
  const q = await P.pickOnCard(t);
  await P.pinch(t, q, 2);
  d = await P.stored(t.page);
  check('same photo in two spots: only one moves', pans(d).filter((p) => p !== '-').length === 1, pans(d).join(' '));
  await t.close();

}

// A slide removed: its photo waits as a spare and comes back where it was.
async function spare(check) {
  const u = await P.open({ reduce: true });
  const files = [];
  for (let i = 0; i < 6; i++) files.push(await P.makePhoto(u.page, `${P.SC}/s${i}.jpg`, 1600 + i * 40, 1200, true));
  await P.post(u, 'carousel', files);
  await P.U.goChip(u.page, 3);
  const w = await P.pickOnCard(u);
  if (w) await P.pinch(u, w, 2);
  let d = await P.stored(u.page);
  const v = pans(d).find((p) => p !== '-');
  await u.page.locator('.a-row .pchip.add.rm:visible').first().click({ timeout: 5000 });
  await P.sleep(900);
  d = await P.stored(u.page);
  const spare = (d.data.spare ?? []).find((x) => x.pan);
  const spares = await u.page.locator('.h-thumb.spare:visible').count();
  check('slide removed: the spare keeps the place', !!v && !!spare, `${v} slot list ${pans(d).join(' ')} spares ${spares} ${JSON.stringify(spare?.pan ?? null)}`);
  if (spares) {
    for (let i = 0; i < spares; i++) await u.page.locator('.h-thumb.spare:visible').first().evaluate((e) => e.click()), await P.sleep(900);
    d = await P.stored(u.page);
    check('spare put back: the place comes with it', pans(d).includes(v), pans(d).join(' '));
  }
  await u.close();
}
