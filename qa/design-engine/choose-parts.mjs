#!/usr/bin/env node
/* node qa/design-engine/choose-parts.mjs [photos=7]: where the time goes when designs are chosen, part by part, at full speed, each part on its own. */
import { finderFiles, openShow } from './page.mjs';
const many = +(process.argv[2] ?? 7);
const { page, close } = await openShow();
await finderFiles(page);
try {
  console.log(await page.evaluate(async (many) => {
    const ms = (v) => `${Math.round(v)} ms`;
    const out = [];
    const say = (what, v) => out.push(`${what.padEnd(48)} ${v}`);
    const { FACES } = await import('/qa/design-engine/faces.ts');
    const { loadFiles } = await import('/src/engine/photo.ts');
    const { resize } = await import('/src/engine/resize.ts');
    const { readPhoto } = await import('/src/engine/design/read.ts');
    const { compileLive } = await import('/src/engine/design/register.ts');
    const { LIVE } = await import('/src/templates/designs/index.ts');
    const { rankOne, inOrder } = await import('/src/engine/design/rank.ts');
    const files = await Promise.all(FACES.slice(0, many).map(async (f) => new File([await (await fetch(`/qa/design-engine/faces/${f.id}.jpg`)).blob()], 'p.jpg', { type: 'image/jpeg' })));
    let t = performance.now();
    const lap = () => { const now = performance.now(); const v = now - t; t = now; return v; };
    // The finder, asked straight.
    const w = new Worker('/vendor/mediapipe/face-worker.js');
    const ask = (bitmap) => new Promise((r) => { w.onmessage = (e) => r(e.data); w.postMessage({ id: 1, bitmap }, [bitmap]); });
    { const c = document.createElement('canvas'); c.width = c.height = 16; c.getContext('2d'); lap(); const r = await ask(await createImageBitmap(c)); say('finder: worker, runtime, model, first run (blank)', ms(lap()) + (r.error ? ` ${r.error}` : '')); await ask(await createImageBitmap(c)); say('finder: a second blank', ms(lap())); }
    const photos = await loadFiles(files);
    say(`opening ${many} photos`, ms(lap()));
    const each = [];
    for (const p of photos) { const s = resize(p.el, p.w, p.h, 1024); lap(); await ask(await createImageBitmap(s.el)); each.push(lap()); }
    say('finder, a photo', `${each.map((v) => Math.round(v)).join(' ')} = ${ms(each.reduce((a, b) => a + b))}`);
    w.terminate();
    lap();
    const shots = [];
    for (const img of photos) shots.push({ img, r: await readPhoto(img, 20000) });
    say('readPhoto one by one, with its own finder start', ms(lap()));
    lap();
    for (const img of photos) await readPhoto(img);
    say('readPhoto, faces known: the page\'s own part', ms(lap()));
    const worker = new Worker('/src/engine/design/choose.worker.ts?worker_file&type=module', { type: 'module' });
    lap();
    await new Promise((r) => { worker.onmessage = r; });
    say('ranking worker: start and module load (dev server)', ms(lap()));
    worker.terminate();
    lap();
    const list = compileLive(LIVE);
    say(`compiling ${list.length} designs`, ms(lap()));
    const own = list.map((d) => { lap(); const r = rankOne(d, shots, true); return { d, r, own: lap() }; });
    const sum = (k) => own.reduce((a, b) => a + (b[k] ?? 0), 0);
    const best = new Set(inOrder(own.map((o) => o.r)).slice(0, 8).map((r) => r.tpl.id));
    for (const o of own) { lap(); o.made = rankOne(o.d, shots); o.arr = lap(); }
    say('own order, 14 designs', ms(sum('own')));
    say('arranging, 14 designs', ms(sum('arr')));
    say('arranging, the best 8 with a fault', ms(own.reduce((a, o) => a + (best.has(o.d.id) && o.r.made.was.length ? o.arr : 0), 0)));
    for (const o of own) say(`  ${o.d.id}`, `own ${Math.round(o.own)}, arranging ${Math.round(o.arr)}, score ${o.r?.score.map((v) => +v.toFixed(2))} -> ${o.made?.score.map((v) => +v.toFixed(2))}`);
    return out.join('\n');
  }, many));
} finally {
  await close();
}
