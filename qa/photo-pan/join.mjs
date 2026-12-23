/* Part `join`: a print that lies over a carousel join, zoomed and dragged. It moves on both slides, the two saved files meet
   without a step, and every saved slide matches the preview of that slide. */
import fs from 'node:fs';
import * as P from './ui.mjs';
import { differs, save, snap } from './outputs.mjs';

/** A smooth two-way ramp with rings: a step at a join, or a place that is off, shows. */
const photo = async (page, file, i) => {
  const b64 = await page.evaluate((i) => {
    const c = document.createElement('canvas');
    c.width = 1600;
    c.height = 1200;
    const g = c.getContext('2d');
    for (let x = 0; x < 16; x++)
      for (let y = 0; y < 12; y++) {
        g.fillStyle = `hsl(${(x * 23 + y * 41 + i * 30) % 360} 80% ${30 + ((x + y) % 4) * 12}%)`;
        g.fillRect(x * 100, y * 100, 100, 100);
      }
    return c.toDataURL('image/jpeg', 0.95).split(',')[1];
  }, i);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  return file;
};

/** The preview cut down to the slide that `ref` (its saved file) shows: the neighbours show at the sides, and the first and
    last slides do not sit in the middle, so the cut is the one that fits best. */
const slideShot = async (page, ref) => {
  const url = await snap(page);
  return page.evaluate(
    async ([url, ref]) => {
      const load = async (u) => {
        const i = new Image();
        i.src = u;
        await i.decode();
        return i;
      };
      const [i, r] = [await load(url), await load(ref)];
      const c = document.createElement('canvas');
      c.height = i.height;
      c.width = Math.round((i.height * r.width) / r.height);
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(r, 0, 0, c.width, c.height);
      const want = g.getImageData(0, 0, c.width, c.height).data;
      let best = Infinity, at = 0;
      for (let x = 0; x <= i.width - c.width; x++) {
        g.clearRect(0, 0, c.width, c.height);
        g.drawImage(i, -x, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let sum = 0;
        for (let k = 0; k < d.length; k += 16) sum += Math.abs(d[k] - want[k]) + Math.abs(d[k + 1] - want[k + 1]);
        if (sum < best) (best = sum), (at = x);
      }
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(i, -at, 0);
      return c.toDataURL();
    },
    [url, ref],
  );
};

/** Across the join of `a` and `b`: the rows that the drag changed, how big the step is there, and how big one column in from it. */
const seam = (page, a, b, wasA) =>
  page.evaluate(
    async ([a, b, wasA]) => {
      const px = async (u) => {
        const i = new Image();
        i.src = u;
        await i.decode();
        const c = document.createElement('canvas');
        c.width = i.width;
        c.height = i.height;
        const g = c.getContext('2d');
        g.drawImage(i, 0, 0);
        return { d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
      };
      const [A, B, W] = [await px(a), await px(b), await px(wasA)];
      const at = (I, x, y) => I.d.slice((y * I.w + x) * 4, (y * I.w + x) * 4 + 3);
      const d = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]);
      let rows = 0, step = 0, inside = 0;
      for (let y = 0; y < A.h; y++) {
        if (d(at(A, A.w - 1, y), at(W, W.w - 1, y)) < 40) continue;
        rows++;
        step += d(at(A, A.w - 1, y), at(B, 0, y));
        inside += d(at(A, A.w - 2, y), at(A, A.w - 1, y));
      }
      return { rows, step: step / Math.max(1, rows) / 3, inside: inside / Math.max(1, rows) / 3 };
    },
    [a, b, wasA],
  );

export async function run(check) {
  const s = await P.open({ reduce: true });
  const { page } = s;
  const files = [];
  for (let i = 0; i < +(process.env.PHOTOS || 14); i++) files.push(await photo(page, `${P.SC}/j${i}.jpg`, i));
  await P.U.goHome(page, P.BASE);
  await page.locator('.grid .card', { hasText: process.env.CARD_NAME || 'Prints on photos' }).first().click();
  await page.waitForSelector('.v2-bar', { timeout: 15000 });
  await P.sleep(900);
  await P.addFiles(page, files);
  await P.sleep(2000);
  const was = await save(page, false, true);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await P.U.openDraftCard(page, 0);
  await page.waitForSelector('.v2-bar');
  await P.sleep(3000);

  // A tap near slide 1's right edge picks the print over the join.
  const b = await P.card(page);
  const sw = (b.height * 4) / 5;
  const right = b.x + (b.width + sw) / 2;
  let at = null;
  for (const fy of [0.5, 0.65, 0.35, 0.75, 0.25, 0.85, 0.15]) {
    await s.tap(right - 14, b.y + b.height * fy);
    if (await P.seen(page, '.h-actions, .pg-actions')) {
      await P.sleep(900);
      const c = await P.card(page);
      at = [c.x + (c.width + (c.height * 4) / 5) / 2 - 14, c.y + c.height * fy];
      break;
    }
  }
  if (!at) return check('the print on the join can be picked', false);
  await P.pinch(s, at, 2);
  await s.drag([at], [[at[0] - 40, at[1] + 30]]);
  const d = await P.stored(page);
  const moved = (d.data.pan ?? []).map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
  check('the drag and pinch are saved for one photo', moved.length === 1 && d.data.pan[moved[0]].z > 1.6, JSON.stringify(d.data.pan?.[moved[0]]));

  // Unpick, then look at each slide.
  if (await page.locator('.h-thumb.on:visible').count()) await page.locator('.h-thumb.on:visible').first().click();
  await P.sleep(900);
  const out = await save(page, false, true);
  await page.reload();
  await page.waitForSelector('.grid .card');
  await P.U.openDraftCard(page, 0);
  await page.waitForSelector('.v2-bar');
  await P.sleep(3000);
  const n = out.length;
  const changed = [];
  const match = [];
  for (let i = 0; i < n; i++) {
    changed.push(await differs(page, was[i].url, out[i].url));
    fs.writeFileSync(`${P.SC}/slide${i}.jpg`, Buffer.from(out[i].url.split(',')[1], 'base64'));
    await P.U.goChip(page, i + 1);
    await P.sleep(1500);
    const shot = await slideShot(page, out[i].url);
    fs.writeFileSync(`${P.SC}/prev${i}.png`, Buffer.from(shot.split(',')[1], 'base64'));
    match.push(await differs(page, shot, out[i].url));
  }
  check(`all ${n} saved slides match the preview`, n > 2 && match.every((v) => v < 6), match.map((v) => v.toFixed(1)).join(' '));
  const on = changed.map((v, i) => (v > 0.5 ? i : -1)).filter((i) => i >= 0);
  check('both slides of the join changed, and only they', on.length === 2 && on[1] === on[0] + 1, changed.map((v) => v.toFixed(1)).join(' '));
  if (on.length === 2) {
    const j = await seam(page, out[on[0]].url, out[on[1]].url, was[on[0]].url);
    check('the two saved slides meet without a step', j.rows > 100 && j.step < Math.max(8, j.inside * 3), `rows ${j.rows} step at the join ${j.step.toFixed(1)}, one column in ${j.inside.toFixed(1)}`);
  }
  await s.close();
}
