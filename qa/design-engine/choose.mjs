#!/usr/bin/env node
/* node qa/design-engine/choose.mjs [slowdown=6] [photos=7]: 10 photos, then fewer, picked to an answer, in the test page: milliseconds, the longest the page stood still, and that stopping and the page's own fallback work. */
import { finderFiles, openShow } from './page.mjs';
const rate = +(process.argv[2] ?? 6);
const many = +(process.argv[3] ?? 7);
const { page, close } = await openShow();
await finderFiles(page);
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
  // As a person meets it, a fresh page each: `pick`, how long they are in the picker after prepare() (null: not prepared); `slow`, ms the finder takes longer for each photo; `hold`, ms the ranking starts late, so that late faces come in before the post is shown. At full speed and with the page slowed; the workers are never slowed.
  for (const [speed, pick, slow, hold = 0] of [[1, null, 0], [1, 1000, 0], [1, 4000, 0], [rate, null, 0], [rate, 1000, 0], [rate, 4000, 0], [1, 4000, 900], [1, 4000, 5000], [1, 4000, 900, 1500]]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await page.reload();
    await page.waitForFunction(() => window.api);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: speed });
    const got = await page.evaluate(async ([pick, slow, many, hold]) => {
      Object.defineProperty(navigator, 'connection', { value: undefined });
      if (slow) { const W = window.Worker; window.Worker = class extends W { constructor(u, o) { super(u, o); if (String(u).includes('face-worker')) { const post = this.postMessage.bind(this); let q = Promise.resolve(); this.postMessage = (m, t) => { if (!m.id) return post(m, t); q = q.then(() => new Promise((r) => setTimeout(r, slow))).then(() => post(m, t)); }; } } }; }
      if (hold) { const W = window.Worker; window.Worker = class extends W { postMessage(m, t) { if (m.ids) setTimeout(() => super.postMessage(m, t), hold); else super.postMessage(m, t); } }; }
      const { chooseDesigns, prepare, readAhead } = await import('/src/engine/design/choose.ts');
      const { loadFiles } = await import('/src/engine/photo.ts');
      const { DESIGNS } = await import('/src/templates/designs/index.ts');
      const { FACES } = await import('/qa/design-engine/faces.ts');
      const files = await Promise.all(FACES.slice(0, many).map(async (f) => new File([await (await fetch(`/qa/design-engine/faces/${f.id}.jpg`)).blob()], 'p.jpg', { type: 'image/jpeg' })));
      let tap = 0;
      if (pick !== null) { const t = performance.now(); prepare(); prepare(); tap = performance.now() - t; await new Promise((r) => setTimeout(r, pick)); }
      const t = performance.now();
      const photos = await loadFiles(files, undefined, undefined, pick === null ? undefined : (p) => void readAhead(p));
      const open = performance.now() - t;
      const c = chooseDesigns(photos, DESIGNS);
      const one = await c.first;
      const seen = performance.now() - t;
      const crops = () => JSON.stringify(photos.map((p) => p.info.faces.length));
      const at = crops();
      const all = await c.list;
      if (slow) await new Promise((r) => setTimeout(r, 4000));
      return { tap, open, read: c.took.read, seen, all: open + c.took.read + c.took.rank, late: c.took.late, again: c.took.again, first: one.design.id, kept: all[0] === one && (await c.next()) === one && at === crops(), faces: photos.filter((p) => p.info.faces.length).length };
    }, [pick, slow, many, hold]);
    console.log(`page ${speed}x, ${pick === null ? 'not prepared' : `${pick} ms in the picker`}${slow ? `, finder ${slow} ms late a photo` : ''}${hold ? `, ranking held back ${hold} ms` : ''}: opening ${got.open | 0}, reading ${got.read | 0} more, FIRST POST ${got.seen | 0}, all ranked ${got.all | 0} | tap ${got.tap.toFixed(1)}, ${got.first}, faces in ${got.faces}, judged without ${got.late}, begun again ${got.again}, nothing moved after ${got.kept}`);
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
