/* The photo brightness that picks black or white letters must not depend on the photo's pixel size (preview vs saved file). Needs a vite dev server (URL). */
import { openPage } from './creator-lib.mjs';
const { browser, page, errors } = await openPage();
await page.goto(process.env.URL || 'http://127.0.0.1:5173');
await page.waitForSelector('.grid .card');
const worst = await page.evaluate(async () => {
  const { lumaGrid } = await import('/src/engine/luma.ts');
  const { soft } = await import('/src/engine/draw.ts');
  const { resize } = await import('/src/engine/resize.ts');
  const big = Object.assign(document.createElement('canvas'), { width: 3000, height: 4000 });
  const g = big.getContext('2d');
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 4000; y += 25) for (let x = 0; x < 3000; x += 25) {
    const v = Math.round(60 + 120 * rnd());
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, y, 25, 25);
  }
  const small = resize(big, 3000, 4000, 1080);
  const mean = (im) => lumaGrid(im);
  const diff = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  const full = { el: big, w: 3000, h: 4000 };
  return { plain: diff(mean(full), mean(small)), blurred: diff(mean(soft(full)), mean(soft(small))) };
});
await browser.close();
let bad = errors.length;
for (const [k, v] of Object.entries(worst)) {
  const ok = v < 0.01;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${k}: worst cell differs by ${v.toFixed(4)} between preview and full size`);
  if (!ok) bad++;
}
process.exit(bad ? 1 : 0);
