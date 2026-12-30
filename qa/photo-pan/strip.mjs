/* Part `strip`: a Reel photo picked from the thumbnails is on screen (the reel goes to a moment that shows it) and can be dragged. */
import fs from 'node:fs';
import * as P from './ui.mjs';

const COLOURS = [[224, 16, 154], [16, 190, 60], [20, 80, 230], [240, 200, 20], [20, 200, 220], [130, 30, 200]];

export async function run(check) {
  // Reels only: a carousel stays on its slide when a thumbnail is picked. (The other reels frame their own photos.)
  for (const name of (process.env.CARDS || 'Flash-cut Reel|Photo dump reel').split('|')) {
    const s = await P.open({ reduce: false });
    const files = [];
    for (const [i, c] of COLOURS.entries()) {
      const b64 = await s.page.evaluate(([r, g, b]) => {
        const e = document.createElement('canvas');
        e.width = 1200;
        e.height = 1600;
        const x = e.getContext('2d');
        x.fillStyle = `rgb(${r},${g},${b})`;
        x.fillRect(0, 0, 1200, 1600);
        return e.toDataURL('image/jpeg', 0.95).split(',')[1];
      }, c);
      files.push(`${P.SC}/c${i}.jpg`);
      fs.writeFileSync(files[i], Buffer.from(b64, 'base64'));
    }
    await P.U.goHome(s.page, P.BASE);
    await P.homeCard(s.page, name).click();
    await s.page.waitForSelector('.v2-bar', { timeout: 15000 });
    await P.sleep(900);
    await P.addFiles(s.page, files);
    const thumbs = s.page.locator('.h-thumb:not(.spare):visible');
    const n = Math.min(await thumbs.count(), COLOURS.length);
    const res = [];
    for (let i = 0; i < n; i++) {
      await P.sleep(700);
      await thumbs.nth(i).click();
      await P.sleep(2500);
      const found = await s.page.evaluate((c) => {
        const el = [...document.querySelectorAll('.v2-prev canvas')].find((e) => e.offsetParent && e.width > 50);
        const d = el.getContext('2d').getImageData(0, 0, el.width, el.height).data;
        let n = 0, x = 0, y = 0;
        const at = [];
        for (let k = 0; k < d.length; k += 4)
          if (d[k] + d[k + 1] + d[k + 2] > 60 && (d[k] * c[0] + d[k + 1] * c[1] + d[k + 2] * c[2]) / Math.hypot(d[k], d[k + 1], d[k + 2]) / Math.hypot(...c) > 0.96) n++, (x += (k / 4) % el.width), (y += Math.floor(k / 4 / el.width)), at.push([(k / 4) % el.width, Math.floor(k / 4 / el.width)]);
        const b = el.getBoundingClientRect();
        // The matched pixel nearest the middle of them all: a backdrop's middle lies under the card in front of it.
        const d2 = ([u, v]) => (u - x / n) ** 2 + (v - y / n) ** 2;
        const p = at.reduce((m, q) => (d2(q) < d2(m) ? q : m), at[0]);
        return { share: n / (el.width * el.height), at: n ? [b.x + (p[0] * b.width) / el.width, b.y + (p[1] * b.height) / el.height] : null };
      }, COLOURS[i]);
      let moved = false;
      if (found.share > 0.03) {
        const [x, y] = found.at;
        await s.drag([[x, y]], [[x + 40, y + 60]], 8);
        const d = await P.stored(s.page);
        moved = !!d.data.pan?.[i];
      }
      res.push({ i, share: found.share.toFixed(2), moved });
      // Unpick, so the reel plays on before the next one.
      await thumbs.nth(i).click();
    }
    check(`${name}: each thumbnail shows its photo and it drags`, n > 1 && res.every((r) => r.moved), res.map((r) => `${r.i}:${r.share}${r.moved ? '' : ' no'}`).join(' '));
    await s.close();
  }
}
