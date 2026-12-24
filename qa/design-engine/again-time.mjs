#!/usr/bin/env node
/* node qa/design-engine/again-time.mjs: how long one press of "Arrange again" takes, 7 and 20 real photos, every design without a person's own words, pressed until the end, in the worker. */
import { finderFiles, openShow } from './page.mjs';
const { page, close } = await openShow();
try {
  await finderFiles(page);
  for (const m of [7, 20]) console.log(await page.evaluate(async (n) => {
    const { arrangeAgain, chooseDesigns } = await import('/src/engine/design/choose.ts');
    const { loadFiles } = await import('/src/engine/photo.ts');
    const { FACES } = await import('/qa/design-engine/faces.ts');
    const photos = await loadFiles(await Promise.all(FACES.slice(0, n).map(async (f) => new File([await (await fetch(`/qa/design-engine/faces/${f.id}.jpg`)).blob()], 'p.jpg', { type: 'image/jpeg' }))));
    const all = await chooseDesigns(photos).list;
    const took = [];
    const said = [];
    for (const c of all) {
      const shown = [c.order];
      for (let k = 1, now = c.order; ;) {
        const t0 = performance.now();
        const got = await arrangeAgain(c.design, c.seq, photos, [], now, shown, k).done;
        took.push({ ms: Math.round(performance.now() - t0), id: c.design.id, k, got: got.k ?? got });
        if (typeof got === 'string') break;
        shown.push((now = got.order));
        k = got.k;
      }
      said.push(`${c.design.id} ${shown.length - 1}/${n - 1}`);
    }
    const good = took.filter((t) => typeof t.got === 'number').sort((a, b) => a.ms - b.ms);
    const last = took.filter((t) => typeof t.got === 'string').sort((a, b) => a.ms - b.ms);
    const mid = (l) => l[l.length >> 1]?.ms;
    return `${n} photos: ${good.length} presses that show one: usual ${mid(good)} ms, slowest ${JSON.stringify(good.at(-1))}; ${last.length} that find none: usual ${mid(last)} ms, slowest ${JSON.stringify(last.at(-1))}\n  accepted: ${said.join(', ')}`;
  }, m));
} finally { await close(); }
