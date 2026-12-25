#!/usr/bin/env node
/*
 * Moving words on the six designs, in the engine. Against the dev server:
 *   npx vite --port 5299 ; URL=http://localhost:5299/ node qa/design-engine/words.mjs [design id…]   (SHOTS=<dir>: home | moved of a failed join)
 * The longest post of each design. Every text field per slide, English and Hindi: movable or locked, the box against the ink of the
 * words (design units, 360 wide), and what lies under them. Then every word of the slides between the first and the last is pushed
 * against both joins at one and a half times its size: only its own saved slide may change, that slide saved alone must equal the same
 * part of the strip, and the words must be whole. By finger: word-carousels.mjs.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium, makeChecker, URL_ } from '../drafts-lib.mjs';

const { st, check } = makeChecker();
const rest = process.argv.slice(2);
const dir = new URL('../../src/templates/designs/', import.meta.url);
const ids = rest.length ? rest.map((x) => x.replace(/^d-/, '')) : ['didi-ki-shaadi', 'two-days-udaipur', 'december-kept', 'sea-line', 'her-hands', 'six-yards'];
const json = Object.fromEntries(ids.map((f) => JSON.parse(readFileSync(new URL(`${f}.json`, dir), 'utf8'))).map((d) => [d.id, d]));

/** Page side of `list`, for one design. */
async function measure([id, lang]) {
  const [{ TEMPLATES }, { renderFrame, STILL_TIME, slideView }, P, S, { sampleImg }, { exportImages }, { DEFAULT_TYPE }] = await Promise.all(
    ['templates/index.ts', 'engine/render.ts', 'engine/placed.ts', 'engine/seq.ts', 'engine/samples.ts', 'engine/export.ts', 'engine/typestyle.ts'].map((f) => import(`/src/${f}`)),
  );
  const t = TEMPLATES.find((x) => x.id === id);
  // the longest post: every slide the person can have
  const full = S.seqOfLength(t.seq, t.seq.max);
  const smp = S.samplesOf(t, full);
  const input = {
    template: t, seq: full, text: S.seqText(t, full, lang), accent: t.accents[0], watermark: false,
    type: { ...DEFAULT_TYPE, pack: t.typeDefault ?? 'original' },
    photos: Array.from({ length: Math.max(1, S.seqSlots(t, full)) }, (_, i) => sampleImg(smp[i % smp.length] ?? 'portrait', 'full')),
  };
  await t.ready?.(input.text); // its own letters: until they are in, a word is not drawn
  const pages = S.slidesOf(t, full, input.text);
  const H = slideView(t, 0).h;
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const paint = (inp, i) => {
    const c = canvas(360, H);
    renderFrame(c, inp, STILL_TIME, slideView(t, i));
    return c.getContext('2d').getImageData(0, 0, 360, H).data;
  };
  /** Bounding box of the pixels that differ. */
  const diff = (a, b, w, limit = 24) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
    for (let q = 0; q < a.length; q += 4) {
      if (Math.max(Math.abs(a[q] - b[q]), Math.abs(a[q + 1] - b[q + 1]), Math.abs(a[q + 2] - b[q + 2])) <= limit) continue;
      const x = (q / 4) % w, y = Math.floor(q / 4 / w);
      (n++, (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x + 1)), (y1 = Math.max(y1, y + 1)));
    }
    return n ? { x0, y0, x1, y1, n } : null;
  };
  const rows = [];
  for (let i = 0; i < pages.length; i++) {
    const boxes = P.wordBoxes(input, i);
    const home = paint(input, i);
    for (const p of pages[i]) {
      for (const f of p.slide.fields) {
        const key = p.id ? `${p.id}.${f.key}` : f.key;
        if (!input.text[key]?.trim()) continue;
        const b = boxes.find((x) => x.key === key);
        const ink = diff(home, paint({ ...input, text: { ...input.text, [key]: '' } }, i), 360);
        rows.push({ slide: i, key, text: input.text[key], locked: P.isPlaceLocked(t.id, key), sides: P.hasSides(t, key), box: b && { x: b.x, y: b.y, w: b.w, h: b.h, size: b.size }, ink });
      }
    }
  }
  if (lang !== 'en') return { rows };
  // the joins: each word of the second slide, at one and a half times its size, against the right and the left edge
  const joins = [];
  const bitmap = async (files) => {
    const out = [];
    for (const f of files) {
      const pic = await createImageBitmap(f.blob);
      const g = canvas(pic.width, pic.height).getContext('2d');
      g.drawImage(pic, 0, 0);
      out.push({ w: pic.width, h: pic.height, d: g.getImageData(0, 0, pic.width, pic.height).data });
    }
    return out;
  };
  const strip = (inp) => {
    const c = canvas(pages.length * 360, H);
    renderFrame(c, inp, STILL_TIME);
    return c;
  };
  const home1 = (i) => paint(input, i);
  const canvasOf = (d) => {
    const g = canvas(360, H).getContext('2d');
    g.putImageData(new ImageData(new Uint8ClampedArray(d), 360, H), 0, 0);
    return g.canvas;
  };
  const files = await bitmap(await exportImages(input));
  const stripHome = strip(input).getContext('2d');
  const middle = pages.flatMap((_, i) => (i && i < pages.length - 1 ? P.wordBoxes(input, i).filter((b) => !P.isPlaceLocked(t.id, b.key)).map((b) => ({ i, b })) : []));
  for (const { i: on, b } of middle) {
    for (const [side, x] of [['right', 999], ['left', -999]]) {
      let edit = P.withPlace(input, b.key, P.placeAt(b, x, b.y));
      edit = P.withPlace(input, b.key, P.resized({ ...input, edit }, b.key, b.size * 1.5) ?? edit.place[''][b.key]);
      const moved = { ...input, edit };
      const out = await bitmap(await exportImages(moved));
      const changed = out.flatMap((f, j) => (diff(f.d, files[j].d, f.w, 0) ? [j] : []));
      const s = strip(moved);
      const off = [];
      for (let j = 0; j < pages.length; j++) {
        const [a, was] = [s.getContext('2d'), stripHome].map((g) => g.getImageData(j * 360, 0, 360, H).data);
        if (j !== on && diff(a, was, 360, 2)) off.push(j);
      }
      // the slide saved alone against the same slide cut from the strip, both at 360 wide
      const cut = canvas(360, H).getContext('2d');
      cut.drawImage(s, -on * 360, 0);
      const alone = paint(moved, on);
      const seam = diff(cut.getImageData(0, 0, 360, H).data, alone, 360, 40);
      const now = P.wordBoxes(moved, on).find((q) => q.key === b.key);
      const r = P.placedBox(now ?? b, edit.place[''][b.key]);
      const ink = diff(alone, paint({ ...moved, text: { ...moved.text, [b.key]: '' } }, on), 360);
      const g = canvas(720, H).getContext('2d');
      g.drawImage(canvasOf(home1(on)), 0, 0);
      g.drawImage(canvasOf(alone), 360, 0);
      joins.push({ shot: g.canvas.toDataURL(), on, key: b.key, side, changed, off, seam, box: r, ink });
    }
  }
  return { rows, joins, pages: pages.length };
}

