/* Part `outputs`: the dragged photo sits the same in the preview, the saved file (picture and video) and the draft thumbnail;
   and a 12 MP photo at 4x is saved from the original's pixels. Share sends the same files as Save. */
import fs from 'node:fs';
import * as P from './ui.mjs';
import { anyway } from '../anyway.mjs';

/** A 12 MP photo: a colour grid to show where it sits, or fine black and white stripes (2 px each) to show how sharp it is. */
async function big(page, file, stripes) {
  const b64 = await page.evaluate((stripes) => {
    const c = document.createElement('canvas');
    c.width = 4000;
    c.height = 3000;
    const g = c.getContext('2d');
    if (stripes) {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 4000, 3000);
      g.fillStyle = '#000';
      for (let x = 0; x < 4000; x += 4) g.fillRect(x, 0, 2, 3000);
    } else
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 12; j++) {
          g.fillStyle = `rgb(${i * 16},${j * 21},${(i + j) % 2 ? 255 : 0})`;
          g.fillRect(i * 250, j * 250, 250, 250);
        }
    return c.toDataURL('image/jpeg', 0.95).split(',')[1];
  }, stripes);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  return file;
}

/** Mean difference of `ref` (a data URL) from a saved picture, a video (its closest frame) or a data URL, all made the size of `ref`. */
export const differs = (page, ref, url, video) =>
  page.evaluate(
    async ([ref, url, video]) => {
      const load = async (u) => {
        const i = new Image();
        i.src = u;
        await i.decode();
        return i;
      };
      const a = await load(ref);
      const c = document.createElement('canvas');
      c.width = 90;
      c.height = Math.round((90 * a.height) / a.width);
      const g = c.getContext('2d', { willReadFrequently: true });
      const px = (el) => (g.drawImage(el, 0, 0, c.width, c.height), g.getImageData(0, 0, c.width, c.height).data);
      const want = px(a);
      const diff = (d) => d.reduce((s, v, i) => s + Math.abs(v - want[i]), 0) / d.length;
      if (!video) return diff(px(await load(url)));
      const v = document.createElement('video');
      v.muted = true;
      v.src = url;
      await new Promise((r, no) => ((v.onloadeddata = r), (v.onerror = () => no(new Error('video does not load')))));
      let best = 999;
      const end = Number.isFinite(v.duration) ? v.duration : 20;
      for (let t = 0.05; t < end; t += 0.25) {
        await new Promise((r) => ((v.onseeked = r), (v.currentTime = t)));
        best = Math.min(best, diff(px(v)));
      }
      return best;
    },
    [ref, url, video],
  );

/** The preview's picture, without the clear margin a Creator post's canvas has round the card. */
export const snap = (page) =>
  page.evaluate(() => {
    const c = [...document.querySelectorAll('.v2-prev canvas')].find((e) => e.offsetParent && e.width > 50);
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    // A row with little in it is no part of the post: the soft-photo "!" sticks out above the slide.
    const full = Array.from({ length: c.height }, (_, y) => { let n = 0; for (let i = y * c.width * 4 + 3; i < (y + 1) * c.width * 4; i += 4) n += d[i] === 255; return n; });
    const least = Math.max(...full) * 0.2;
    for (let i = 3; i < d.length; i += 4)
      if (d[i] === 255 && full[Math.floor((i >> 2) / c.width)] > least) {
        const x = (i >> 2) % c.width, y = Math.floor((i >> 2) / c.width);
        (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x + 1)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y + 1));
      }
    const t = document.createElement('canvas');
    t.width = x1 - x0;
    t.height = y1 - y0;
    t.getContext('2d').drawImage(c, -x0, -y0);
    return t.toDataURL();
  });

export async function save(page, video = false, all = false) {
  // A Creator post has Share for its Preview, and its share sheet has a Save tile.
  await page.locator('.v2 button:visible', { hasText: /^(Preview|प्रीव्यू|.*Share)$/ }).first().click();
  await P.sleep(2500);
  const tile = page.locator('button.shd-tile:visible', { hasText: 'Save' });
  if (await tile.count()) await page.locator('button:visible', { hasText: video ? /^Video$/ : 'Photo instead' }).first().click({ timeout: 3000 }).catch(() => {});
  const got = page.waitForEvent('download', { timeout: 150000 });
  const more = [];
  if (all) page.on('download', (x) => more.push(x));
  await ((await tile.count()) ? tile : page.locator('button:visible', { hasText: /Save to phone|फ़ोन में सेव करें/ })).first().click();
  await anyway(page);
  await P.sleep(1500);
  const make = page.locator('button:visible', { hasText: /^Make |बनाएँ$/ }).first();
  if (await make.count()) {
    // Picture only: choose Image, or untick the swipe video.
    const pick = page.locator('button:visible', { hasText: video ? 'Video' : /Swipe video|Image|स्वाइप वीडियो/ }).first();
    if (!video) await pick.click({ timeout: 3000 }).catch(() => {});
    await make.click();
  }
  // A post that has to be made first ends on a second sheet with its own Save button.
  const btn = page.locator('button.secondary.wide:visible').first();
  btn.waitFor({ timeout: 140000 }).then(() => btn.click()).catch(() => {});
  if (process.env.DBG) await P.sleep(12000), await page.screenshot({ path: `${P.SC}/exp.png` });
  const d = await got;
  if (all) {
    // A carousel is saved as one file a slide.
    for (let n = 0; n !== more.length; ) (n = more.length), await P.sleep(5000);
    page.removeAllListeners('download');
    more.sort((a, b) => a.suggestedFilename().localeCompare(b.suggestedFilename()));
    return Promise.all(more.map(async (x) => ({ name: x.suggestedFilename(), url: 'data:image/jpeg;base64,' + fs.readFileSync(await x.path()).toString('base64') })));
  }
  const name = d.suggestedFilename();
  if (process.env.DBG) console.log('file', name, fs.statSync(await d.path()).size);
  const buf = fs.readFileSync(await d.path());
  const isVideo = /\.(mp4|webm)$/.test(name);
  if (process.env.DBG) fs.writeFileSync(`${P.SC}/saved.${name.split('.').pop()}`, buf);
  return { name, video: isVideo, url: `data:${isVideo ? 'video/' + name.split('.').pop() : 'image/' + (name.endsWith('png') ? 'png' : 'jpeg')};base64,${buf.toString('base64')}` };
}

