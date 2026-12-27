#!/usr/bin/env node
/*
 * Cancel while a carousel is being saved. A save is two makes: the slides (they start by themselves on "Save to phone") and "Make a video too".
 * Taps Cancel some time into each and times how long the sheet takes to come back (slides: its one "Save to phone" button; video: the result with the
 * slides). Then: save, cancel, save again, and the files must be byte-equal to a save nobody cancelled; no errors, the draft keeps its photos.
 *   npm run build && npx vite preview --port 4173, then   node qa/cancel-slides.mjs
 *   STUB=1 REPS=0 node qa/cancel-slides.mjs   against the dev server (npx vite, port 5173): the video is made frame by frame, so its bytes are compared too
 * env: URL, REPS (8; 0 = only the file checks), DELAYS (100,500,1000,2000 ms), LIMIT (1000 ms, the longest median that passes), WORST (2500 ms, the longest single answer), TIME_ONLY=1,
 * THROTTLE (1; 6 = a page six times slower, like a weak phone)
 */
import { exposeTranscodeStub, stubSource } from './slowstub.mjs';
import { anyway } from './anyway.mjs';
const STUB = !!process.env.STUB;
if (STUB) process.env.URL = (process.env.URL || 'http://localhost:5173').replace(/\/?$/, '/?vrung=b');
const { launch, home, openCard, addPhotos, readDb, makeChecker } = await import('./drafts-lib.mjs');
const REPS = +(process.env.REPS || 8);
const DELAYS = (process.env.DELAYS || '100,500,1000,2000').split(',').map(Number);
const LIMIT = +(process.env.LIMIT || 1000);
const WORST = +(process.env.WORST || 2500);
const THROTTLE = +(process.env.THROTTLE || 1);
const { st, check } = makeChecker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];

/** In the page: when Cancel was tapped (the input's own time, so a busy main thread counts), when the start or the result showed, and the longest freeze. */
const init = () => {
  window.__c = {};
  addEventListener('click', (e) => {
    const b = e.target.closest?.('button');
    if (b?.closest('.slow-path')) Object.assign(window.__c, { tap: e.timeStamp, handled: performance.now(), pct: document.querySelector('.sheet .making .bl-line2')?.textContent });
    else if (b?.matches('.pv-actions .primary, .sheet .primary.wide, .sheet .video-too')) window.__c = { start: performance.now(), long: 0, video: b.matches('.video-too') };
  }, true);
  new MutationObserver(() => {
    const c = window.__c;
    if (!c.tap || c.end) return;
    const q = (x) => document.querySelector('.sheet ' + x);
    const how = q('.making') ? '' : c.video ? (q('.result video') ? 'result' : q('.video-too') ? 'back' : '') : q('.result') ? 'result' : q('.primary.wide') ? 'back' : '';
    if (how) Object.assign(c, { end: performance.now(), how });
  }).observe(document, { childList: true, subtree: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__c.long = Math.max(window.__c.long || 0, e.duration)))).observe({ type: 'longtask' });
};

async function open() {
  const L = await launch({ init });
  if (STUB) {
    await L.page.addInitScript(stubSource);
    await exposeTranscodeStub(L.page);
  }
  await home(L.page);
  await openCard(L.page, 2);
  await addPhotos(L.page, 7);
  await L.page.click('.v2-top .v2-preview');
  if (THROTTLE > 1) await (await L.ctx.newCDPSession(L.page)).send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  return L;
}
/** Starts the slides: from the preview, or (after a Cancel) with the sheet's one button. */
async function save(page) {
  if (await page.locator('.sheet').count()) return page.click('.sheet .primary.wide');
  await page.click('.pv-actions .primary');
  await anyway(page);
}
/** "Make a video too", on the result of the slides (it comes back when they have been saved). */
const video = (page) => page.click('.sheet .video-too', { timeout: 300000 });

async function cancelAt(page, ms, go = save) {
  await go(page);
  await sleep(ms);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.waitForFunction(() => window.__c.end, null, { timeout: 180000 });
  const c = await page.evaluate(() => window.__c);
  const r = { ms: Math.round(c.end - c.tap), seen: Math.round(c.handled - c.tap), at: Math.round(c.tap - c.start), pct: c.pct, how: c.how, long: Math.round(c.long) };
  if (c.how !== 'back') await sleep(200);
  return r;
}

/**
 * Kind, size and SHA-256 of every file in the result, in order. Desktop Chromium has no H.264, so without STUB the video is recorded in real time and no
 * two takes are alike (not on a build without a cancel either): there it only has to be there and not empty. STUB=1 compares its bytes too.
 */
