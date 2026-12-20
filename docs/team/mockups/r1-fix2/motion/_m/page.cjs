// node page.js <vidDir> <checkReport.json> <outMotionDir> : copies clips, extracts phone-real frames, writes index.html + report.json
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const [vid, repf, out] = process.argv.slice(2); const REP = JSON.parse(fs.readFileSync(repf));
const TPL = [['newin', 'New in', 'k1 Gulmohar Bakes (Hinglish)', '9:16: 3 frames x 4 s = 12 s. 4:5: slide 1 of the carousel, 5 s'], ['offer', 'Offer', 'k2 Neel Threads (English)', '1 frame, 5 s'],
  ['restock', 'Restock', 'k3 मेहर स्टूडियो (Hindi)', '1 frame, 5 s'], ['prices', 'Price list', 'k1 Gulmohar Bakes (Hinglish)', '1 frame, 5 s'],
  ['love', 'Customer love', 'k2 Neel Threads (English)', '9:16: 3 quotes x 4 s = 12 s. 4:5: slide 1, 5 s'], ['ba', 'Before / after', 'k3 मेहर स्टूडियो (Hindi)', '9:16: 3 pairs x 4 s = 12 s. 4:5: slide 1, 5 s'],
  ['fest', 'Festival + order', 'k1 Gulmohar Bakes (Hinglish)', '1 frame, 5 s'], ['reel', 'Product Reel', 'k2 Neel Threads (English)', '3 beats x 4 s = 12 s (both formats)']];
for (const d of ['clips', 'checks', 'frames']) fs.mkdirSync(path.join(out, d), { recursive: true });
const sz = (f) => fs.statSync(f).size, mb = (b) => (b / 1e6).toFixed(2);
const meta = {}; let cards = '';
for (const [id, name, kit, len] of TPL) {
  let col = '';
  for (const fn of ['9x16', '4x5']) for (const st of ['elegant', 'bold']) {
    const f = `${id}-${fn}-${st}.mp4`, src = path.join(vid, f); fs.copyFileSync(src, path.join(out, 'clips', f));
    const dur = +execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 ${src}`).toString(), T = dur;
    const key = `3-${id}-${fn}-${st}`, r = REP[key];
    meta[f] = { bytes: sz(src), mb: +mb(sz(src)), seconds: +dur.toFixed(2), checkPass: r.pass, seamIdentical: r.seamIdentical, frames: r.N, perFrameSeconds: r.T };
    const ts = [0, 0.4, 0.8, 1.2, 0.62 * r.T, T - 0.03].map((t) => Math.min(t, dur - 0.04));
    ts.forEach((t, i) => execSync(`ffmpeg -y -loglevel error -ss ${t.toFixed(2)} -i ${src} -frames:v 1 -vf scale=${fn === '9x16' ? 180 : 216}:-2 -q:v 4 ${path.join(out, 'frames', f.replace('.mp4', '') + '-' + i + '.jpg')}`));
    col += `<figure class="v${fn.replace("x","")}"><div class="phone"><video src="clips/${f}" muted loop playsinline autoplay preload="none" poster="frames/${f.replace('.mp4', '')}-4.jpg"></video></div>
<figcaption><b>${fn.replace('x', ':')} · ${st}</b> · ${dur.toFixed(1)} s · ${mb(sz(src))} MB · ${r.pass ? 'checks pass' : 'CHECK FAIL'} · loop seam ${r.seamIdentical ? 'identical' : 'DIFFERS'}</figcaption>
<div class="strip">${ts.map((_, i) => `<img loading="lazy" src="frames/${f.replace('.mp4', '')}-${i}.jpg" alt="">`).join('')}</div></figure>`;
  }
  cards += `<section><h2>${name}</h2><p class="k">${kit} · ${len}</p><div class="row">${col}</div></section>`;
}
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ clips: meta, checks: REP }, null, 1));
const tot = Object.values(meta).reduce((a, m) => a + m.bytes, 0), mx = Math.max(...Object.values(meta).map((m) => m.mb));
fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Creator R1 fix-2: motion review (M0)</title>
<style>body{margin:0;font:15px/1.45 system-ui,sans-serif;background:#16130f;color:#eee;padding:20px}h1{font-size:22px;margin:0 0 6px}h2{margin:34px 0 0;font-size:19px}.k{color:#aaa;margin:2px 0 12px}
.lead{max-width:760px;color:#ccc}.row{display:flex;gap:18px;overflow-x:auto;padding-bottom:12px}figure{margin:0;flex:none}figure.v916{width:210px}figure.v45{width:250px}
.phone{background:#000;border-radius:26px;padding:7px;box-shadow:0 0 0 2px #444}.phone video{width:100%;display:block;border-radius:20px;background:#222}figcaption{font-size:12px;color:#bbb;margin:6px 0 4px}
.strip{display:flex;gap:3px}.strip img{width:calc(16.6% - 3px);border-radius:3px}</style></head><body>
<h1>Creator R1 fix-2: motion samples (M0, for Design DA then owner)</h1>
<p class="lead">32 clips: 8 templates × 9:16 and 4:5 × Elegant and Bold, 3 items, 3 fake kits (k3 is Hindi). Enter ≈ 1.2 s, calm hold with a ≤ 5.5 % Ken Burns, one loud moment per frame (stamp punch or price pop), several frames cut to each other in 0.3 s with the kicker/WhatsApp line held still (Design DA fix), and only the loop end fades back to the static brand layer so the last frame equals the first (loop seam checked pixel by pixel). 4:5 carousels show slide 1 only (one clip per slide in the build). Largest file ${mx} MB, all ${mb(tot)} MB together. No audio. Frame strips: 0 s, 0.4, 0.8, 1.2, hold, last frame.</p>${cards}</body></html>`);
console.log('page ok', mb(tot), 'MB total, max', mx);
