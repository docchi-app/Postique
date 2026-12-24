#!/usr/bin/env node
/* node qa/design-engine/choose.mjs [slowdown=6] [photos=7]: 10 photos, then fewer, picked to an answer, in the test page: milliseconds, the longest the page stood still, and that stopping and the page's own fallback work. */
import { fileURLToPath } from 'node:url';
import { openShow } from './page.mjs';
const rate = +(process.argv[2] ?? 6);
const many = +(process.argv[3] ?? 7);
const { page, close } = await openShow();
// The face finder's own files, which the site takes from a CDN.
await page.route('https://cdn.jsdelivr.net/npm/@mediapipe/**', (r) => r.fulfill({ path: fileURLToPath(new URL(`../../node_modules/@mediapipe/tasks-vision/wasm/${r.request().url().split('/').pop()}`, import.meta.url)), headers: { 'access-control-allow-origin': '*' } }));
try {
  const cdp = await page.context().newCDPSession(page);
  const spin = () => page.evaluate(async () => {
    const loop = 'let t=performance.now(),x=0;for(let i=0;i<2e8;i++)x+=i%7;';
    const there = await new Promise((r) => { new Worker(URL.createObjectURL(new Blob([`${loop}postMessage(performance.now()-t+x*0)`]))).onmessage = (e) => r(e.data); });
    return { page: new Function(`${loop}return performance.now()-t+x*0`)(), worker: there };
  });
  const a = await spin();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  const b = await spin();
  console.log(`slowdown reached: page ${(b.page / a.page).toFixed(1)}x, a worker ${(b.worker / a.worker).toFixed(1)}x`);
  console.log(await page.evaluate(async () => {
    // Slowed down, the browser takes this for a 3G line, and the app then leaves the finder out.
    Object.defineProperty(navigator, 'connection', { value: undefined });
    const { chooseDesigns } = await import('/src/engine/design/choose.ts');
    const { loadFiles } = await import('/src/engine/photo.ts');
    const { DESIGNS } = await import('/src/templates/designs/index.ts');
    const { FACES } = await import('/qa/design-engine/faces.ts');
    const files = await Promise.all(FACES.slice(0, 10).map(async (f) => new File([await (await fetch(`/qa/design-engine/faces/${f.id}.jpg`)).blob()], 'p.jpg', { type: 'image/jpeg' })));
    const out = [];
    let [still, was, on] = [0, performance.now(), true];
    const beat = () => { const now = performance.now(); still = Math.max(still, now - was); was = now; if (on) requestAnimationFrame(beat); };
    requestAnimationFrame(beat);
    const names = (l) => l.map((c) => `${c.design.id}:${c.order}`).join();
    const t0 = performance.now();
    const photos = await loadFiles(files);
    const opened = performance.now() - t0;
    const openStill = still;
    still = 0;
    const go = async (label, list, few) => { still = 0; const c = chooseDesigns(photos, list, few); const all = await c.list; out.push(`${label}: read+faces ${c.took.read | 0}, rank ${c.took.rank | 0}, worker ${c.took.worker}, page still ${still | 0}, designs ${all.length}, faces in ${photos.filter((p) => p.info.faces.length).length}/${photos.length}`); return names(all); };
    out.push(`opening ${opened | 0}, page still ${openStill | 0}`);
    const first = await go('first, 14 designs, best 4', DESIGNS, 4);
    await go('14, judged only', DESIGNS, 0);
    const full = await go('14, all arranged', DESIGNS, 99);
    await go('60, best 4', Array.from({ length: 60 }, (_, i) => DESIGNS[i % 14]), 4);
    out.push(`best 4 gives the same first design as all arranged: ${first.split(':')[0] === full.split(':')[0]}`);
    const c = chooseDesigns(photos, DESIGNS, 99);
    setTimeout(() => c.cancel(), 300);
    const t = performance.now();
    out.push(`stopped: ${(await c.list).length} designs, next ${await c.next()}, after ${(performance.now() - t) | 0}`);
    const n = chooseDesigns(photos, DESIGNS, 4);
    const [one, two] = [await n.next(), await n.next()];
    out.push(`next: ${one.design.id}, ${two.design.id}`);
    on = false;
    return out.join('\n');
  }));
  // Cold, as a person meets it: a fresh page for each number of designs arranged. The page is slowed, the workers are not, so for a phone their part is only an estimate.
  for (const few of [4, 8, 10, 14]) {
    await page.reload();
    await page.waitForFunction(() => window.api);
    const got = await page.evaluate(async ([few, many]) => {
      Object.defineProperty(navigator, 'connection', { value: undefined });
      const { chooseDesigns } = await import('/src/engine/design/choose.ts');
      const { loadFiles } = await import('/src/engine/photo.ts');
      const { DESIGNS } = await import('/src/templates/designs/index.ts');
      const { FACES } = await import('/qa/design-engine/faces.ts');
      const files = await Promise.all(FACES.slice(0, many).map(async (f) => new File([await (await fetch(`/qa/design-engine/faces/${f.id}.jpg`)).blob()], 'p.jpg', { type: 'image/jpeg' })));
      const t = performance.now();
      const photos = await loadFiles(files);
      const open = performance.now() - t;
      const c = chooseDesigns(photos, DESIGNS, few);
      await c.list;
      const again = chooseDesigns(photos, DESIGNS, few);
      await again.list;
      return { open, read: c.took.read, rank: c.took.rank, warm: again.took.rank, faces: photos.filter((p) => p.info.faces.length).length };
    }, [few, many]);
    console.log(`${many} photos, best ${few}, cold: opening ${got.open | 0}, reading + faces ${got.read | 0} (faces in ${got.faces}), ranking ${got.rank | 0} (warm ${got.warm | 0}); a phone, ESTIMATE x4 to x6: ranking ${((got.rank * 4) / 1000).toFixed(1)} to ${((got.rank * 6) / 1000).toFixed(1)} s`);
  }
  // A fresh page whose module worker cannot start.
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.route('**/choose.worker.ts*', (r) => r.abort());
  await page.reload();
  await page.waitForFunction(() => window.api);
  console.log(await page.evaluate(async () => {
    const { chooseDesigns } = await import('/src/engine/design/choose.ts');
    const { DESIGNS } = await import('/src/templates/designs/index.ts');
    const { loadFiles } = await import('/src/engine/photo.ts');
    const f = new File([await (await fetch(`/qa/design-engine/faces/${(await import('/qa/design-engine/faces.ts')).FACES[0].id}.jpg`)).blob()], 'p.jpg', { type: 'image/jpeg' });
    const c = chooseDesigns(await loadFiles([f, f, f, f, f, f]), DESIGNS);
    return `no worker: ${(await c.list).length} designs, worker ${c.took.worker}`;
  }));
} finally {
  await close();
}
