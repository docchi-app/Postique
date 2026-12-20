// node mrender.cjs jobs.json outdir [check|video|stills] : M0 motion renderer (Playwright + ffmpeg). Run from a copy of business-templates _renderer/ with these files added.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const FPS = 30;
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2])), out = process.argv[3], mode = process.argv[4] || 'video'; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('  pageerror:', e.message)); p.on('console', (m) => { if (/FIT|IMG/.test(m.text())) console.log('  console:', m.text()); });
  await p.goto('file://' + path.resolve(__dirname, 'm2.html')); await p.evaluate(() => document.fonts.ready);
  const REP = {};
  for (const j of jobs) {
    const info = await p.evaluate((j) => window.mbuild(j), j); const { W, H, T, N, total } = info; const clip = { x: 0, y: 0, width: W, height: H };
    if (mode === 'check') {
      const R = { T, N, total, frames: [] };
      for (let f = 0; f < N; f++) {
        const times = [['settle', f * T + 0.8 * T], ['m1', f * T + (f ? 0.5 : 1.2)], ['m2', f * T + (f ? 0.8 : 1.5)], ['m3', f * T + (f ? 1.2 : 1.9)], ['m4', f * T + (f ? 1.8 : 2.6)]]; const fr = {};
        for (const [n, t] of times) { const r = await p.evaluate((t) => window.mcheck(t), t);
          const ok = n === 'settle' ? r.pass : (!r.unsafe.length && !r.overlap.length && !r.onPhoto.length && r.loud <= 1 && r.minFs >= 25.9 && !r.fit.length);
          fr[n] = { ok, minFs: r.minFs, loud: r.loud, unsafe: r.unsafe, overlap: r.overlap, onPhoto: r.onPhoto, fit: r.fit }; }
        R.frames.push(fr); }
      await p.evaluate(() => window.mpose(0)); const a = await p.screenshot({ clip, type: 'png' });
      await p.evaluate((t) => window.mpose(t), total); const z = await p.screenshot({ clip, type: 'png' });
      R.seamIdentical = a.equals(z); R.pass = R.seamIdentical && R.frames.every((f) => Object.values(f).every((x) => x.ok));
      REP[j.out] = R; console.log(R.pass ? 'PASS' : 'FAIL', j.out, 'T', T, 'N', N, 'seam', R.seamIdentical);
      if (!R.pass) R.frames.forEach((f, i) => Object.entries(f).forEach(([n, x]) => { if (!x.ok) console.log('   ', i, n, JSON.stringify({ u: x.unsafe, o: x.overlap, p: x.onPhoto, l: x.loud, m: x.minFs, f: x.fit })); }));
      continue;
    }
    if (mode === 'stills') { // settle frame + 6 motion frames per frame
      const dir = path.join(out, j.out.replace(/\.mp4$/, '')); fs.mkdirSync(dir, { recursive: true });
      const ts = j.stillTimes || [0, 0.3, 0.6, 0.9, 1.2, 0.62 * T, T - 0.15, total];
      for (const t of ts) { await p.evaluate((t) => window.mpose(t), t); await p.screenshot({ clip, type: 'jpeg', quality: 86, path: path.join(dir, `t${String(Math.round(t * 1000)).padStart(5, '0')}.jpg`) }); }
      console.log('stills', j.out); continue;
    }
    const file = path.join(out, j.out), n = Math.round(total * FPS);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(j.crf || 27), '-maxrate', '5M', '-bufsize', '10M',
      '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-an', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < n; i++) { await p.evaluate((t) => window.mpose(t), i / FPS); const buf = await p.screenshot({ clip, type: 'jpeg', quality: 92 }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r));
    console.log('ok', j.out, total + 's', (fs.statSync(file).size / 1e6).toFixed(2) + ' MB');
  }
  if (process.env.REPORT) fs.writeFileSync(process.env.REPORT, JSON.stringify(REP, null, 1));
  await b.close();
})();
