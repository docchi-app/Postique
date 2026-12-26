#!/usr/bin/env node
/* node qa/design-engine/choose-faults.mjs [case,case]: what choose.ts does when a worker dies, a photo cannot be read or the finder does not answer. Each case in a page of its own, three at a time. About a minute. */
import { finderFiles, openShow } from './page.mjs';
const want = process.argv[2]?.split(',');

/** In the page: photos, a race against the clock, and a Worker that the case can hold up (`rank`, `face`: called with each message to or from it). */
const kit = async () => {
  Object.defineProperty(navigator, 'connection', { value: undefined, configurable: true });
  const W = window.Worker;
  const t = (window.t = { rankers: [], rank: null, face: null, back: null });
  window.Worker = class extends W {
    constructor(u, o) { super(u, o); this.face = String(u).includes('face-worker'); if (String(u).includes('choose.worker')) { t.rankers.push(this); this.n = t.rankers.length; } }
    postMessage(m, l) { const f = this.face ? m.id && t.face : this.n && m.ids && t.rank; if (f) f(this, () => super.postMessage(m, l)); else super.postMessage(m, l); }
    set onmessage(fn) { super.onmessage = (e) => (this.n && t.back ? t.back(this, () => fn(e)) : fn(e)); }
  };
  Object.assign(t, await import('/src/engine/design/choose.ts'));
  const { loadFiles } = await import('/src/engine/photo.ts');
  const { FACES } = await import('/qa/design-engine/faces.ts');
  t.D = (await import('/src/templates/designs/index.ts')).DESIGNS;
  const { seqFor } = await import('/src/engine/design/rank.ts');
  /** How many designs hold `n` photos. */
  window.fits = (d, n) => !!seqFor(d, n);
  window.fit = (n) => t.D.filter((d) => fits(d, n)).length;
  window.FIT = fit(5);
  if (FIT < 13) throw new Error(`only ${FIT} designs hold 5 photos`);
  t.open = async (n, from = 0) => loadFiles(await Promise.all(FACES.slice(from, from + n).map(async (f) => new File([await (await fetch(`/qa/design-engine/faces/${f.id}.jpg`)).blob()], 'p.jpg', { type: 'image/jpeg' }))));
  t.wait = (ms) => new Promise((r) => setTimeout(r, ms));
  t.by = (p, ms) => Promise.race([Promise.resolve(p).then((v) => ({ v }), (e) => ({ no: String(e?.message ?? e) })), t.wait(ms).then(() => ({ never: true }))]);
  t.faces = (ph) => ph.map((p) => p.info.faces.length).join();
};
const cases = {
  '1 worker goes silent once': [async () => {
    t.rank = (w, go) => { if (w.n > 1) go(); };
    const c = t.chooseDesigns(await t.open(5), t.D);
    const [f, l, n] = await Promise.all([t.by(c.first, 30000), t.by(c.list, 30000), t.by(c.next(), 30000)]);
    return [f.v && l.v?.[0] === f.v && n.v === f.v && l.v.length === FIT && c.took.worker && t.rankers.length === 2, { never: !!f.never, list: l.v?.length, workers: t.rankers.length }];
  }],
  '1 worker goes silent after the first post': [async () => {
    let seen = false;
    t.back = (w, go) => { if (w.n > 1 || !seen) go(); };
    const c = t.chooseDesigns(await t.open(5), t.D);
    const f = await t.by(c.first, 30000);
    seen = true;
    const l = await t.by(c.list, 30000);
    return [f.v && l.v?.[0] === f.v && l.v.length === FIT && t.rankers.length === 2, { never: !!l.never, list: l.v?.length, workers: t.rankers.length }];
  }],
  '1 worker always silent': [async () => {
    t.rank = () => {};
    const c = t.chooseDesigns(await t.open(5), t.D);
    const all = await Promise.all([c.first, c.list, c.next()].map((p) => t.by(p, 40000)));
    return [all.every((r) => r.no) && t.rankers.length === 2, all];
  }],
  '1 six times slower: no false alarm': [async () => {
    // Every message comes as much later as if the worker had needed six times as long since the one before.
    let q = Promise.resolve(); let was = 0; let longest = 0;
    t.rank = (w, go) => { was = performance.now(); go(); };
    t.back = (w, go) => { if (!was) return go(); const now = performance.now(); const gap = now - was; was = now; longest = Math.max(longest, gap); q = q.then(() => t.wait(gap * 5)).then(go); };
    const c = t.chooseDesigns(await t.open(20), t.D, 99);
    const l = await t.by(c.list, 60000);
    return [l.v?.length > 0 && t.rankers.length === 1, { list: l.v?.length, workers: t.rankers.length, longestStep: Math.round(longest), rank: Math.round(c.took.rank) }];
  }],
  '2 crash while one run reads, another starts': [async () => {
    const [a, b] = [await t.open(5), await t.open(5, 5)];
    const B0 = t.chooseDesigns(b, t.D); await B0.list;
    t.face = (w, go) => setTimeout(go, 1200);
    const A = t.chooseDesigns(a, t.D);
    await t.wait(300);
    const old = t.rankers.at(-1); old.terminate(); old.onerror(new ErrorEvent('error'));
    const B = t.chooseDesigns(b, t.D);
    const [x, y] = [await t.by(B.list, 15000), await t.by(A.list, 8000)];
    return [x.v?.length === FIT && y.v?.length === FIT && A.took.worker, { A: y.v?.length ?? y, B: x.v?.length ?? x }];
  }],
  '3 photos that cannot be read': [async () => {
    const ph = await t.open(6);
    ph[3].src = { slice: () => ({ arrayBuffer: () => Promise.reject(new DOMException('gone', 'NotReadableError')) }) };
    const c = t.chooseDesigns([null, ...ph], t.D);
    const l = await t.by(c.list, 15000);
    const used = l.v?.map((d) => [...new Set([...d.order, ...d.unused])].sort().join());
    const ok = l.v?.length > 0 && used.every((u) => u === '1,2,3,5,6') && c.lost?.join() === '0,4' && !c.few;
    // One that can be read, and only designs for more; then none at all.
    const d = t.chooseDesigns([null, ph[0], ph[3]], t.D.filter((x) => !fits(x, 1)));
    const e = t.chooseDesigns([null, ph[3]], t.D);
    const none = await t.by(e.first, 15000);
    const [f, m, n] = [await t.by(d.first, 15000), await t.by(d.list, 15000), await t.by(d.next(), 15000)];
    return [ok && d.few === false && e.few === true && none.v === null && f.v === null && m.v?.length === 0 && n.v === null && d.lost.join() === '0,2', { list: l.v?.length ?? l, lost: c.lost, used: used?.[0], few: d.few, first: f }];
  }],
  '4 no finder: every photo counted, each time': [async () => {
    const ph = await t.open(5);
    const a = t.chooseDesigns(ph, t.D);
    await t.by(a.first, 15000);
    const c = t.chooseDesigns(ph, t.D);
    await t.by(c.first, 15000);
    return [a.took.late === 5 && c.took.late === 5, { first: a.took.late, again: c.took.late }];
  }, true],
  '4 slow line: every photo counted': [async () => {
    Object.defineProperty(navigator, 'connection', { value: { effectiveType: '3g' }, configurable: true });
    const ph = await t.open(5);
    const a = t.chooseDesigns(ph, t.D);
    await t.by(a.first, 15000);
    return [a.took.late === 5, { late: a.took.late }];
  }],
  '5 late faces are asked for again': [async () => {
    let slow = true;
    t.face = (w, go) => setTimeout(go, slow ? 6000 : 0);
    const ph = await t.open(5);
    const a = t.chooseDesigns(ph, t.D);
    await t.by(a.first, 15000);
    const before = t.faces(ph);
    slow = false;
    await t.wait(4500);
    const still = t.faces(ph) === before && ph.every((p) => p.info.refine === 'late');
    const c = t.chooseDesigns(ph, t.D);
    // What is on screen stays until the new post is given.
    let moved = false;
    let given = false;
    void c.first.then(() => (given = true));
    while (!given) { if (t.faces(ph) !== before) moved = true; await t.wait(1); }
    await c.list;
    const again = t.chooseDesigns(ph, t.D);
    await again.list;
    return [a.took.late === 5 && still && !moved && c.took.late === 0 && ph.every((p) => p.info.refine === 'done' && p.info.faces.length) && again.took.late === 0, { first: a.took.late, still, moved, second: c.took.late, faces: t.faces(ph), third: again.took.late }];
  }],
  '6 warm start offline, then online': [async () => {
    t.prepare();
    await t.wait(1500);
    await window.online();
    const ph = await t.open(5);
    const c = t.chooseDesigns(ph, t.D);
    await t.by(c.first, 15000);
    return [c.took.late === 0 && ph.every((p) => p.info.faces.length), { late: c.took.late, faces: t.faces(ph) }];
  }, true],
};
Object.assign(cases, { 'next: all different, then the first again': [async () => {
  const c = t.chooseDesigns(await t.open(7), t.D);
  const got = [];
  const n = fit(7);
  for (let i = 0; i <= n; i++) got.push((await c.next()).design.id);
  return [n >= 14 && new Set(got.slice(0, n)).size === n && got[n] === got[0], { fit: n, different: new Set(got.slice(0, n)).size }];
}] });
/** "Arrange again" fails and stops as choosing does. `t.press`: one press on the first design for 7 photos. */
const post = async () => {
  t.ph = await t.open(7);
  t.c = await t.chooseDesigns(t.ph, t.D).first;
  t.press = (photos = t.ph) => t.arrangeAgain(t.c.design, t.c.seq, photos, [], t.c.order, [t.c.order], 1);
  t.good = JSON.stringify(await t.press().done);
  t.same = (r) => t.good.includes('order') && JSON.stringify(r.v) === t.good;
};
Object.assign(cases, {
  'again 1 worker silent once, then always': [async () => {
    const n = t.rankers.length;
    t.rank = (w, go) => { if (w.n > n) go(); };
    const once = await t.by(t.press().done, 30000);
    t.rank = () => {};
    const never = await t.by(t.press().done, 40000);
    t.rank = null;
    const after = await t.by(t.press().done, 10000);
    return [t.same(once) && !!never.no && t.same(after) && t.rankers.length >= n + 2, { once, never, workers: t.rankers.length }];
  }, false, post],
  'again 2 worker dies: the page does it': [async () => {
    t.rank = (w) => { w.terminate(); w.onerror(new ErrorEvent('error')); };
    const r = await t.by(t.press().done, 15000);
    return [t.same(r), r];
  }, false, post],
  'again 3 stopped: null at once, the next press works': [async () => {
    const from = performance.now();
    const p = t.press();
    setTimeout(() => p.cancel(), 5);
    const r = await t.by(p.done, 10000);
    const ms = Math.round(performance.now() - from);
    const q = t.press();
    q.cancel();
    const [now, next] = [await t.by(q.done, 1000), await t.by(t.press().done, 10000)];
    return [r.v === null && ms < 100 && now.v === null && t.same(next) && t.rankers.length === 1, { ms, now, next }];
  }, false, post],
  'again 4 copies the person dragged are not read again': [async () => {
    let read = 0;
    const draw = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function (...a) { read++; return draw.apply(this, a); };
    const r = await t.by(t.press(t.ph.map((p) => ({ ...p }))).done, 10000);
    return [t.same(r) && !read, { read }];
  }, false, post],
});
let bad = 0;
const queue = Object.entries(cases).filter(([n]) => !want || want.some((w) => n.startsWith(w)));
await Promise.all([0, 1, 2].map(async () => {
  for (let q = queue.shift(); q; q = queue.shift()) {
    const [name, [go, offline, before]] = q;
    const { page, close } = await openShow();
    try {
      await finderFiles(page);
      if (offline) await page.route('**/face-worker.js*', (r) => r.abort());
      await page.exposeFunction('online', () => page.unroute('**/face-worker.js*'));
      await page.evaluate(kit);
      if (before) await page.evaluate(before);
      const [ok, said] = await page.evaluate(go);
      if (!ok) bad++;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${JSON.stringify(said)}`);
    } catch (e) {
      bad++;
      console.log(`FAIL ${name}: ${e.message.split('\n')[0]}`);
    } finally {
      await close();
    }
  }
}));
process.exit(bad ? 1 : 0);
