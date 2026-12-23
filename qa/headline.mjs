/* Creator: the name typed into New in / Restock reaches the share caption's facts. Needs a vite dev server (URL, default :5173). */
import { openPage } from './creator-lib.mjs';
const { browser, page, errors } = await openPage();
await page.goto(process.env.URL || 'http://127.0.0.1:5173');
await page.waitForSelector('.grid .card');
const got = await page.evaluate(async () => {
  const { kitStore } = await import('/src/creator/kitStore.ts');
  const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
  await kitStore.put({ ...NEUTRAL_KIT, name: 'Shop', priceLists: [{ id: 'a', title: 'Menu', items: [{ name: 'Cookies', price: '₹480' }] }] });
  const { createCreatorDraft } = await import('/src/creator/draft.ts');
  const { factsOf, loadDraft } = await import('/src/creator/share/render.ts');
  const out = {};
  for (const [job, key] of [['cr-newin', 'b1.name'], ['cr-restock', 'b1.name'], ['cr-reel', 'name']]) {
    const c = document.createElement('canvas');
    c.width = c.height = 800;
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg'));
    const id = await createCreatorDraft({ job, fmt: job === 'cr-reel' ? 'reel916' : 'feed45', photos: [{ blob, ow: 800, oh: 800 }] });
    const d = await loadDraft(id);
    out[job] = factsOf({ ...d, text: { ...d.text, [key]: 'Cookies' } }).item?.name ?? '';
  }
  return out;
});
await browser.close();
let bad = errors.length;
for (const [job, v] of Object.entries(got)) {
  console.log((v === 'Cookies' ? 'ok   ' : 'FAIL ') + job + ' typed name in the caption facts');
  if (v !== 'Cookies') bad++;
}
process.exit(bad ? 1 : 0);
