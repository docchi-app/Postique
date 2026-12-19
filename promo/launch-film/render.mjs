// Frame-exact renderer: steps t = n/30 through window.renderFrame(t), screenshots each frame with headless Chromium, pipes PNGs to ffmpeg.
// usage: node render.mjs <variant 30|15> <beats.json> <appFramesDir> <out-video.mp4> [--stills=1.0,2.5,..  --still-dir=DIR]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); let chromium; try { chromium = require('playwright').chromium; } catch { chromium = require(path.join(process.env.NODE_PATH || '/usr/lib/node_modules', 'playwright')).chromium; }
const [variant, beatsJson, framesDir, outVideo, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.map(a => a.replace(/^--/, '').split('=')));
const ROOT = path.dirname(new URL(import.meta.url).pathname), TLJ = JSON.parse(fs.readFileSync(ROOT + '/timeline.json'));
const FPS = 30, DUR = TLJ.variants[variant].beats * 60 / TLJ.bpm, NF = Math.round(DUR * FPS), SUB = [-1 / 60, 0, 1 / 60];   // 3 sub-frames per output frame (180-degree-ish shutter blend)
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.jpg': 'image/jpeg', '.png': 'image/png' };
const map = u => u === '/' ? ROOT + '/film/index.html' : u === '/beats.json' ? beatsJson : u.startsWith('/frames/') ? framesDir + u.slice(7) : u.startsWith('/fonts/') ? ROOT + u : u === '/timeline.json' ? ROOT + u : u.startsWith('/footage/') ? ROOT + u : ROOT + '/film' + u;
const srv = http.createServer((q, r) => { const f = map(q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(0);
const port = srv.address().port;
const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
pg.on('pageerror', e => console.log('PAGEERR', e.message)); pg.on('console', m => m.type() === 'error' && console.log('CONSOLE', m.text()));
await pg.goto(`http://127.0.0.1:${port}/`); await pg.waitForFunction('window.__ready===true');
if (opt.stills) { fs.mkdirSync(opt['still-dir'], { recursive: true }); for (const s of opt.stills.split(',')) { await pg.evaluate(([t, v]) => renderFrame(t, v, t), [+s, variant]); await pg.screenshot({ path: `${opt['still-dir']}/t${(+s).toFixed(2)}.png` }); } await b.close(); srv.close(); process.exit(0); }
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS * 3), '-i', '-', '-vf', "tmix=frames=3:weights='1 2 1',select='eq(mod(n,3),2)',setpts=N/30/TB", '-r', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', outVideo], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let n = 0; n < NF; n++) {
  // sub-frames blend motion of the camera/type; the chat-bubble pop is evaluated at the frozen output time tf in all three, so it never ghosts
  for (const o of SUB) {
    await pg.evaluate(([t, v, tf]) => renderFrame(t, v, tf), [Math.max(0, n / FPS + o), variant, n / FPS]);
    const png = await pg.screenshot({ type: 'png' });
    if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
  }
  if (n % 45 === 0) console.log('frame', n, '/', NF);
}
ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); srv.close(); console.log('done', outVideo);
