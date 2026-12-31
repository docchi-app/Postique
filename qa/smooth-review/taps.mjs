// Job 1 of review 4: every tap on a card opens the RIGHT template, with the right first picture and never an empty one.
//   URL=<build> [REFS=<branch build>] W=390 H=844 [OFF=1: a build with the template page off] node qa/smooth-review/taps.mjs early opening scroll moving later editor draft sweep:0/2 …
// SIDE=creator does the same on the Creator side. REFS: the build whose ready-made pictures say what each first picture is (main has none).
import { phone, touch } from './lib.mjs';
import { seed } from '../drafts-lib.mjs';
const { URL: U, REFS = U, W = 390, H = 844, SIDE = 'personal', OFF, CPU } = process.env;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0, n = 0;
const say = (ok, t) => { n++; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };
const init = `(${() => {
  const thumb = (s) => { try { const w = s.naturalWidth || s.width, h = s.naturalHeight || s.height; if (!w || !h) return null; const g = new OffscreenCanvas(16, 20).getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, 16, 20); const d = g.getImageData(0, 0, 16, 20).data; let a = 0; for (let i = 3; i < d.length; i += 4) a += d[i]; return a < 16 * 20 * 128 ? null : [...d]; } catch { return null; } };
  window.__thumb = thumb;
  window.__dist = (a, b) => a && b ? a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length : 999;
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight - 30 && r.bottom > 60 && r.left < innerWidth && r.right > 0; };
  // What a card shows right now: its canvas if it has taken over, else its ready-made picture or its thumb.
  window.__shows = (e) => { const c = e.querySelector('canvas:not(.ghost)'), live = e.querySelector('.live'), im = e.querySelector('img.poster, img.cr-thumb'); const t = c && !c.hasAttribute('data-blank') && live?.classList.contains('ready') ? thumb(c) : null; return t ?? (im?.complete ? thumb(im) : null); };
  window.__seen = () => [...document.querySelectorAll('.card')].filter((e) => !e.closest('.tp') && seen(e));
  // Every frame: is a page's picture, or a Home card, empty?
  window.__watch = () => { const w = (window.__w = { page: 0, pageEmpty: 0, home: 0, homeEmpty: 0, ids: {}, on: true }); let last = performance.now(); const f = () => { if (!w.on) return; const t = performance.now(), d = t - last; last = t; const p = document.querySelector('.tp'); if (p && p.offsetHeight) { w.page++; const c = [...p.querySelectorAll('.tp-copy canvas, .tp-slide:first-child canvas, .tp-live canvas:not(.ghost)')]; if (!c.some((x) => thumb(x))) w.pageEmpty += d; } else if (!document.querySelector('.editor')) { w.home++; const e = __seen().filter((x) => !__shows(x)); if (e.length) { w.homeEmpty += d; for (const x of e) { const k = x.dataset.tid ?? x.dataset.rid; w.ids[k] = Math.round((w.ids[k] || 0) + d); }; } } requestAnimationFrame(f); }; requestAnimationFrame(f); };
}})()`;
// What each template's first picture is.
const R = await phone({ url: REFS, w: 390, h: 844, side: SIDE, init });
const ref = await R.p.evaluate(async () => Object.fromEntries((await Promise.all([...document.querySelectorAll('.grid .card')].map(async (e) => { const im = e.querySelector('img.poster'); if (!im) return null; const i = new Image(); i.src = im.src; await i.decode(); return [e.dataset.tid, __thumb(i)]; }))).filter(Boolean)));
await R.b.close();
console.log(`${U} ${W}x${H} ${SIDE}: ${Object.keys(ref).length} first pictures known`);
const start = (o = {}) => phone({ url: U, w: +W, h: +H, dpr: 2, side: SIDE, init, cpu: +CPU || 0, ...o });
const tap = async (x, at) => { await touch(x.cdp, 'touchStart', [{ x: at.x, y: at.y }]); await wait(40); await touch(x.cdp, 'touchEnd'); };
/** The card under a point, or a card's middle on screen. */
const at = (x, id) => x.p.evaluate((id) => { const pick = () => { for (let y = innerHeight * 0.45; y < innerHeight - 130; y += 25) for (const x of [0.27, 0.73]) { const c = document.elementFromPoint(innerWidth * x, y)?.closest('.card[data-tid]'); if (c) return [c, innerWidth * x, y]; } return []; }; const [e, px, py] = id ? [document.querySelector(`.card[data-tid="${id}"]`)] : pick(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: px ?? r.x + r.width / 2, y: py ?? Math.min(innerHeight - 110, Math.max(130, r.y + r.height / 2)), id: e.dataset.tid, name: e.querySelector('.card-name').textContent, blank: !!e.querySelector('canvas[data-blank]') || !e.querySelector('.live.ready'), y0: scrollY, was: __shows(e) }; }, id);
const over = (x, p) => x.p.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y)?.closest('.card'); return e ? { id: e.dataset.tid ?? e.dataset.rid, name: e.querySelector('.card-name').textContent, was: __shows(e), y0: scrollY } : null; }, p);
/** After a tap on `c`: what is open, and is it right? */
async function opened(x, c, what) {
  if (OFF) {
    await x.p.waitForSelector('.editor.v2 .a-sheet', { timeout: 15000 }).catch(() => {}); await wait(700);
    const t = await x.p.evaluate(() => ({ title: document.querySelector('.title-name')?.textContent, dev: localStorage.getItem('postique.dev.page'), what: document.querySelector('.tp') ? 'page' : document.querySelector('.editor') ? 'editor' : 'home', tp: !!document.querySelector('.tp'), pic: __thumb(document.querySelector('.v2-prev .preview canvas:not(.ghost)') ?? {}) !== null }));
    return say(t.title === c.name && !t.tp && t.pic, `${what}: ${c.id} "${c.name}" -> editor "${t.title}", picture ${t.pic}, now on ${t.what}`);
  }
  await x.p.waitForSelector('.tp', { timeout: 6000 }).catch(() => {});
  const copy = await x.p.evaluate((was) => { const c = document.querySelector('.tp-copy canvas'); return c && was ? Math.round(__dist(__thumb(c), was)) : null; }, c.was);
  await wait(1500);
  const r = await x.p.evaluate(([ref, id]) => { __w.on = false; const p = document.querySelector('.tp'); if (!p) return null; const t = __thumb(p.querySelector('.tp-slide:first-child canvas, .tp-live canvas:not(.ghost)') ?? {}); const list = Object.entries(ref).map(([k, v]) => [k, Math.round(__dist(t, v))]).sort((a, b) => a[1] - b[1]); return { name: p.querySelector('.tp-bar-name').textContent, left: p.querySelector('.tp-strip')?.scrollLeft ?? 0, count: p.querySelector('.tp-count')?.textContent ?? '', empty: !t, near: list[0], own: list.find((e) => e[0] === id)?.[1] ?? null, w: __w }; }, [ref, c.id]);
  if (!r) return say(false, `${what}: ${c.id}: no page opened`);
  const right = r.name === c.name && !r.empty && r.left < 2 && r.w.pageEmpty === 0 && (r.own === null || r.near[0] === c.id || r.own <= r.near[1] + 2);
  say(right, `${what}: ${c.id}${c.blank ? ' (not live yet)' : ''} -> "${r.name}" ${r.count}, first picture off by ${r.own ?? 'no ready-made one'}${r.near[0] !== c.id ? ` (nearest ${r.near})` : ''}, flying picture off by ${copy}, empty ${Math.round(r.w.pageEmpty)} ms of ${r.w.page} frames`);
}
/** Back until Home shows; the same place, and no empty card on the way. */
async function home(x, y, what) {
  await x.p.evaluate(() => __watch());
  for (let i = 0; i < 4 && (await x.p.evaluate(() => !!document.querySelector('.tp, .editor'))); i++) { await x.p.evaluate(() => (document.querySelector('.editor .v2-back') ?? document.querySelector('.tp-back')).click()); await wait(500); }
  await wait(500);
  const r = await x.p.evaluate(() => { __w.on = false; return { y: scrollY, up: !!document.querySelector('.tp, .editor'), n: __seen().length, w: __w }; });
  say(!r.up && Math.abs(r.y - y) < 2 && r.w.homeEmpty === 0, `${what}: Home at ${Math.round(r.y)} (was ${Math.round(y)}), ${r.n} cards on screen, a card empty for ${Math.round(r.w.homeEmpty)} ms ${JSON.stringify(r.w.ids)}`);
}
const go = async (x, id, what) => { let c = await at(x, id); if (c.id !== (await over(x, c))?.id) { console.log(`     ${what}: ${id} was not under the finger, moved it there`); await put(x, id); await wait(100); c = await at(x, id); } await x.p.evaluate(() => __watch()); await tap(x, c); await opened(x, c, what); return c; };
const flick = async (x, dist, ms = 90) => { const x0 = W / 2, y0 = H * 0.75; await touch(x.cdp, 'touchStart', [{ x: x0, y: y0 }]); for (let i = 1; i <= 6; i++) { await touch(x.cdp, 'touchMove', [{ x: x0, y: y0 - (dist * i) / 6 }]); await wait(ms / 6); } await touch(x.cdp, 'touchEnd'); };
const still = (x) => x.p.evaluate(async () => { let y = -1, k = 0; while (k < 3) { if (scrollY === y) k++; else k = 0; y = scrollY; await new Promise(requestAnimationFrame); } return y; });
const ids = (x) => x.p.evaluate(() => [...document.querySelectorAll('.card[data-tid]')].map((e) => e.dataset.tid));
const put = (x, id) => x.p.evaluate((id) => { const e = document.querySelector(`.grid .card[data-tid="${id}"]`), r = e.getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - innerHeight / 2); }, id);
const DO = {
  // a. As soon as the cards are there, then again once live; d. Back and another card.
  async early(x) {
    let c = await go(x, null, 'tap at once'); if (OFF) return;
    await home(x, c.y0, 'back'); await wait(6000);
    c = await go(x, null, 'tap when live'); await home(x, c.y0, 'back');
    const all = await ids(x); await put(x, all[7]); await wait(300); c = await go(x, all[7], 'tap 0.3 s after a jump'); await home(x, c.y0, 'back'); c = await go(x, all[8], 'another card right after back'); await home(x, c.y0, 'back');
  },
  // b. Straight after a fast scroll, and while it still runs (the scroll itself opens nothing).
  async scroll(x) {
    await wait(1500);
    for (let i = 0; i < 6; i++) {
      await flick(x, H * 0.5, 80); await still(x);
      say(!(await x.p.evaluate(() => !!document.querySelector('.tp'))), `fast scroll ${i + 1} opened nothing`);
      const c = await go(x, null, `straight after fast scroll ${i + 1}`); await home(x, c.y0, 'back');
    }
  },
  async moving(x) {
    await wait(1500);
    for (const lag of [20, 60, 120, 250, 60, 120]) {
      await flick(x, H * 0.55, 70); await wait(lag);
      const y1 = await x.p.evaluate(() => scrollY), pt = { x: W * 0.27, y: H * 0.5 }; await x.p.evaluate(() => __watch());
      const y2 = await x.p.evaluate(() => scrollY); await touch(x.cdp, 'touchStart', [pt]); const c = await over(x, pt); await wait(40); await touch(x.cdp, 'touchEnd'); await wait(700);
      const up = await x.p.evaluate(() => !!document.querySelector('.tp'));
      console.log(`     ${lag} ms after the lift: ${y2 !== y1 ? 'still moving' : 'at rest'} (${Math.round(y1)} -> ${Math.round(y2)}), ${up ? 'a page opened' : 'nothing opened'}`);
      if (up) { await opened(x, { ...c, was: null }, 'tap while moving'); await home(x, c.y0, 'back'); }
      await still(x);
    }
  },
  // c. A card tapped while it shows a later slide.
  async later(x) {
    await wait(5000);
    for (let i = 0, k = 0; i < 12 && k < 4; i++) {
      const id = await x.p.evaluate(async (ref) => { const end = performance.now() + 9000; const near = __seen().filter((e) => { const r = e.getBoundingClientRect(); return ref[e.dataset.tid] && r.top > 40 && r.top + r.height / 2 < innerHeight - 120; }); while (performance.now() < end) { for (const e of near) { const c = e.querySelector('canvas:not(.ghost)'); const d = __dist(__shows(e), ref[e.dataset.tid]); if (c && d > 25) { const was = JSON.stringify(__shows(e)); await new Promise((r) => setTimeout(r, 250)); if (JSON.stringify(__shows(e)) === was) return e.dataset.tid; } } await new Promise((r) => setTimeout(r, 60)); } return null; }, ref);
      if (id) { k++; const c = await go(x, id, 'on a later slide'); await home(x, c.y0, 'back'); await wait(2500); }
      await x.p.evaluate(() => scrollBy(0, 420)); await wait(1500);
    }
  },
  // e. Home from the editor, and from an opened draft.
  async editor(x) {
    await wait(2500); const all = await ids(x); await put(x, all[4]); await wait(800);
    const c = await go(x, all[4], 'before the editor');
    await x.p.locator('.tp-use').tap(); await x.p.waitForSelector('.editor.v2 .a-sheet'); await wait(1200);
    say((await x.p.locator('.title-name').textContent()) === c.name, `Use opens "${c.name}"`);
    await home(x, c.y0, 'from the editor'); await go(x, all[5], 'after the editor');
  },
  async draft(x) {
    await seed(x.p, [{ id: 'r4', tplId: 'w5-album', updatedAgo: 0 }]); await x.p.reload(); await x.p.waitForSelector('.dr .dc-open'); await wait(2500);
    const y = await x.p.evaluate(() => scrollY); await x.p.locator('.dr .dc-open').first().tap(); await x.p.waitForSelector('.editor.v2 .a-sheet'); await wait(1500);
    await home(x, y, 'from a draft'); const all = await ids(x); await put(x, all[2]); await wait(200); const c = await go(x, all[2], 'after a draft'); await home(x, c.y0, 'back');
  },
  // Every card once.
  async sweep(x, part) {
    const [k, of] = part.split('/').map(Number), all = await ids(x); await wait(1000);
    for (let i = 0; i < all.length; i++) { if (i % of !== k) continue; await put(x, all[i]); await wait(i % 4 < 2 ? 150 : 1200); const c = await at(x, all[i]); await x.p.evaluate(() => __watch()); await tap(x, c); await opened(x, c, 'sweep'); await home(x, c.y0, 'back'); }
  },
};
for (const a of process.argv.slice(2)) {
  const [k, part] = a.split(':');
  console.log(`-- ${a}`);
  const x = await start(k === 'opening' ? { opening: true } : {});
  try {
    if (k === 'opening') { const t = await x.p.evaluate(async () => { const had = !!document.getElementById('opening'), t0 = performance.now(); while (document.getElementById('opening')) await new Promise(requestAnimationFrame); return [had, Math.round(performance.now() - t0)]; }); console.log('     opening seen, gone after', ...t); await DO.early(x); }
    else await DO[k](x, part);
  } catch (e) { say(false, `${a}: ${String(e).slice(0, 200)}`); }
  say(!x.errs.length, `no page errors ${x.errs.slice(0, 2).join(' | ').slice(0, 200)}`);
  await x.b.close();
}
console.log(`${n - bad}/${n} ok`);
