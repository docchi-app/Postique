/*
 * Do saved drafts look the same? A hash of every live multi-slide d-* design with middle slides added, removed and turned round,
 * with its own samples and with plain photos the face finder has read. Run per tree, then compare the two files:
 *   node drafts.mjs <tree> out.json      (each tree with its own npm ci)
 */
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const { openShow } = await import(pathToFileURL(resolve(process.argv[2], 'qa/design-engine/page.mjs')).href);
const { page, close } = await openShow();
await page.evaluate(async () => {
  const S = await import('/src/engine/seq.ts'), R = await import('/src/engine/render.ts'), SA = await import('/src/engine/samples.ts'), F = await import('/src/engine/focus.ts'), TY = await import('/src/engine/typestyle.ts'), { DESIGNS } = await import('/src/templates/designs/index.ts');
  const list = DESIGNS.filter((t) => t.seq.max > 1);
  window.names = list.map((t) => t.id);
  async function plain(id, i) {
    const src = SA.sampleImg(id, 'full'), [w, h] = i % 2 ? [1200, 900] : [900, 1200], c = document.createElement('canvas');
    [c.width, c.height] = [w, h];
    const s = Math.max(w / src.w, h / src.h);
    c.getContext('2d', { willReadFrequently: true }).drawImage(src.el, (w - src.w * s) / 2, 0, src.w * s, src.h * s);
    const p = { el: c, w, h, info: { ow: w, oh: h, state: 'pending', refine: 'idle', kind: 'none', faces: [], focus: null } };
    await F.analyse(p.info, p); F.refineFaces(p.info, p);
    for (let k = 0; k < 200 && p.info.refine === 'queued'; k++) await new Promise((r) => setTimeout(r, 50));
    if (!['done', 'none'].includes(p.info.refine)) throw new Error('no answer from the face finder');
    return p;
  }
  window.run = async (id) => {
    const t = list.find((x) => x.id === id), D = S.defaultSeq(t.seq), out = {}, pool = new Map();
    const seqs = new Map(); const add = (q) => q.length && seqs.set(q.map((s) => s.v).join(), q);
    for (let k = 1; k <= t.seq.max; k++) add(S.seqOfLength(t.seq, k));
    D.forEach((s, i) => { add([s]); add(D.filter((_, j) => j !== i)); });
    add([...D].reverse());
    let faces = 0;
    for (const [name, seq] of seqs) for (const kind of ['own', 'plain']) {
      const ids = S.samplesOf(t, seq); await Promise.all(ids.map((s) => SA.loadSample(s, 'full', true)));
      const photos = [];
      for (const [i, s] of ids.entries()) {
        if (kind === 'own') { photos.push(SA.sampleImg(s, 'full')); continue; }
        const key = s + (i % 2); if (!pool.has(key)) { pool.set(key, await plain(s, i)); faces += pool.get(key).info.faces.length; }
        photos.push({ ...pool.get(key) });
      }
      const c = document.createElement('canvas'); [c.width, c.height] = [360 * S.seqPages(t.seq, seq), 450];
      const input = { template: t, photos, text: S.seqText(t, seq, 'en'), accent: t.accents[0], watermark: false, type: TY.DEFAULT_TYPE, seq };
      R.renderFrame(c, input, 9); await document.fonts.ready; R.renderFrame(c, input, 9);
      const sum = await crypto.subtle.digest('SHA-256', c.getContext('2d').getImageData(0, 0, c.width, c.height).data);
      out[`${id} ${kind} ${name}`] = [...new Uint8Array(sum)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return { out, faces };
  };
});
const all = {}; let faces = 0;
for (const id of await page.evaluate(() => window.names)) { const r = await page.evaluate((i) => window.run(i), id); Object.assign(all, r.out); faces += r.faces; }
writeFileSync(process.argv[3], JSON.stringify(all, null, 1));
console.log(`${Object.keys(all).length} drawings, ${faces} faces found`);
await close(); process.exit(0);
