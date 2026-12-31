/* Twelve pictures of the app opening at 4x CPU: URL=<built site> OUT=/tmp/open.png node qa/open-film.mjs (never commit the picture) */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const c = await ctx.newCDPSession(p);
await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const shots = []; let t0 = 0;
c.on('Page.screencastFrame', (e) => { t0 ||= e.metadata.timestamp; shots.push([e.metadata.timestamp - t0, e.data]); c.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
await c.send('Page.startScreencast', { format: 'jpeg', quality: 50, maxWidth: 206 });
await p.goto(process.env.URL); await p.waitForTimeout(4500); await c.send('Page.stopScreencast');
console.log(shots.length, shots.map((s) => s[0].toFixed(2)).join(' '));
const want = [0, .2, .4, .6, .8, 1, 1.3, 1.6, 2, 2.4, 2.8, 3.4]; const pick = want.map((w) => shots.filter((s) => s[0] <= w).at(-1)); const q = await b.newPage({ viewport: { width: 1260, height: 970 } });
await q.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px;font:12px sans-serif">' + pick.map((s, i) => `<div>${want[i]}s (${s[0].toFixed(2)})<br><img width=206 src="data:image/jpeg;base64,${s[1]}"></div>`).join('')); await q.waitForTimeout(300); await q.screenshot({ path: process.env.OUT || 'open.png' }); await b.close();