/** Sheets and tape of the slide that lie under a box, the whole-slide grounds left out. */
function under(id, slide, b, pages) {
  // added slides repeat the middle layouts in turn
  const all = json[id].slides;
  const parts = all[!slide ? 0 : slide === pages - 1 ? all.length - 1 : 1 + ((slide - 1) % (all.length - 2))].parts;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  return parts
    .filter((p) => ['sheet', 'tape', 'photo', 'contact', 'strip', 'grid'].includes(p.kind) && p.w * p.h < 360 * 450 * 0.9 && cx > p.x && cx < p.x + p.w && cy > p.y && cy < p.y + p.h)
    .map((p) => p.kind);
}

async function list() {
  const browser = await chromium.launch();
  for (const id of Object.keys(json).filter((x) => !rest.length || rest.includes(x))) {
    for (const lang of ['en', 'hindi']) {
      const page = await browser.newPage();
      page.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 300)));
      await page.goto(`${URL_}qa/harness.html`);
      await page.addScriptTag({ type: 'module', url: '/qa/place-lab.ts' });
      await page.waitForFunction(() => window.qa && window.placeLab, null, { timeout: 120000 });
      await page.evaluate(async () => (await window.qa.init(), await window.qa.loadSamples(), await document.fonts.ready));
      await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load().catch(() => 0))));
      const { rows, joins } = await page.evaluate(measure, [id, lang]);
      let bad = 0;
      for (const r of rows) {
        const state = r.locked ? 'locked' : r.box ? (r.sides ? 'moves' : 'moves, no sides') : 'NO BOX';
        let note = '';
        let ok = r.locked || !!r.box;
        if (r.box && r.ink) {
          const { box: b, ink: k } = r;
          // how far the ink sticks out of the box, and how far the box reaches past the ink, on each side
          const out = [b.x - k.x0, b.y - k.y0, k.x1 - b.x - b.w, k.y1 - b.y - b.h];
          const slack = [k.x0 - b.x, b.x + b.w - k.x1];
          const tall = b.h - (k.y1 - k.y0);
          // font metrics leave room above and below (more in Hindi) and at the sides of large letters: ink outside the box is the fault
          const good = Math.max(...out) <= 4 && Math.max(...slack) <= 4 + b.size * 0.15 && tall <= 4 + b.size * (lang === 'en' ? 0.6 : 0.9);
          ok &&= good || r.locked;
          note = `out ${Math.max(0, ...out).toFixed(1)}, side slack ${Math.max(0, ...slack).toFixed(1)}, tall by ${tall.toFixed(1)} (size ${b.size.toFixed(0)})`;
          const u = under(id, r.slide, b, rows.at(-1).slide + 1);
          if (u.length) note += `, on ${[...new Set(u)].join('+')}`;
        } else if (!r.ink) (note = 'no ink'), (ok = false);
        if (!ok) bad++;
        console.log(`${ok ? '    ' : 'FAIL'} ${id} ${lang} s${r.slide} ${r.key} ${JSON.stringify(r.text)}: ${state}; ${note}`);
      }
      check(`${id} ${lang}: ${rows.length} fields, ${rows.filter((r) => r.locked).length} locked`, !bad, bad ? `${bad} bad` : '');
      if (!joins) {
        await page.close();
        continue;
      }
      let cut = 0;
      for (const j of joins) {
        // (the ink box holds the soft glow too, which may end at the join)
        const inside = j.box.x >= 0 && j.box.x + j.box.w <= 360 && !!j.ink;
        // a few pixels differ by anti-aliasing when the same slide is painted at another place on a canvas
        const good = j.changed.join() === String(j.on) && !j.off.length && (j.seam?.n ?? 0) < 12 && inside;
        if (!good && process.env.SHOTS) writeFileSync(`${process.env.SHOTS}/${id}-${j.key}-${j.side}.png`, Buffer.from(j.shot.split(',')[1], 'base64'));
        if (!good) (cut++, console.log(`FAIL ${id} join ${j.key} ${j.side}: saved slides changed ${j.changed}, strip slides changed ${j.off}, strip against saved ${JSON.stringify(j.seam)}, box ${j.box.x.toFixed(0)}..${(j.box.x + j.box.w).toFixed(0)}, ink ${j.ink?.x0}..${j.ink?.x1}`));
      }
      // A design may have no word between its first and last slide (D-127): nothing to push then.
      const between = json[id].slides.slice(1, -1).some((x) => x.parts.some((p) => p.kind === 'word'));
      check(`${id}: ${joins.length} moves against a join stay on their slide`, !cut && joins.length > 0 === between, cut ? `${cut} bad` : '');
      await page.close();
    }
  }
  await browser.close();
}

await list();
console.log(st.bad ? `${st.bad} FAILED` : 'all ok');
process.exit(st.bad ? 1 : 0);