async function drag(s) {
  const at = await P.pickOnCard(s);
  await P.pinch(s, at, 2);
  await s.drag([at], [[at[0] + 70, at[1] + 50]]);
  return at;
}

export async function run(check) {
  for (const kind of (process.env.KIND || 'story,carousel,creator,reel').split(',')) {
    const s = await P.open({ reduce: kind !== 'reel' });
    const { page } = s;
    const file = await big(page, `${P.SC}/big.jpg`);
    await P.post(s, kind, Array(kind === 'creator' ? 1 : 6).fill(file));
    const plain = await snap(page);
    await drag(s);
    await P.sleep(1500);
    let shown = await snap(page);
    // Unpicked, so nothing but the post is on the canvas. A reel plays on, so its picture is the one held while picked.
    if (kind !== 'reel' && (await page.locator('.h-thumb.on:visible').count())) {
      await page.locator('.h-thumb.on:visible').first().click();
      await P.sleep(1500);
      shown = await snap(page);
    }
    fs.writeFileSync(`${P.SC}/shown-${kind}.png`, Buffer.from(shown.split(",")[1], "base64"));
    const moved = await differs(page, shown, plain);
    const d = await P.stored(page);
    const out = await save(page, kind === 'reel');
    if (!out.video) fs.writeFileSync(`${P.SC}/out-${kind}.jpg`, Buffer.from(out.url.split(",")[1], "base64"));
    const e = await differs(page, shown, out.url, out.video);
    // A carousel preview is the strip camera, not one slide: its file is compared with the draft thumbnail only.
    if (kind !== "carousel") check(`${kind}: the saved ${out.video ? 'video' : 'picture'} matches the preview`, !!d.data.pan && e < 6 && e < moved, `differs ${e.toFixed(2)}, the drag changed ${moved.toFixed(2)} (${out.name.split('.').pop()})`);
    if (kind !== 'reel') {
      await P.U.goHome(page, P.BASE);
      await P.sleep(2000);
      const thumb = await page.evaluate(async () => {
        const i = document.querySelector('.dr .dc img, .dr .dc canvas');
        if (!i) return null;
        if (i.tagName === 'CANVAS') return i.toDataURL();
        const c = document.createElement('canvas');
        c.width = i.naturalWidth;
        c.height = i.naturalHeight;
        c.getContext('2d').drawImage(i, 0, 0);
        return c.toDataURL();
      });
      if (thumb) {
        const t = await differs(page, thumb, out.url, out.video);
        fs.writeFileSync(`${P.SC}/thumb-${kind}.png`, Buffer.from(thumb.split(',')[1], 'base64'));
        check(`${kind}: the draft thumbnail matches`, t < 12, `differs ${t.toFixed(2)}`);
      } else check(`${kind}: the draft thumbnail is there`, false);
    }
    await s.close();
  }

  const s = await P.open({ reduce: true });
  const file = await big(s.page, `${P.SC}/stripes.jpg`, true);
  await P.post(s, 'story', Array(6).fill(file));
  const at = await P.pickOnCard(s);
  await P.pinch(s, at, 4);
  const d = await P.stored(s.page);
  const out = await save(s.page);
  // Of the pixels in the tile with most contrast, how far they swing: stripes from the original stay near black and white.
  const sd = await s.page.evaluate(async (url) => {
    const i = new Image();
    i.src = url;
    await i.decode();
    const c = document.createElement('canvas');
    c.width = i.width;
    c.height = i.height;
    const g = c.getContext('2d');
    g.drawImage(i, 0, 0);
    const all = [];
    for (let y = 0; y + 64 <= c.height; y += 64)
      for (let x = 0; x + 64 <= c.width; x += 64) {
        const p = g.getImageData(x, y, 64, 64).data;
        let m = 0, q = 0, n = 0;
        for (let k = 0; k < p.length; k += 4) n++, (m += p[k + 1]), (q += p[k + 1] ** 2);
        all.push(Math.sqrt(Math.max(0, q / n - (m / n) ** 2)));
      }
    all.sort((a, b) => b - a);
    return { w: c.width, top: all.slice(0, 40).map(Math.round) };
  }, out.url);
  check('4x of a 12 MP photo: the saved file keeps 2 px stripes', d.data.pan?.find(Boolean)?.z > 3.8 && sd.top[30] > 70, `zoom ${d.data.pan?.find(Boolean)?.z.toFixed(2)} export ${sd.w}px wide, contrast ${sd.top[0]} / ${sd.top[30]}`);
  fs.writeFileSync(`${P.SC}/sharp.${out.name.split('.').pop()}`, Buffer.from(out.url.split(',')[1], 'base64'));
  await s.close();
}
