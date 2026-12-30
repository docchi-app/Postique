#!/usr/bin/env node
/*
 * Faults two testers found using the app for the first time (docs/team/features/first-time-2-ui.md), with touch.
 *   URL=http://localhost:5173 node qa/first-time-2-ui.mjs [parts…]     (dev server; default: all parts)
 *   SHOTS=dir   also saves pictures there
 */
import './shell-on.mjs';
import { anyway } from './anyway.mjs';
import { addPhotos, clearDb, launch, makeChecker, openCard, readDb } from './drafts-lib.mjs';

process.env.PAGE = '0';
const URL_ = process.env.URL || 'http://localhost:5173';
const SHOTS = process.env.SHOTS;
const { st, check } = makeChecker();
const parts = {};

async function withApp(fn, { w = 390, h = 844 } = {}) {
  const L = await launch({ w, h });
  try {
    const p = L.page;
    p.setDefaultTimeout(20000);
    // Downloads are not wanted on disk; the app only needs the click.
    await p.addInitScript(() => (HTMLAnchorElement.prototype.click = function () {}));
    await p.goto(URL_);
    await p.waitForSelector('.grid .card');
    await fn(p);
    check('no page errors', !L.errors.length, L.errors.slice(0, 2).join(' | ').slice(0, 200));
  } catch (e) {
    check('the part ran to its end', false, String(e.message ?? e).split('\n')[0].slice(0, 200));
  } finally {
    await L.close();
  }
}
const shot = (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/${name}.png` });
const card = (name) => new RegExp(`^${name}$`);

/** Editor → Preview → Save to phone, past the example-words reminder. */
async function toSheet(p) {
  await p.locator('.v2-top .v2-preview').click();
  await p.locator('.pv-actions button.primary').click();
  await anyway(p);
}

// The result of a save shows each picture in its own shape.
parts.sheet = async () => {
  for (const [w, h] of [[390, 844], [360, 800]]) {
    await withApp(
      async (p) => {
        await openCard(p, card('Festive card'));
        await addPhotos(p, 1);
        await toSheet(p);
        await p.locator('.sheet .result img').waitFor({ timeout: 40000 });
        await p.waitForTimeout(900);
        const r = await p.locator('.sheet .result img').evaluate((i) => ({ box: i.offsetWidth / i.offsetHeight, file: i.naturalWidth / i.naturalHeight, w: i.offsetWidth, room: i.parentElement.clientWidth }));
        check(`${w}: a 4:5 post is shown whole`, Math.abs(r.box - r.file) < 0.01 && r.w <= r.room, `shown ${r.box.toFixed(3)} of ${r.file.toFixed(3)}, ${r.w} of ${r.room} px`);
        await shot(p, `sheet-${w}`);
      },
      { w, h },
    );
  }
  await withApp(async (p) => {
    await openCard(p, card('Trip ticket'));
    await addPhotos(p, 1);
    await toSheet(p);
    await p.locator('.sheet .result img').waitFor({ timeout: 40000 });
    await p.waitForTimeout(900);
    const r = await p.locator('.sheet .result img').evaluate((i) => [i.offsetWidth, i.offsetHeight]);
    check('a 9:16 post looks as before', r[0] === 247 && r[1] === 439, r.join('x'));
  });
};

const want = process.argv.slice(2);
for (const [name, fn] of Object.entries(parts)) {
  if (want.length && !want.includes(name)) continue;
  console.log(`— ${name}`);
  await fn();
}
console.log(`${st.n - st.bad}/${st.n} passed`);
process.exit(st.bad ? 1 : 0);
