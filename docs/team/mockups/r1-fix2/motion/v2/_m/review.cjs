// node review.cjs <clipsDir> <outMp4> : builds the owner review MP4 (9:16, 720x1280, <= 60 s): 8 templates once (varied frames), then Offer at Calm / Lively / Bold.
// Labels (template · frame · look · intensity) are rendered to PNG with Playwright (Devanagari-safe) and overlaid by ffmpeg.
const { chromium } = require('playwright'); const { execFileSync } = require('child_process'); const fs = require('fs'), path = require('path');
const dir = process.argv[2], out = process.argv[3], tmp = path.join(path.dirname(out), '_rv'); fs.mkdirSync(tmp, { recursive: true });
const FN = { scallopc: 'scalloped circle', tag: 'gift tag', circle: 'circle', deckle: 'torn edge', print: 'polaroid', garland: 'garland', roundel: 'roundel', stack: 'card stack', stamp: 'postage stamp', arch: 'arch', rounded: 'rounded', scallop: 'scalloped' };
const TN = { newin: 'New in', offer: 'Offer', restock: 'Restock', prices: 'Price list', love: 'Customer love', ba: 'Before/after', fest: 'Festival', reel: 'Product Reel' };
const REV = [['newin', 'scallopc', 'elegant', 1], ['offer', 'tag', 'bold', 1], ['restock', 'circle', 'elegant', 3], ['prices', 'deckle', 'bold', 3], ['love', 'print', 'elegant', 1], ['ba', 'deckle', 'bold', 1], ['fest', 'garland', 'elegant', 3], ['reel', 'stack', 'bold', 1]];
const list = REV.map(([t, f, s, n]) => ({ f: `${t}-${f}-${s}-${n}item.mp4`, t, fr: f, s, i: 'lively' }));
for (const i of ['calm', 'lively', 'bold']) list.push({ f: `offer-tag-bold-1item${i === 'lively' ? '' : '-' + i}.mp4`, t: 'offer', fr: 'tag', s: 'bold', i, row: 1 });
const cap = (x) => x[0].toUpperCase() + x.slice(1);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 720, height: 96 } }); const segs = [];
  for (const [n, c] of list.entries()) {
    const html = `<body style="margin:0;background:#111;font:600 30px/1.2 'Inter Tight',system-ui,sans-serif;color:#fff;display:flex;flex-direction:column;justify-content:center;height:96px;padding:0 36px"><div>${TN[c.t]} · ${FN[c.fr]} · ${cap(c.s)} · <span style="color:#ffcf6b">${cap(c.i)}</span></div><div style="font-weight:500;font-size:20px;opacity:.6;margin-top:4px">${c.row ? 'Offer, same move at three energies' : `Clip ${n + 1} of 8`}</div></body>`;
    await p.setContent(html); const png = path.join(tmp, `l${n}.png`); await p.screenshot({ path: png });
    const seg = path.join(tmp, `s${n}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, c.f), '-i', png, '-filter_complex', '[0:v]scale=612:1088,pad=720:1280:54:100:color=0x111111[a];[a][1:v]overlay=0:0', '-r', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p', '-an', seg]);
    segs.push(seg);
  }
  await b.close(); fs.writeFileSync(path.join(tmp, 'list.txt'), segs.map((s) => `file '${s}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', out]);
  console.log('ok', out, (fs.statSync(out).size / 1e6).toFixed(2) + ' MB');
})();
