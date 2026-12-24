#!/usr/bin/env node
/*
 * The words of the single posts stay clear of "Made with Postique" in the corner, in English, Hinglish and Hindi. Own server, some seconds:
 *   node qa/design-engine/mark.mjs [design id]      (SHOTS=folder: a picture of each, with the mark)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium, makeChecker } from '../drafts-lib.mjs';
const CLEAR = 6; // design units between the ink of a word and the mark
const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const { st, check } = makeChecker();
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
try {
  const page = await browser.newPage();
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(root + 'index.html', 'utf8'))?.[0] ?? '';
  await page.route('**/show.html', (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 20000 });
  await page.evaluate(() => window.api.fonts());
  const rows = await page.evaluate(async ([only, shots]) => {
    const m = (f) => import('/src/' + f);
    const [{ LIVE, DESIGNS }, { renderFrame, STILL_TIME }, { defaultSeq, seqText, seqSlots }, { sampleImg }, { DEFAULT_TYPE }] = await Promise.all(
      ['templates/designs/index.ts', 'engine/render.ts', 'engine/seq.ts', 'engine/samples.ts', 'engine/typestyle.ts'].map(m));
    const S = 2, out = [];
    for (const src of LIVE.filter((d) => d.slides.length === 1 && (!only || d.id === only))) {
      const t = DESIGNS.find((x) => x.id === src.id), seq = defaultSeq(t.seq), h = t.h ?? 450;
      const base = { template: t, seq, accent: t.accents[0], type: DEFAULT_TYPE, photos: Array.from({ length: seqSlots(t, seq) }, () => sampleImg('selfie-best', 'full')) };
      const paint = (x) => { const c = Object.assign(document.createElement('canvas'), { width: 360 * S, height: h * S }); renderFrame(c, { ...base, ...x }, STILL_TIME); return c; };
      const ink = (a, b) => {
        const [p, q] = [a, b].map((c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data);
        let r = null;
        for (let i = 0; i < p.length; i += 4) {
          if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) <= 24) continue;
          const x = ((i / 4) % a.width) / S, y = Math.floor(i / 4 / a.width) / S;
          r = r ? [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], x), Math.max(r[3], y)] : [x, y, x, y];
        }
        return r;
      };
      for (const lang of ['en', 'hinglish', 'hindi']) {
        const text = seqText(t, seq, lang);
        await sampleImg('selfie-best', 'full').ready?.catch?.(() => 0);
        paint({ text, watermark: true });
        await new Promise((r) => setTimeout(r, 400));
        const plain = paint({ text, watermark: false });
        const mark = ink(paint({ text, watermark: true }), plain);
        for (const key of Object.keys(text)) {
          const w = text[key] && ink(paint({ text: { ...text, [key]: ' ' }, watermark: false }), plain);
          if (w) out.push({ id: t.id, lang, key, mark, w, gap: Math.max(mark[0] - w[2], w[0] - mark[2], mark[1] - w[3], w[1] - mark[3]) });
        }
        if (shots) out.push({ id: t.id, lang, url: paint({ text, watermark: true }).toDataURL('image/jpeg', 0.9) });
      }
    }
    return out;
  }, [process.argv[2], !!SHOTS]);
  for (const r of rows) {
    if (r.url) writeFileSync(`${SHOTS}/${r.id}-${r.lang}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
    else check(`${r.id} ${r.lang}: ${r.key} clear of the mark`, r.gap >= CLEAR, `${r.gap.toFixed(1)}; word ${r.w.map(Math.round)}; mark ${r.mark.map(Math.round)}`);
  }
  check('there was something to look at', rows.length > 0);
} finally {
  await browser.close();
  await server.close();
}
process.exit(st.bad ? 1 : 0);
