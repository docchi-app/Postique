#!/usr/bin/env node
/*
 * Words at the edges of the picture: the corner handle is whole and takes a finger all over, still sizes the words, and a narrower
 * box grows away from the words next to it without a jump. Against the dev server, the parts can run side by side (3 at most):
 *   npx vite --port 5199 ; URL=http://localhost:5199 node qa/word-edges.mjs 360|412 album|story [grow]     (SHOTS=<dir outside the repo>)
 * 412 runs in Hindi.
 */
import './shell-on.mjs';
import { launch, makeChecker, openCard, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const w = Number(process.argv[2] || 360);
const part = process.argv[3] || 'album';
const [h, lang] = w === 360 ? [640, 'en'] : [915, 'hi'];
const { page, errors, close } = await launch({ w, h, dpr: process.env.SHOTS ? 2 : 1, lang });
const cdp = await page.context().newCDPSession(page);
const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
const pause = (ms) => page.waitForTimeout(ms);
const ok = (t, good, extra) => check(`${w} ${lang} ${part}: ${t}`, good, extra);
const rect = (q) => page.evaluate((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, q);
const ring = () => rect('.v2-outline.words');
const shot = (n) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${n}-${part}-${w}.png` });
/** `each`: asked after every step of the finger. */
const drag = async (x, y, dx, dy, each, steps = 10) => {
  const seen = [];
  await touch('touchStart', [x, y]);
  for (let i = 1; i <= steps; i++) {
    await touch('touchMove', [x + (dx * i) / steps, y + (dy * i) / steps]);
    await pause(35);
    if (each) seen.push(await each());
  }
  await touch('touchEnd');
  await pause(900);
  return seen;
};
/** The corner handle: is each point of its 44 px its own, and is all of the dot in view? */
const corner = () =>
  page.evaluate(() => {
    const [grip, knob] = ['.w-grip.size', '.w-knob.size'].map((q) => document.querySelector(q));
    if (!grip || !knob) return { hit: 0, of: 1, size: 'none' };
    const g = grip.getBoundingClientRect();
    let [hit, of] = [0, 0];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) (of++, document.elementFromPoint(g.x + 1 + ((g.width - 2) * i) / 8, g.y + 1 + ((g.height - 2) * j) / 8) === grip && hit++);
    const k = knob.getBoundingClientRect();
    let cut = k.x < 0 || k.right > innerWidth;
    for (let e = knob.parentElement; e; e = e.parentElement) {
      const r = e.getBoundingClientRect();
      if (e !== document.body && e !== document.documentElement && getComputedStyle(e).overflowX !== 'visible' && (k.x < r.x || k.right > r.right || k.y < r.y || k.bottom > r.bottom)) cut = 'by ' + (e.className || e.tagName);
    }
    knob.style.pointerEvents = 'auto';
    const z = grip.style.pointerEvents;
    grip.style.pointerEvents = 'none';
    for (const [x, y] of [[0.5, 0.05], [0.5, 0.95], [0.05, 0.5], [0.95, 0.5]]) if (document.elementFromPoint(k.x + k.width * x, k.y + k.height * y) !== knob) cut ||= 'under ' + (document.elementFromPoint(k.x + k.width * x, k.y + k.height * y)?.className || 'nothing');
    grip.style.pointerEvents = z;
    knob.style.pointerEvents = '';
    const a = { x: g.x + g.width / 2, y: g.y + g.height / 2 };
    return { hit, of, cut, size: `${g.width.toFixed(0)}x${g.height.toFixed(0)}`, ...a };
  });

await page.goto(URL_);
await page.evaluate(() => (localStorage.setItem('postique.flags', '{"ladderPrefetch":false}'), localStorage.setItem('postique.dev.hooks', '1')));
await page.reload();
await page.waitForSelector('.grid .card');
await openCard(page, part === 'album' ? /^(Album pages|एल्बम के पन्ने)$/ : new RegExp(process.env.CARD || '^(Birthday wish|बर्थडे विश)$'));
await page.locator('.v2-bar .v2-tool:nth-child(2)').click();
await pause(900);
await page.evaluate(() => document.activeElement?.blur());
await pause(600);
let r = await ring();
await page.touchscreen.tap(r.cx, r.cy);
await pause(500);
await page.evaluate(() => document.activeElement?.blur());
await pause(900);

const far = w * 1.5;
if (process.argv[4] !== 'grow') for (const [name, dx, dy] of [['bottom', 0, far], ['bottom right', far, far], ['right', far, -far / 3], ['top right', far, -far], ['top left', -far, -far], ['bottom left', -far, far]]) {
  r = await ring();
  await drag(r.cx, r.cy, dx, dy);
  const c = await corner();
  ok(`${name}: the corner handle is whole`, c.hit === c.of && !c.cut, `${c.size}, ${c.hit} of ${c.of} points${c.cut ? ', dot cut ' + c.cut : ''}`);
  await shot('corner-' + name.replace(' ', '-'));
  const was = await ring();
  if (!c.x) continue;
  // towards the middle of the words is smaller, whichever corner it is on
  await drag(c.x, c.y, (was.cx - c.x) * 0.3, (was.cy - c.y) * 0.3);
  const now = await ring();
  ok(`${name}: it makes the words smaller`, now.w < was.w * 0.95, `${was.w.toFixed(0)} to ${now.w.toFixed(0)}`);
  await page.locator('.v2-hist button').first().click();
  await pause(700);
}
// One field above or below another, pulled narrower by its side handle.
const pick = async (key) => {
  await page.locator(`.v2 [data-key="${key}"]`).first().focus();
  await pause(300);
  await page.evaluate(() => document.activeElement?.blur());
  await pause(900);
};
const [title, other] = part === 'album' ? ['title', 'date'] : (process.env.KEYS || 'name,note').split(',');
await page.locator(`.v2 [data-key="${title}"]`).first().fill(lang === 'hi' ? 'चार अच्छे दिन साथ' : 'Four good days out');
await pick(other);
const pic = await rect('.preview');
const middle = { x: pic.cx, y: pic.cy };
r = await ring();
await drag(r.cx, r.cy, middle.x - r.cx, middle.y - r.cy);
const still = await ring();
await pick(title);
for (const side of ['above', 'below']) {
  r = await ring();
  const y = side === 'above' ? still.y - 5 - r.h / 2 : still.y + still.h + 5 + r.h / 2;
  await drag(r.cx, r.cy, middle.x - r.cx, y - r.cy);
  const was = await ring();
  const g = await rect('.w-grip.right');
  // the saved picture and the ring go by the same place, so the ring tells where the rows are
  const seen = await drag(g.x + 8, g.cy, -was.w * (part === 'album' ? 0.55 : 0.4), 0, ring, 24);
  const now = await ring();
  await shot('grow-' + side);
  const [rows, edge] = [now.h / was.h, (q) => (side === 'above' ? q.y + q.h : q.y)];
  ok(`${side} other words: more rows`, rows > 1.6, `${was.h.toFixed(0)} to ${now.h.toFixed(0)}`);
  ok(`${side} other words: it grows away from them`, Math.abs(edge(now) - edge(was)) < 1.5, `edge ${edge(was).toFixed(1)} to ${edge(now).toFixed(1)}`);
  ok(`${side} other words: that edge never moves under the finger, the let-go changes nothing`, seen.every((q) => Math.abs(edge(q) - edge(was)) < 1.5) && Math.abs(seen.at(-1).h - now.h) < 1.5);
  await page.locator('.v2-hist button').first().click();
  await pause(900);
}
ok('no page errors', !errors.length, errors.slice(0, 2).join(' | '));
await close();
console.log(st.bad ? `${st.bad} failed` : 'all passed');
process.exit(st.bad ? 1 : 0);
