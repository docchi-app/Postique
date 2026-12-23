import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2], what = process.argv[3] ?? 'strips', tag = process.argv[4] ?? 'r1';
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)));
await p.goto(process.env.URL ?? 'http://localhost:5199/qa/design-engine/proof.html'); await p.waitForFunction(() => window.api, null, { timeout: 60000 });
await p.evaluate(async () => { const { fontsReady } = await import('/src/engine/fonts.ts'); await fontsReady(); });
const jobs = JSON.parse(fs.readFileSync(new URL('./jobs.json', import.meta.url)));
if (what === 'strips') for (const j of jobs) {
  const r = await p.evaluate(async (j) => { const d = api.design(...j.args); const s = await api.strip(d, j.k ?? 1); return { ...s, seq: d.slides.map((x) => x.id).join(' > ') }; }, j);
  fs.writeFileSync(`${out}/${j.args[0]}-${tag}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(j.args[0], r.seq, JSON.stringify(r.j), r.ms + 'ms');
} else console.log(JSON.stringify(await p.evaluate(eval(what)), null, 0).replace(/\},"/g, '},\n"'));
await b.close();
