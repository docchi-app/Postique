#!/usr/bin/env node
/*
 * Tap targets of the wave-0 templates, with every photo spot empty (the grey "+" the editor shows once a person has added a
 * photo or two) and with samples: a tap at the middle and near the four corners of each rotated print must pick that print's
 * slot, a tap just outside its frame must not pick it, and on a circle (the CD, the avatar) a tap in the corner of the circle's
 * box (outside the circle) must pick nothing.
 *
 *   node qa/wave0-taps.mjs      (env URL, default http://localhost:5173; the dev server serving qa/harness.html)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext()).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());

let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};
/** A point of a print in its own frame (u, v from the centre) as a point of the strip: rotate, then move. */
const at = (cx, cy, rot, u, v) => [cx + u * Math.cos(rot) - v * Math.sin(rot), cy + u * Math.sin(rot) + v * Math.cos(rot)];

// Dump: [slot, cx, cy, w, h, rot] (the border is 8 units: the photo is inside it; same numbers as src/templates/wave0/dump.ts).
const X = 360;
// A variable-slide carousel numbers its photo slots cover, end, then the pages (src/engine/seq.ts), so print n (reading order) is slot SLOT[n].
const SLOT = [0, 3, 4, 5, 6, 7, 1, 2];
const printOf = (slot) => SLOT.indexOf(slot);
const prints = [
  [0, 172, 188, 232, 248, -0.035],
  [1, X + 128, 176, 184, 216, -0.05],
  [2, X + 264, 232, 136, 168, 0.07],
  [3, X + 184, 360, 256, 128, -0.025],
  [4, 2 * X + 180, 160, 296, 192, 0.03],
  [5, 2 * X + 104, 344, 128, 152, -0.06],
  [6, 3 * X + 112, 152, 152, 176, -0.06],
  [7, 3 * X + 256, 168, 144, 168, 0.06],
];
for (const mode of ['ph', 'sample']) {
  const use = mode === 'ph' ? Array(8).fill('ph') : [];
  for (const [print, cx, cy, w, h, rot] of prints) {
    const slot = SLOT[print];
    // Points 80% of the way to each corner of the photo (inside the border) and the middle. Where another print sits on top, skip.
    const inner = [[0, 0], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * (w / 2 - 14), b * (h / 2 - 14)])];
    const pts = inner.map(([u, v]) => at(cx, cy, rot, u, v));
    const got = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ id: 'w0-dump', use }, pts]);
    // A point may be under a later (higher) print: that is correct, and only slot differences from the stack order are allowed.
    const ok = got.every((g, i) => g === slot || (printOf(g) > print && !(i === 0)));
    check(`dump print ${print + 1} (${mode}): middle and corners`, got[0] === slot && ok, got.join(','));
    // Just outside the frame (past the border by 10 units): never this slot.
    const out = [[w / 2 + 10, 0], [-w / 2 - 10, 0], [0, h / 2 + 10], [0, -h / 2 - 10]].map(([u, v]) => at(cx, cy, rot, u, v));
    const g2 = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ id: 'w0-dump', use }, out]);
    check(`dump print ${print + 1} (${mode}): outside the frame is not this print`, g2.every((g) => g !== slot), g2.join(','));
  }
}
// Wrapped: the CD on the cover (slot 0, centre (180, ~218), r from the code) and the small one on the outro.
for (const mode of ['ph', 'sample']) {
  const use = mode === 'ph' ? Array(4).fill('ph') : [];
  const g = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ id: 'w0-wrapped', use }, [[180, 200], [180 - 60, 200], [180 + 60, 200], [180 - 100, 120], [180 + 100, 120], [180 - 100, 280], [180, 330]]]);
  check(`wrapped cover CD (${mode}): middle and rim points pick slot 1`, g[0] === 0 && g[1] === 0 && g[2] === 0, g.join(','));
  check(`wrapped cover CD (${mode}): the corners of its box (outside the circle) pick nothing`, g[3] === -1 && g[4] === -1, g.join(','));
}
// Tips: the avatars (slot 0): cover (40, 40, r16) and the follow card (SW*4 + 24 + 40, 450 - 24 - 40, r24).
{
  const c = [[40, 40], [40 + 14, 40], [40 - 14, 40], [40 - 15, 40 - 15]];
  const g = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ id: 'w0-tips' }, c]);
  check('tips cover avatar: middle and rim pick the photo, the box corner does not', g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === -1, g.join(','));
  const f = [[1440 + 64, 386], [1440 + 64 + 20, 386], [1440 + 64 - 22, 386 - 22]];
  const g2 = await page.evaluate(([a, p]) => window.qa.hits(a, p), [{ id: 'w0-tips' }, f]);
  check('tips follow-card avatar: middle and rim pick the photo, the box corner does not', g2[0] === 0 && g2[1] === 0 && g2[2] === -1, g2.join(','));
}
check('no console errors', errors.length === 0, errors.slice(0, 2).join(' | '));
await browser.close();
process.exit(bad ? 1 : 0);
