/*
 * Every template on Home has a ready-made card picture, and it still matches what the card paints. node qa/posters.mjs
 * A picture is named as old when its mean difference from a fresh one is over MEAN, or over 2% of its pixels differ by more
 * than FAR (of 255). Dated words (today's date on some cards) stay well under that. Make it again: node scripts/posters.mjs <id>
 * Some cards' words follow the day. A picture is used only on days the card says what the picture says: a year of days is walked,
 * and on each of those days the two must draw the same words (a small date apart).
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { DIR, MAX_ALL, MAX_BYTES, startRenderer } from '../scripts/posters-lib.mjs';

const MEAN = 2, FAR = 48, SHARE = 0.02;
const r = await startRenderer();
const bad = [];
const said = JSON.parse(readFileSync(DIR + 'words.json', 'utf8'));
let all = 0, worst = 0;
const seasonal = [];
try {
  for (const id of r.ids) {
    const file = DIR + id + '.webp';
    if (!existsSync(file)) { bad.push(id + ': no picture'); continue; }
    const size = statSync(file).size;
    all += size;
    if (size > MAX_BYTES) bad.push(`${id}: ${size} bytes`);
    const fresh = said[id] && (await r.render(id, said[id]));
    if (!fresh || fresh.words !== said[id]) { bad.push(`${id}: its words are old, or not in words.json`); continue; }
    const year = await r.walk(id, said[id]);
    if (year.used < 366) seasonal.push(`${id} ${year.used}`);
    if (year.differ.length) bad.push(`${id}: picture and card say different words, ${year.differ[0]}`);
    const d = await r.page.evaluate(async ([a, b, FAR]) => {
      const px = async (s) => {
        const i = new Image();
        i.src = 'data:image/webp;base64,' + s;
        await i.decode();
        const c = new OffscreenCanvas(i.width, i.height).getContext('2d');
        c.drawImage(i, 0, 0);
        return { w: i.width, h: i.height, d: c.getImageData(0, 0, i.width, i.height).data };
      };
      const x = await px(a), y = await px(b);
      if (x.w !== y.w || x.h !== y.h) return { size: true };
      let sum = 0, far = 0;
      for (let k = 0; k < x.d.length; k += 4) {
        const v = [0, 1, 2].map((j) => Math.abs(x.d[k + j] - y.d[k + j]));
        sum += v[0] + v[1] + v[2];
        if (Math.max(...v) > FAR) far++;
      }
      return { mean: sum / (x.w * x.h * 3), share: far / (x.w * x.h) };
    }, [readFileSync(file).toString('base64'), fresh.data.toString('base64'), FAR]);
    if (d.size) bad.push(id + ': another shape');
    else {
      worst = Math.max(worst, d.mean);
      if (d.mean > MEAN || d.share > SHARE) bad.push(`${id}: old (mean ${d.mean.toFixed(2)}, ${(d.share * 100).toFixed(1)}% far)`);
    }
  }
  if (all > MAX_ALL) bad.push(`all pictures: ${all} bytes`);
  if (r.errors.length) bad.push('page error: ' + r.errors[0]);
  console.log(`${r.ids.length} templates, ${Math.round(all / 1000)} KB, worst mean difference ${worst.toFixed(2)}`);
  console.log(`days of the next 366 that use the picture, where not all: ${seasonal.join(', ') || 'none'}`);
} finally {
  await r.close();
}
for (const b of bad) console.log('FAIL', b);
console.log(bad.length ? `${bad.length} failed` : 'OK');
process.exitCode = bad.length ? 1 : 0;
