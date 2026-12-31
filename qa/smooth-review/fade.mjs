// Second review, job 2. Frames of the takeover from the ready-made picture to the live canvas. URL=<built site> OUT=dir [CPU=1] [DAYS=75: the phone's date that many days on] node qa/smooth-review/fade.mjs <id>...
// Writes OUT/fade.json and one jpeg a frame; qa/smooth-review/fade.py makes the contact sheet and the numbers.
import { mkdirSync, writeFileSync } from 'node:fs';
import { phone } from './lib.mjs';
const { URL: U, OUT, CPU } = process.env, ids = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const { b, p, cdp, errs } = await phone({ url: U, dpr: 2, cpu: +CPU || 0, w: 412, h: 915, init: `(${(days) => { if (days) { const D = Date, off = days * 864e5; window.__real = () => D.now(); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off); } static now() { return D.now() + off; } }; } else window.__real = () => Date.now();
  window.__took = []; new MutationObserver((l) => l.forEach((m) => { const c = m.target; if (c.classList?.contains('taken') && !/\btaken\b/.test(m.oldValue || '')) { const card = c.closest('.card'), r = c.getBoundingClientRect(); __took.push({ id: card?.dataset.tid, at: __real(), r: [r.left, r.top, r.width, r.height] }); } })).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
}})(${+process.env.DAYS || 0})` });
const shots = []; let n = 0;
cdp.on('Page.screencastFrame', (e) => { const f = `f${n++}.jpg`; writeFileSync(`${OUT}/${f}`, Buffer.from(e.data, 'base64')); shots.push([e.metadata.timestamp * 1000, f]); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 824, maxHeight: 1830 });
for (const id of ids) { await p.evaluate((id) => { const e = document.querySelector(`[data-tid="${id}"]`); const r = e.getBoundingClientRect(); scrollTo(0, scrollY + r.top - 200); }, id); await p.waitForTimeout(1900); }
await cdp.send('Page.stopScreencast'); writeFileSync(`${OUT}/fade.json`, JSON.stringify({ took: await p.evaluate(() => __took), shots }));
console.log('frames', n, 'took over', (await p.evaluate(() => __took.map((x) => x.id))).join(' '), 'errors', errs.length, errs[0] || ''); await b.close();
