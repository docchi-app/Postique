#!/usr/bin/env node
/* The fogged glass (t-fog.json): node qa/design-engine/fog/fog.mjs [--sheet]
 * 1. The fog lies exactly on the sharp photo: the photo as drawn, blurred here, against the fog layer moved 0 to 3 units each way. Best at 0, on the strip and alone, with and without a face.
 * 2. A slide drawn alone at 1080 × 1350 is the strip's at 3, 5 and 8 slides, to no more than the rounding there is without fog.
 * 3. One bad example for each check on the field: the message, and no other.
 * --sheet: writes t-fog-sheet.jpg. */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const design = JSON.parse(readFileSync(new URL('./t-fog.json', import.meta.url), 'utf8'));
const server = await createServer({ root: fileURLToPath(new URL('../../../', import.meta.url)), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
let bad = 0;
const say = (ok, ...l) => {
  if (!ok) bad++;
  console.log(ok ? 'ok   ' : 'WRONG', ...l);
};
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 30000 });
  await page.evaluate(() => window.api.fonts());

  const crops = await page.evaluate(async (d) => {
    const { draw } = await import('/qa/design-engine/show.ts');
    const { compileDesign } = await import('/src/engine/design/compile.ts');
    const { renderSlide } = await import('/src/engine/design/slide.ts');
    const { sampleImg, loadSample } = await import('/src/engine/samples.ts');
    // No bar, no breath (k 0), nothing wiped: only the blurred photo is left. And the same without fog.
    const make = (fog) => {
      const e = structuredClone(d);
      delete e.join;
      for (const s of e.slides) for (const p of s.parts) fog ? (p.fog = { k: 0 }) : delete p.fog;
      return compileDesign(e);
    };
    await Promise.all(d.samples.map((s) => loadSample(s, 'full', true)));
    const photos = (face) => d.samples.map((s, i) => {
      const img = { ...sampleImg(s, 'full') };
      // Not where the face is: far to one side and low, so the crop has to move.
      return face ? { ...img, info: { ow: img.w, oh: img.h, state: 'done', big: 'done', faces: [{ x: i % 2 ? 0.05 : 0.72, y: 0.5, w: 0.2, h: 0.2 * (img.w / img.h), score: 0.9 }] } } : img;
    });
    const slide = document.createElement('canvas');
    const px = async (fog, face, i, alone) => {
      const { c, input } = await draw(make(fog), 'en', 1, undefined, photos(face));
      [slide.width, slide.height] = [360, 450];
      if (alone) renderSlide(slide, input, i);
      else slide.getContext('2d').drawImage(c, -i * 360, 0);
      return structuredClone(slide.getContext('2d').getImageData(0, 0, 360, 450));
    };
    const rows = [];
    const plain = {};
    for (const face of [false, true]) for (const alone of [false, true]) for (let i = 0; i < d.slides.length; i++) {
      const [sharp, fog] = [await px(false, face, i, alone), await px(true, face, i, alone)];
      const blur = (data, r) => {
        const [src, c] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: 360, height: 450 }));
        src.getContext('2d').putImageData(data, 0, 0);
        const g = c.getContext('2d');
        g.filter = `blur(${r}px)`;
        g.drawImage(src, 0, 0);
        return g.getImageData(0, 0, 360, 450).data;
      };
      // Both 4 softer, which takes out the fog's fine drops: 9 and 4 together are 9.85.
      const [soft, mist] = [blur(sharp, Math.hypot(9, 4)), blur(fog, 4)];
      // The fine drops, measured (a line fitted through soft against mist, 40 slides: 0.964 to 0.978, and 1.7 to 4.7): they take 2.4% towards 83 of 255.
      // Inside only: past the slide's edge the two blurs see different things.
      const apart = (dx, dy) => {
        let sum = 0, n = 0;
        for (let y = 34; y < 416; y += 3) for (let x = 34; x < 326; x += 3) for (let k = 0; k < 3; k++, n++) sum += (soft[(y * 360 + x) * 4 + k] * 0.976 + 2 - mist[((y + dy) * 360 + x + dx) * 4 + k]) ** 2;
        return Math.sqrt(sum / n);
      };
      let best = [9e9, 0, 0];
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) { const v = apart(dx, dy); if (v < best[0]) best = [v, dx, dy]; }
      const key = `${i} ${alone}`;
      let moved = 0;
      if (!face) plain[key] = sharp.data;
      else for (let q = 0; q < sharp.data.length; q += 4) if (Math.abs(sharp.data[q] - plain[key][q]) > 12) moved++;
      rows.push({ face, alone, i, at: best.slice(1), off: +best[0].toFixed(2), moved: Math.round(moved / 1620) });
    }
    return rows;
  }, design);
  for (const face of [false, true]) for (const alone of [false, true]) {
    const r = crops.filter((c) => c.face === face && c.alone === alone);
    say(r.every((c) => !c.at[0] && !c.at[1] && c.off < 3), `crop, ${face ? 'a face known' : 'no face'}, ${alone ? 'slide alone' : 'strip'}: best shift ${r.map((c) => c.at.join(','))}; difference of 255 ${r.map((c) => c.off).join(' ')}${face ? `; photo moved by the face, % of pixels ${r.map((c) => c.moved).join(' ')}` : ''}`);
  }
  say(crops.some((c) => c.face && c.moved > 10), 'the face moved at least one crop, so the check means something');

  const lone = (design) => page.evaluate(async (d) => {
    const { draw } = await import('/qa/design-engine/show.ts');
    const { compileDesign } = await import('/src/engine/design/compile.ts');
    const { renderSlide } = await import('/src/engine/design/slide.ts');
    const { seqOfLength } = await import('/src/engine/seq.ts');
    const t = compileDesign(d);
    const out = [];
    for (const n of [3, 5, 8]) {
      const { c, n: pages, input } = await draw(t, 'en', 3, seqOfLength(t.seq, n - 2));
      const one = document.createElement('canvas');
      [one.width, one.height] = [1080, 1350];
      const row = [];
      for (let i = 0; i < pages; i++) {
        renderSlide(one, input, i);
        const [A, B] = [one.getContext('2d'), c.getContext('2d')].map((g, k) => new Uint32Array(g.getImageData(k * i * 1080, 0, 1080, 1350).data.buffer));
        let m = 0;
        for (let q = 0; q < A.length; q++) if (A[q] !== B[q]) for (let k = 0; k < 32; k += 8) m = Math.max(m, Math.abs(((A[q] >>> k) & 255) - ((B[q] >>> k) & 255)));
        row.push(m);
      }
      out.push([n, pages, row]);
    }
    return out;
  }, design);
  const bare = structuredClone(design);
  for (const sl of bare.slides) delete sl.parts[0].fog;
  const [alone, without] = [await lone(design), await lone(bare)];
  alone.forEach(([n, pages, row], i) => say(pages === n && row.every((v) => v <= Math.max(...without[i][2])), `alone = strip at ${n} slides, largest difference of 255: ${row.join(' ')} (the same without fog: ${without[i][2].join(' ')})`));

  const { validateDesign } = await server.ssrLoadModule('/src/engine/design/validate.ts');
  const good = validateDesign(design);
  say(!good.length, 'the sample has no faults', good.join(' | '));
  const BAD = [
    ['fog is a list', /must be a \{/, (p) => (p.fog = [])],
    ['frame', /needs the frame/, (p) => (p.frame = 'print')],
    ['blur too', /already blurs/, (p) => (p.blur = true)],
    ['unknown field', /"fog.colour" is not a field/, (p) => (p.fog.colour = '#fff')],
    ['colour', /"fog.col" must be/, (p) => (p.fog.col = 'grey')],
    ['strength', /"fog.k" must be/, (p) => (p.fog.k = 1.4)],
    ['clear', /"fog.clear" must be a list/, (p) => (p.fog.clear = {})],
    ['no shape', /must be a stroke/, (p) => p.fog.clear.push({ box: [0, 0] })],
    ['mixed shape', /"r" does not belong to points/, (p) => (p.fog.clear[0].r = 5)],
    ['one point', /2 or more places/, (p) => (p.fog.clear[0].points = [[10, 10]])],
    ['width', /"width" must be/, (p) => (p.fog.clear[0].width = 0)],
    ['circle', /its middle/, (p) => p.fog.clear.push({ circle: 180, r: 20 })],
    ['radius', /"r" must be/, (p) => p.fog.clear.push({ circle: [180, 60], r: 900 })],
    ['circle over a join', /circle reaches over the left join/, (p) => p.fog.clear.push({ circle: [10, 60], r: 20 })],
    ['slanted at a join', /must cross the left join level/, (p) => (p.fog.clear[1].points[0][1] = 330)],
    ['curved just inside a join', /must cross the left join level/, (p) => p.fog.clear[1].points.splice(1, 1, [60, 350], [10, 300])],
    ['other height', /at height 330/, (p) => (p.fog.clear[1].points = p.fog.clear[1].points.map(([x, y]) => [x, y - 20]))],
    ['other width', /60 wide/, (p) => (p.fog.clear[1].width = 60)],
    ['stops at a join', /needs a stroke over its/, (p) => p.fog.clear.splice(1, 1)],
  ];
  for (const [name, own, spoil] of BAD) {
    const e = structuredClone(design);
    spoil(e.slides[1].parts[0]);
    const l = validateDesign(e);
    say(l.length && l.every((m) => own.test(m)), `bad: ${name} →`, l.join(' | ') || 'passed');
  }

  if (process.argv.includes('--sheet')) {
    const url = await page.evaluate(async (d) => {
      const { draw } = await import('/qa/design-engine/show.ts');
      const { compileDesign } = await import('/src/engine/design/compile.ts');
      const { seqOfLength } = await import('/src/engine/seq.ts');
      const t = compileDesign(d);
      const [five, three] = [(await draw(t, 'en', 3)).c, (await draw(t, 'en', 3, seqOfLength(t.seq, 1))).c];
      const out = document.createElement('canvas');
      [out.width, out.height] = [1800, 1680];
      const g = out.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 1800, 1680);
      g.fillStyle = '#222';
      g.font = '18px sans-serif';
      const put = (label, x, y, c, ...r) => (g.fillText(label, x, y - 8), g.drawImage(c, ...r));
      put('5 slides', 0, 26, five, 0, 26, 1800, 450);
      put('3 slides', 0, 516, three, 0, 516, 1080, 450);
      put('slide 2 at 1.6x', 1100, 516, five, 1080, 0, 1080, 1350, 1100, 516, 560, 700);
      // 2x: one unit is two pixels of a 1x slide; cut from the saved size (3x).
      put('a wiped edge, 2x', 0, 1006, five, 1320, 160, 780, 960, 0, 1006, 520, 640);
      put('a join (2 | 3), 2x', 550, 1006, five, 1770, 700, 780, 640, 550, 1006, 520, 427);
      return out.toDataURL('image/jpeg', 0.92);
    }, design);
    writeFileSync(new URL('./t-fog-sheet.jpg', import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(bad ? 1 : 0);
