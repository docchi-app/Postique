/* Part `limits` (needs URL = a dev server, for Creator): zoom 1 to 4, pushed into all four corners. A flat one-colour photo
   fills its frame the same wherever it sits, so a patch of pixels that differs from the untouched card is a gap. */
import * as P from './ui.mjs';

const full = (page) =>
  page.evaluate(() => {
    const c = [...document.querySelectorAll('.v2-prev canvas')].find((e) => e.offsetParent && e.width > 50);
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    // A photo edge lying exactly on its frame's edge may blend one pixel differently; a gap is wider than that.
    const was = window.__ref;
    if (!was || was.length !== d.length) return ((window.__ref = d.slice()), was ? -1 : 0);
    const off = new Uint8Array(d.length / 4);
    // The amber "may look soft" dot (engine/marks.ts, preview only) appears once a small photo is zoomed: it is not a gap.
    let ax = 0, ay = 0, an = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 255) + Math.abs(d[i + 1] - 176) + Math.abs(d[i + 2] - 32) < 30) (ax += (i / 4) % c.width), (ay += Math.floor(i / 4 / c.width)), an++;
    const dot = (p) => an > 100 && Math.hypot((p % c.width) - ax / an, Math.floor(p / c.width) - ay / an) < (18 * c.width) / c.clientWidth;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (!dot(i / 4) && (Math.abs(d[i] - was[i]) + Math.abs(d[i + 1] - was[i + 1]) + Math.abs(d[i + 2] - was[i + 2]) > 30)) (off[i / 4] = 1), n++;
    let thick = 0;
    const W = c.width;
    for (let p = W + 1; p < off.length - W - 1; p++) if (off[p] && [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1].every((o) => off[p + o])) thick++;
    return thick * 100000 + n;
  });

export async function run(check) {
  for (const kind of (process.env.KIND || 'carousel,story,reel,creator').split(',')) {
    for (const [shape, w, h] of [['wide', 1600, 1000], ['tall', 1000, 1600]]) {
      if (kind === 'creator' && shape === 'tall') continue;
      const s = await P.open({ reduce: true });
      const f = await P.makePhoto(s.page, `${P.SC}/flat-${shape}.jpg`, w, h);
      await P.post(s, kind, Array(6).fill(f));
      const at = await P.pickOnCard(s);
      if (!at) {
        check(`${kind} ${shape}: a photo can be picked`, false);
        await s.close();
        continue;
      }
      await P.sleep(5000);
      await full(s.page);
      let now = 1;
      for (const z of [1, 2, 3, 4, 6]) {
        if (z !== now) await P.pinch(s, at, z / now);
        now = Math.min(z, 4);
        const gaps = [];
        const ends = [];
        for (const [dx, dy] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          await s.drag([at], [[at[0] + dx * 1500, at[1] + dy * 1500]], 8);
          gaps.push(await full(s.page));
          let d = await P.stored(s.page);
          if (!d.data.pan) d = await P.stored(s.page);
          const p = d.data.pan?.find(Boolean);
          ends.push(p ? `${p.z.toFixed(2)}:${p.u.toFixed(2)},${p.v.toFixed(2)}` : 'none');
        }
        const zs = ends.map((e) => parseFloat(e));
        check(`${kind} ${shape} ${z > 4 ? 'past 4x' : z + 'x'}: no gap at four limits`, gaps.every((g) => g >= 0 && g < 1000) && zs.every((v) => Math.abs(v - now) < 0.25) && new Set(ends).size >= (now > 1 ? 4 : 2), `thick/edge px ${gaps.map((g) => Math.floor(g / 1e5) + '/' + (g % 1e5)).join(' ')} pan ${ends.join(' ')}`);
      }
      // For a person to look at where pixels differed: what differs is painted black.
      await s.page.evaluate(() => {
        const c = [...document.querySelectorAll('.v2-prev canvas')].find((e) => e.offsetParent && e.width > 50);
        const g = c.getContext('2d');
        const d = g.getImageData(0, 0, c.width, c.height);
        const was = window.__ref;
        for (let i = 0; i < d.data.length; i += 4) if (Math.abs(d.data[i] - was[i]) + Math.abs(d.data[i + 1] - was[i + 1]) + Math.abs(d.data[i + 2] - was[i + 2]) > 30) d.data.set([0, 0, 0, 255], i);
        g.putImageData(d, 0, 0);
      });
      await s.page.screenshot({ path: `${P.SC}/lim-${kind}-${shape}.png` });
      await s.close();
    }
  }
}
