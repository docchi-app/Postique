#!/usr/bin/env node
/*
 * A pinch on the picked photo by its rim: circle, arch, plain box, words. Two real touch points, one landing after the other.
 * Against the dev server (it asks the app's own hit test where the photo is):  npx vite --port 5199 & URL=http://localhost:5199/ node qa/pinch-rim.mjs
 */
import { addPhotos, launch, makeChecker, openCard, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const { page, errors, close } = await launch({ w: 360, h: 640 });
const cdp = await page.context().newCDPSession(page);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
const pause = (ms) => page.waitForTimeout(ms);

/** The picture on screen, and every photo on it as the hit test sees it: its box and the points that are inside its shape (client pixels). */
const scan = () => page.evaluate(async () => {
  const L = await import('/src/engine/luma.ts');
  const c = document.querySelector('.v2 .preview-canvas canvas');
  const r = c.getBoundingClientRect();
  const k = r.width / c.width;
  const slots = {};
  for (let y = 2; y < r.height; y += 3)
    for (let x = 2; x < r.width; x += 3) {
      L.hitSlot(x / k, y / k);
      if (L.hit.slot < 0) continue;
      const s = (slots[L.hit.slot] ??= { slot: L.hit.slot, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, n: 0 });
      s.n++;
      s.x0 = Math.min(s.x0, r.x + x); s.y0 = Math.min(s.y0, r.y + y); s.x1 = Math.max(s.x1, r.x + x); s.y1 = Math.max(s.y1, r.y + y);
    }
  return { r: { x: r.x, y: r.y, w: r.width, h: r.height }, slots: Object.values(slots) };
});
const at = (p) => page.evaluate(async (p) => {
  const L = await import('/src/engine/luma.ts');
  const c = document.querySelector('.v2 .preview-canvas canvas');
  const r = c.getBoundingClientRect();
  L.hitSlot(((p[0] - r.x) * c.width) / r.width, ((p[1] - r.y) * c.height) / r.height);
  return L.hit.slot;
}, p);
const zoomOf = (slot, p) => page.evaluate(async ([slot, p]) => {
  const L = await import('/src/engine/luma.ts');
  const c = document.querySelector('.v2 .preview-canvas canvas');
  const r = c.getBoundingClientRect();
  return L.panTarget(slot, ((p[0] - r.x) * c.width) / r.width, ((p[1] - r.y) * c.height) / r.height)?.z ?? null;
}, [slot, p]);

const picked = () => page.getByRole('button', { name: 'Replace', exact: true }).first().isVisible().catch(() => false);
async function pick(p) {
  // a swipe may have left the first slide
  const first = page.locator('.v2 [aria-label^="Go to slide 1 of"]').first();
  if ((await first.count()) && !(await first.getAttribute('class')).includes('on')) (await first.click(), await pause(1200));
  if (await picked()) return;
  await page.touchscreen.tap(...p);
  await pause(900);
}
/** Fingers land at a then b, spread to 1.6 times their gap, lift. */
async function pinch(a, b) {
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const far = (p, k) => [mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k];
  await touch('touchStart', [[...a, 0]]);
  await pause(30);
  await touch('touchStart', [[...a, 0], [...b, 1]]);
  for (let i = 1; i <= 8; i++) {
    const k = 1 + (0.6 * i) / 8;
    await touch('touchMove', [[...far(a, k), 0], [...far(b, k), 1]]);
    await pause(25);
  }
  await touch('touchEnd', []);
  await pause(900);
}
const undo = async () => {
  await page.locator('button[aria-label="Undo"]').first().click();
  await pause(900);
};

/** One case: whether this pinch zooms `slot` (read at `mid`, a point of the photo). */
async function zooms(name, s, a, b, want) {
  await pick(s.mid);
  const was = await zoomOf(s.slot, s.mid);
  await pinch(a, b);
  const now = await zoomOf(s.slot, s.mid);
  const did = was !== null && now !== null && now > was * 1.1;
  check(`${name}: ${want ? 'zooms' : 'no zoom'}`, did === want, `${was?.toFixed(2)} -> ${now?.toFixed(2)}`);
  if (did) await undo();
}

/** The largest photo of the first slide, picked. */
async function open(card) {
  await page.goto(URL_);
  await page.waitForSelector('.grid .card');
  await openCard(page, card);
  await addPhotos(page, 6);
  await pause(2500);
  const { r, slots } = await scan();
  const s = slots.sort((a, b) => b.n - a.n)[0];
  s.mid = [(s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2];
  s.r = r;
  for (const p of [s.mid, [s.mid[0], s.y0 + (s.y1 - s.y0) * 0.7]]) if ((await at(p)) === s.slot) { s.mid = p; break; }
  await pick(s.mid);
  check(`${card}: the photo can be picked`, await picked(), `slot ${s.slot}, box ${[s.x0 - r.x, s.y0 - r.y, s.x1 - r.x, s.y1 - r.y].map(Math.round)} of ${Math.round(r.w)}x${Math.round(r.h)}`);
  return s;
}
const inside = (s, p) => p[0] > s.r.x && p[0] < s.r.x + s.r.w && p[1] > s.r.y && p[1] < s.r.y + s.r.h;

// Circle: Dabba's cover. The box runs off the top, so the corners in view are the lower ones.
{
  const s = await open('Dabba');
  const R = (s.x1 - s.x0) / 2;
  const [cx, cy] = [s.x0 + R, s.y1 - R];
  s.mid = [cx, cy];
  await pick(s.mid);
  const rim = (sx, k) => [cx + sx * R * k * Math.SQRT1_2, cy + R * k * Math.SQRT1_2];
  const [out, out2, near] = [rim(-1, 1.12), rim(1, 1.12), [cx - R * 0.2, cy + R * 0.2]];
  check('circle: the test points are off the shape', (await at(out)) !== s.slot && (await at(out2)) !== s.slot && inside(s, out) && inside(s, out2));
  await zooms('circle, first finger off the rim, second on', s, out, near, true);
  await zooms('circle, first on, second off the rim', s, near, out, true);
  await zooms('circle, both off the rim, in the box', s, out, out2, true);
  const below = s.y1 + 14;
  await zooms('circle, both under the box', s, [cx - 60, below], [cx + 60, below], false);

  // One finger off the rim does what it did: the photo does not move, and a tap leaves it as before.
  await pick(s.mid);
  const drawn = () => page.evaluate(async ([slot, p]) => {
    const L = await import('/src/engine/luma.ts');
    const c = document.querySelector('.v2 .preview-canvas canvas');
    const r = c.getBoundingClientRect();
    const t = L.panTarget(slot, ((p[0] - r.x) * c.width) / r.width, ((p[1] - r.y) * c.height) / r.height, true);
    return t && JSON.stringify([t.z, t.x - t.bx, t.y - t.by].map((v) => Math.round(v * 100) / 100));
  }, [s.slot, s.mid]);
  const was = await drawn();
  await touch('touchStart', [[...out, 0]]);
  for (let i = 1; i <= 6; i++) await touch('touchMove', [[out[0] + i * 6, out[1] - i * 6, 0]]);
  await touch('touchEnd', []);
  await pause(1500);
  const after = await drawn();
  check('circle, one finger from off the rim: the photo stays', !!was && after === was, `zoom, place ${was} -> ${after}`);
}

// Arch: the Festive card (Birthday has one too, but its big number takes the first tap). The corners above the shoulders are off the shape.
{
  const s = await open('Festive card');
  const w = s.x1 - s.x0;
  const [a, b] = [[s.x0 + w * 0.05, s.y0 + w * 0.05], [s.x1 - w * 0.05, s.y0 + w * 0.05]];
  check('arch: the test corners are off the shape', (await at(a)) !== s.slot && (await at(b)) !== s.slot);
  await zooms('arch, first finger in the corner, second on', s, a, s.mid, true);
  await zooms('arch, both in the corners', s, a, b, true);
}

/** A point of the first slide in its design units (the preview shows 1.3 slides, the one in view in the middle). */
const unit = (s, x, y) => { const k = s.r.w / (360 * 1.3); return [s.r.x + s.r.w / 2 + (x - 180) * k, s.r.y + s.r.h / 2 + (y - 225) * k]; };

// A plain box, and its title under the photos.
{
  const s = await open('New keys');
  const beside = [[s.x0 - 10, s.mid[1]], [s.x1 + 10, s.mid[1]], [s.mid[0], s.y1 + 10], [s.mid[0], s.y0 - 10]];
  let off = null;
  for (const p of beside) if (inside(s, p) && (await at(p)) !== s.slot) { off = p; break; }
  if (off) await zooms('plain box, one finger just off it, one on', s, off, s.mid, true);
  else check('plain box: a point just off it', false);
  await zooms('plain box, both on', s, [s.mid[0] - 30, s.mid[1]], [s.mid[0] + 30, s.mid[1]], true);
  const word = unit(s, 80, 384);
  check('plain box: the title is off the photo', (await at(word)) !== s.slot);
  await zooms('first finger on words off the photo, second on the photo', s, word, s.mid, true);
  await zooms('both fingers off the photo', s, word, unit(s, 260, 420), false);
}

// Words over a photo that fills the picture.
{
  const s = await open('Window seat');
  const word = unit(s, 180, 396);
  await zooms('one finger on words over the photo, one on the photo', s, word, s.mid, true);
  await zooms('photo first, words second', s, s.mid, word, true);
}

check('no page errors', !errors.length, errors.join(' | ').slice(0, 200));
await close();
console.log(st.bad ? `${st.bad} of ${st.n} failed` : `all ${st.n} ok`);
process.exit(st.bad ? 1 : 0);
