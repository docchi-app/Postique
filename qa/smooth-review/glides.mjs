// Job 2f, 3. The self-sliding cards: when each starts, which slides it rests on and in which order, any empty frame; and whether a canvas is FIRST painted
// while the page or a card moves. URL=<built site> [CPU=4] [Y=scroll] [MS=26000] node qa/smooth-review/glides.mjs
import { phone } from './lib.mjs';
const { URL: U, CPU, Y = 0, MS = 26000, H = 915 } = process.env;
const { b, p, errs } = await phone({ url: U, cpu: +CPU || 0, h: +H });
await p.waitForTimeout(3500); await p.evaluate((y) => scrollTo(0, y), +Y);
const r = await p.evaluate(async (ms) => {
  const s = new OffscreenCanvas(30, 38), g = s.getContext('2d', { willReadFrequently: true });
  const read = (c) => { g.clearRect(0, 0, 30, 38); g.drawImage(c, 0, 0, 30, 38); const d = g.getImageData(0, 0, 30, 38).data; let x = 7, holes = 0; for (let i = 0; i < d.length; i += 4) { x = (Math.imul(x, 31) + d[i] * 65536 + d[i + 1] * 256 + d[i + 2]) | 0; if (d[i + 3] < 200) holes++; } return [x, holes / (30 * 38)]; };
  const out = {}; const t0 = performance.now();
  const cards = [...document.querySelectorAll('.card')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight - 30 && r.bottom > 30 && r.left < innerWidth - 20 && r.right > 20; });
  while (performance.now() - t0 < ms) {
    for (const e of cards) {
      const c = e.querySelector('canvas:not(.ghost)'), id = e.dataset.tid || e.dataset.rid; if (!c.width || !e.querySelector('.live.ready')) continue;
      const o = (out[id] ??= { seen: [], hole: 0, last: 0, at: 0, rests: [], moves: 0 }); const [h, holes] = read(c); o.hole = Math.max(o.hole, holes);
      if (h === o.last) { if (++o.at === 5) { let k = o.seen.indexOf(h); if (k < 0) k = o.seen.push(h) - 1; if (o.rests.at(-1)?.[0] !== k) o.rests.push([k, +((performance.now() - t0) / 1000).toFixed(1)]); } } else (o.last = h), (o.at = 0), o.moves++;
    }
    await new Promise((r) => setTimeout(r, 80));
  }
  return { n: cards.length, out };
}, +MS);
console.log(r.n, 'cards'); for (const [id, o] of Object.entries(r.out)) console.log(id.padEnd(28), 'hole', (o.hole * 100).toFixed(1) + '%', o.rests.length ? 'rests ' + o.rests.map((x) => x.join('@')).join(' ') : `moves all the time (${o.moves})`);
console.log('errors', errs.length, errs[0] || ''); await b.close();
