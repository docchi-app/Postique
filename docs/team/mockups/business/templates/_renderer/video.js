// node video.js spec.json : renders frames for a reel, then muxes with the beat track
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
(async () => {
  const V = JSON.parse(fs.readFileSync(process.argv[2])).filter((v) => !process.argv[3] || process.argv[3].split(',').includes(v.name));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('  pageerror:', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'render.html'));
  for (const v of V) {
    const dir = path.join(process.env.FRAMES || path.join(__dirname, 'frames'), v.name); const OUT = process.env.OUT || path.join(__dirname, '..'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const fps = v.fps || 30, n = Math.round(v.dur * fps);
    for (let i = 0; i < n; i++) {
      const t = i / fps;
      await p.evaluate((j) => window.draw(j), { ...v.job, t });
      await p.locator('#c').screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 88 });
    }
    // key frames
    const kd = path.join(OUT, 'reels', 'keys-' + v.name); fs.rmSync(kd, { recursive: true, force: true }); fs.mkdirSync(kd, { recursive: true });
    for (const [lab, t] of v.keys) {
      await p.evaluate((j) => window.draw(j), { ...v.job, t });
      await p.locator('#c').screenshot({ path: path.join(kd, `${String(Math.round(t * 1000)).padStart(5, '0')}__${lab}.jpg`), type: 'jpeg', quality: 90 });
    }
    const out = path.join(OUT, 'reels', v.name + '.webm'); fs.mkdirSync(path.dirname(out), { recursive: true });
    execSync(`ffmpeg -y -loglevel error -framerate ${fps} -i ${dir}/%04d.jpg -ss ${v.start} -t ${v.dur} -i ${v.audio} -vf scale=720:1280:flags=lanczos -c:v libvpx-vp9 -b:v 0 -crf 36 -row-mt 1 -deadline good -cpu-used 4 -c:a libopus -b:a 96k -af "afade=t=in:d=0.05,afade=t=out:st=${v.dur - 0.25}:d=0.25" -shortest ${out}`);
    console.log('ok', v.name, n, 'frames');
  }
  await b.close();
})();