async function files(page) {
  const t0 = Date.now();
  // Either the slides are done ("Make a video too" is offered) or a video is (already asked for).
  await page.waitForSelector('.sheet .video-too, .sheet .result video', { timeout: 300000 });
  if (!(await page.locator('.sheet .result video').count())) {
    await video(page);
    await page.waitForSelector('.sheet .result video', { timeout: 300000 });
  }
  await page.waitForSelector('.sheet .result, .sheet .warn', { timeout: 300000 });
  console.log(`(this save took ${Math.round((Date.now() - t0) / 1000)} s)`);
  return page.$$eval('.sheet .result img, .sheet .result video', (els, all) =>
    Promise.all(els.map(async (e) => {
      const b = await (await fetch(e.src)).arrayBuffer();
      if (e.tagName === 'VIDEO' && !all) return `VIDEO ${b.byteLength > 100000 ? 'made' : 'EMPTY'}`;
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
      return `${e.tagName} ${b.byteLength} ${[...h].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 16)}`;
    })), STUB);
}

const STAGES = [['slides', save], ['video', video]];
const all = new Map(STAGES.flatMap(([w]) => DELAYS.map((d) => [`${w} ${d}`, []])));
for (const [what, go] of STAGES) for (let i = 0; i < REPS; i++) {
  // A new page each round; the order of the delays turns, so each one is also the first save of a page.
  let L = await open();
  for (let k = 0; k < DELAYS.length; k++) {
    const d = DELAYS[(i + k) % DELAYS.length];
    if (what === 'video' && !(await L.page.locator('.sheet .video-too').count())) await save(L.page);
    if (what === 'video') await L.page.waitForSelector('.sheet .video-too', { timeout: 300000 });
    const r = await cancelAt(L.page, d, go);
    all.get(`${what} ${d}`).push(r);
    console.log(`${what}, round ${i + 1}, ${d} ms: ${r.how} after ${r.ms} ms (tap handled after ${r.seen}, tapped at ${r.at} ms, ${r.pct}; longest freeze ${r.long})`);
    if (r.how !== 'back') {
      errors.push(...L.errors);
      await L.close();
      L = await open();
    }
  }
  errors.push(...L.errors);
  await L.close();
}
for (const [d, rs] of REPS ? all : []) {
  const t = rs.map((r) => r.ms).sort((a, b) => a - b);
  const mid = t[Math.floor(t.length / 2)];
  check(`Cancel ${d} ms into the save: back at the start, ${rs.length} times`, rs.every((r) => r.how === 'back'));
  check(`Cancel ${d} ms into the save: quick`, mid <= LIMIT && t.at(-1) <= WORST, `min ${t[0]}, median ${mid}, max ${t.at(-1)} ms`);
}

if (!process.env.TIME_ONLY) {
  const A = await open();
  await save(A.page);
  const plain = await files(A.page);
  await A.close();
  const A2 = await open();
  await save(A2.page);
  const plain2 = await files(A2.page);
  await A2.close();
  console.log('no cancel      ', plain.join(' | '));
  check('two saves without a cancel are the same files', plain.join() === plain2.join(), plain2.join(' | '));
  for (const [what, go] of STAGES) for (const d of DELAYS) {
    const B = await open();
    const before = await readDb(B.page);
    if (what === 'video') {
      await save(B.page);
      await B.page.waitForSelector('.sheet .video-too', { timeout: 300000 });
    }
    const r = await cancelAt(B.page, d, go);
    check(`${what} ${d} ms: cancelled, no error shown`, r.how === 'back' && (await B.page.locator('.sheet .warn:not(:has-text("WebM"))').count()) === 0);
    // Straight away: whatever the cancelled save left running must not reach into this one.
    await go(B.page);
    const again = await files(B.page);
    check(`${what} ${d} ms: the save after a cancel gives the same files`, again.join() === plain.join(), again.join() === plain.join() ? `${again.length} files` : again.join(' | '));
    const after = await readDb(B.page);
    check(`${what} ${d} ms: the draft is still there with its photos`, after.drafts?.length === 1 && after.photos.length === before.photos.length && after.photos.length === 7, `${after.drafts?.length} draft, ${after.photos?.length} photos`);
    errors.push(...B.errors);
    await B.close();
  }
}
if (!process.env.TIME_ONLY) {
  // The last moment: every file is made and the bar is filling up. Still a cancel, not a result.
  const L = await open();
  await save(L.page);
  await L.page.waitForSelector('.sheet .video-too', { timeout: 300000 });
  await L.page.evaluate(() => {
    const id = setInterval(() => {
      // The loader's second line is "Slide 2 of 5" first, then the percentage.
      if (!(parseInt(/\d+(?=%)/.exec(document.querySelector('.sheet .making .bl-line2')?.textContent ?? '')?.[0]) >= 99)) return;
      clearInterval(id);
      document.querySelector('.slow-path .link')?.click();
    }, 5);
  });
  await video(L.page);
  await L.page.waitForFunction(() => window.__c.end, null, { timeout: 300000 });
  const c = await L.page.evaluate(() => window.__c);
  check('Cancel at the last moment goes back to the start', c.how === 'back', `${c.how}, tapped at ${c.pct}`);
  errors.push(...L.errors);
  await L.close();
}
check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(st.bad ? `FAILED ${st.bad} of ${st.n}` : `all ${st.n} checks passed`);
process.exit(st.bad ? 1 : 0);
