/*
 * Designs side by side, live or waiting, on the same photos: node pairs.mjs out.jpg width id:slides:photos ...
 * photos: own | plain (phone photos cut from the samples) | a comma list of samples, "!" first = the finder found no face in them, "^" first = upright.
 */
import { writeFileSync } from 'node:fs';
const { openShow } = await import(new URL('../../../../qa/design-engine/page.mjs', import.meta.url).href);
const { page, close } = await openShow();
const [file, width, ...jobs] = process.argv.slice(2);
const u = await page.evaluate(async ([jobs, W]) => {
  const S = await import('/src/engine/seq.ts'), R = await import('/src/engine/render.ts'), SA = await import('/src/engine/samples.ts'), F = await import('/src/engine/focus.ts'), TY = await import('/src/engine/typestyle.ts'), { TEMPLATES } = await import('/src/templates/index.ts'), { WAITING } = await import('/src/templates/designs/index.ts'), { compileLive } = await import('/src/engine/design/register.ts');
  const all = [...TEMPLATES, ...compileLive(WAITING)], pool = new Map();
  async function photo(id, i, way) {
    const wide = !way.includes('^') && i % 2, key = [id, wide, way].join();
    if (pool.has(key)) return { ...pool.get(key) };
    await SA.loadSample(id, 'full', true);
    const src = SA.sampleImg(id, 'full'), [w, h] = wide ? [1200, 900] : [900, 1200], c = document.createElement('canvas'), f = SA.SAMPLES[id].focus;
    [c.width, c.height] = [w, h];
    const s = Math.max(w / src.w, h / src.h) * 1.04, at = (room, k) => -Math.max(0, Math.min(room, room * k + ((i % 3) - 1) * 40));
    c.getContext('2d', { willReadFrequently: true }).drawImage(src.el, at(src.w * s - w, f.x), src.h > src.w && w > h ? 0 : at(src.h * s - h, f.y), src.w * s, src.h * s);
    const p = { el: c, w, h, info: { ow: w, oh: h, state: 'pending', refine: 'idle', kind: 'none', faces: [], focus: null } };
    await F.analyse(p.info, p); F.refineFaces(p.info, p);
    for (let k = 0; k < 200 && p.info.refine === 'queued'; k++) await new Promise((r) => setTimeout(r, 50));
    if (way.includes('!')) Object.assign(p.info, { faces: [], maybe: [], kind: 'none', focus: null });
    pool.set(key, p);
    return { ...p };
  }
  const rows = [];
  for (const job of jobs) {
    const [id, n, kind] = job.split(':'), t = all.find((x) => x.id === id);
    const extra = t.seq.head.length + t.seq.tail.length, seq = n === '0' ? S.defaultSeq(t.seq) : S.seqOfLength(t.seq, Math.max(t.seq.min, n - extra)), ids = S.samplesOf(t, seq);
    await Promise.all(ids.map((s) => SA.loadSample(s, 'full', true)));
    const way = /^[!^]*/.exec(kind)[0], given = kind === 'plain' ? ids : kind.slice(way.length).split(','), photos = [];
    for (let i = 0; i < ids.length; i++) photos.push(kind === 'own' ? SA.sampleImg(ids[i], 'full') : await photo(given[i % given.length], i, way));
    const c = document.createElement('canvas'), text = S.seqText(t, seq, 'en'), pages = S.seqPages(t.seq, seq); [c.width, c.height] = [720 * pages, 900];
    await t.ready?.(text);
    const input = { template: t, photos, text, accent: t.accents[0], watermark: false, type: TY.DEFAULT_TYPE, seq };
    R.renderFrame(c, input, 9); await document.fonts.ready; R.renderFrame(c, input, 9);
    rows.push({ c, pages, job });
  }
  const H = W * 1.25, o = document.createElement('canvas'), g = o.getContext('2d'); [o.width, o.height] = [Math.max(...rows.map((r) => r.pages)) * W, rows.length * (H + 18)];
  g.fillStyle = '#222'; g.fillRect(0, 0, o.width, o.height); g.font = '13px sans-serif'; g.imageSmoothingQuality = 'high';
  rows.forEach((r, i) => { g.fillStyle = '#ff0'; g.fillText(r.job, 4, i * (H + 18) + 13); g.drawImage(r.c, 0, i * (H + 18) + 18, r.pages * W, H); g.fillStyle = '#f0f'; for (let k = 1; k < r.pages; k++) g.fillRect(k * W, i * (H + 18) + 18, 1, 8); });
  return o.toDataURL('image/jpeg', 0.85);
}, [jobs, +width]);
writeFileSync(file, Buffer.from(u.split(',')[1], 'base64'));
await close(); process.exit(0);
