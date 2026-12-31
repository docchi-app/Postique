// Second review, job 3. The opening as a contact sheet, 16 pictures close together: URL=<built site> OUT=file.png [CPU=4] [FONTS=ms the font files are held back] [FROM=s STEP=s] node qa/smooth-review/film.mjs
import { writeFileSync } from 'node:fs';
import { chromium } from './lib.mjs';
const { URL: U, OUT, CPU = 4, FONTS = 0, FROM = 0, STEP = 0.25 } = process.env;
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
let held = 0; if (+FONTS) await ctx.route((u) => /\.(woff2?|ttf|otf)(\?|$)/.test(u.href) || /fonts\.googleapis/.test(u.host), async (r) => { held++; await new Promise((x) => setTimeout(x, +FONTS)); await r.continue().catch(() => {}); });
await c.send('Emulation.setCPUThrottlingRate', { rate: +CPU });
const shots = []; let t0 = 0; c.on('Page.screencastFrame', (e) => { t0 ||= e.metadata.timestamp; shots.push([e.metadata.timestamp - t0, e.data]); c.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
await c.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 206 });
await p.goto(U, { waitUntil: 'commit' }); const st = []; const end = Date.now() + (+FROM + 16 * STEP) * 1000 + 700;
while (Date.now() < end) { st.push(await p.evaluate(() => { const s = [...document.querySelectorAll('.card')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0; }); return [document.getElementById('opening') ? 'O' : 'H', s.length, s.filter((e) => e.querySelector('.live.pictured, .live.ready')).length, s.filter((e) => e.querySelector('.live.ready')).length].join('/'); }).catch(() => '-')); await p.waitForTimeout(150); }
await c.send('Page.stopScreencast'); console.log('opening or Home / cards / with a picture / live:', st.filter((x, i) => x !== st[i - 1]).join(' '), 'fonts held', held);
const q = await b.newPage({ viewport: { width: 1290, height: 700 } }); const cell = []; for (let i = 0; i < 16; i++) { const w = +FROM + i * STEP, s = shots.filter((x) => x[0] <= w).at(-1) ?? shots[0]; cell.push(`<div>${w.toFixed(2)} (${s[0].toFixed(2)})<br><img width=157 src="data:image/jpeg;base64,${s[1]}"></div>`); }
await q.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px;font:11px sans-serif">' + cell.join('')); await q.waitForTimeout(200); writeFileSync(OUT, await q.screenshot({ fullPage: true })); await b.close();
