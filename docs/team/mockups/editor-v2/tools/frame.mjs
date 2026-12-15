// Puts each raw screenshot in a phone frame (and a drawn keyboard under the keyboard states) → OUT/<dir>/NN-name.png
import { chromium } from './lib.mjs';
import fs from 'node:fs';
import path from 'node:path';
const RAW = process.argv[2] || 'shots/raw';
const OUT = process.argv[3] || 'shots/framed';
const kbHtml = (w, h) => {
  const rows = [['q','w','e','r','t','y','u','i','o','p'],['a','s','d','f','g','h','j','k','l'],['⇧','z','x','c','v','b','n','m','⌫']];
  const kh = Math.round((h - 44 - 14) / 4);
  return `<div class="kb" style="height:${h}px;width:${w}px"><div class="sug"><span>diwali</span><span>dump</span><span>dumps</span></div>` +
    rows.map((r, i) => `<div class="kr" style="height:${kh}px;padding:0 ${i === 1 ? 18 : 4}px">${r.map((k) => `<b class="${'⇧⌫'.includes(k) ? 'wide' : ''}">${k}</b>`).join('')}</div>`).join('') +
    `<div class="kr" style="height:${kh}px;padding:0 4px"><b class="wide">?123</b><b>,</b><b class="space">English</b><b>.</b><b class="go">↵</b></div></div>`;
};
const page0 = (img, w, h, kb, kind) => `<!doctype html><meta charset=utf-8><style>
*{box-sizing:border-box}html,body{margin:0;background:transparent}
.wrap{display:inline-block;padding:${kind === 'wide' ? 0 : 0}px;background:transparent}
.phone{width:${w + 26}px;height:${h + 26}px;background:#050506;border-radius:${kind === 'wide' ? 14 : 44}px;padding:13px;box-shadow:0 0 0 2px #2c2c30, 0 0 0 3px #111}
.screen{width:${w}px;height:${h}px;border-radius:${kind === 'wide' ? 4 : 32}px;overflow:hidden;position:relative;background:#0b0b0c}
.screen img{display:block;width:${w}px}
.kb{position:absolute;left:0;bottom:0;background:#1b1c1f;display:flex;flex-direction:column;font-family:system-ui,sans-serif;color:#e8eaed}
.sug{height:44px;display:flex;align-items:center;justify-content:space-around;font-size:15px;border-bottom:1px solid #2a2b2f}
.kr{display:flex;gap:5px;align-items:center;justify-content:center}
.kr b{flex:1;height:78%;display:grid;place-items:center;background:#34363b;border-radius:8px;font-weight:400;font-size:18px}
.kr b.wide{flex:1.5;background:#2a2c30}.kr b.space{flex:5}.kr b.go{flex:1.5;background:#d7ff3d;color:#0b0b0c}
</style><div class="wrap"><div class="phone"><div class="screen"><img src="${img}">${kb ? kbHtml(w, kb) : ''}</div></div></div>`;
const browser = await chromium.launch({ args: ['--no-sandbox'] });
for (const dir of fs.readdirSync(RAW)) {
  fs.mkdirSync(`${OUT}/${dir}`, { recursive: true });
  for (const f of fs.readdirSync(`${RAW}/${dir}`).filter((x) => x.endsWith('.png'))) {
    const src = path.resolve(`${RAW}/${dir}/${f}`);
    const buf = fs.readFileSync(src);
    const pw = buf.readUInt32BE(16), ph = buf.readUInt32BE(20);
    const wide = f.startsWith('09');
    const sc = wide ? 1 : 2;
    const w = pw / sc, h0 = ph / sc;
    const isKb = /kb/.test(f);
    const kbH = isKb ? (w === 360 ? 240 : 300) : 0;
    const h = h0 + kbH;
    const ctx = await browser.newContext({ viewport: { width: Math.ceil(w + 26), height: Math.ceil(h + 26) }, deviceScaleFactor: wide ? 1 : 2 });
    const p = await ctx.newPage();
    await p.setContent(page0('data:image/png;base64,' + buf.toString('base64'), w, h, kbH, wide ? 'wide' : 'phone'));
    await p.waitForTimeout(150);
    await p.screenshot({ path: `${OUT}/${dir}/${f}`, omitBackground: true });
    await ctx.close();
    console.log(dir, f);
  }
}
await browser.close();
