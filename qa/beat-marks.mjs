#!/usr/bin/env node
/*
 * Beat marks on the Music picker (feat/beat-marks): ticks, pulse on every beat, the "beat unclear" note (under the picker, next to the Synced switch).
 *   node qa/beat-marks.mjs OUT     (env URL, default http://localhost:5173 -> dev server `npx vite --port 5173`)
 * Per viewport (360x800 en+hi, 412x915 @2x, 1280x800) on a Personal Flash-cut; 360 hi + 412 also on a Creator reel (cr-offer): Postique song, My song confident,
 * My song unclear, each at the HALF and the FULL detent (shots). Checks: note shown / hidden, box 2px clear, no lime tick outside the box at the start, middle
 * and end of the song (S1/S6), pulse flashes; at 412: a click track measures flash vs sound (analyser tap on the output, S3) and an audible clip (video + sound).
 */
import './shell-on.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fixtures, longSong } from './fixtures/audio/make.mjs';
process.env.URL ||= 'http://localhost:5173';
const { boot, makeChecker } = await import('./music-common.mjs');
const { addPhotos } = await import('./drafts-lib.mjs');
const OUT = process.argv[2] || '/tmp/beat-marks';
fs.mkdirSync(OUT, { recursive: true });
const { check, st } = makeChecker();
const dir = fixtures();
const longMp3 = longSong(dir); // 6 min, synthetic, generated at test time
const noise = path.join(dir, 'ambient-noise.wav');
if (!fs.existsSync(noise)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anoisesrc=d=40:c=brown:r=44100', '-ac', '2', noise]);
// A click track (a 1.5 kHz burst every 0.5 s = 120 BPM): the flash must land on the click you hear.
const clicks = path.join(dir, 'click-120.wav');
if (!fs.existsSync(clicks)) {
  const e = '0.8*sin(2*PI*1500*t)*lt(mod(t\\,0.5)\\,0.04)';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc=${e}|${e}:s=44100:d=40`, clicks]);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Taps the audio output (every node that reaches a context's destination also feeds an analyser and a recorder), before the app loads.
const TAP = () => {
  const orig = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (t, ...a) {
    const r = orig.call(this, t, ...a);
    if (t instanceof AudioDestinationNode) {
      const c = t.context;
      if (!c.__tap) {
        const an = c.createAnalyser();
        an.fftSize = 1024;
        const dest = c.createMediaStreamDestination();
        window.__tap = { an, dest };
        c.__tap = true;
      }
      orig.call(this, window.__tap.an);
      orig.call(this, window.__tap.dest);
    }
    return r;
  };
};

// (The 0-ticks-in-the-middle report was an index bug, not the colour: the thirds' bounds W/3 were fractional, cols[217.33] is undefined. Now whole columns.)
// A tick pixel: pale and not lime. Over transparent ground it is white at ~50 % alpha; over an opaque wave bar (grey #6e6e76) the same tick blends to an opaque light grey,
// which the old scan (alpha < 200 only) missed. The wave itself is 110/255, lime has a low blue channel: both stay out.
const TICKPX = `((d, i) => d[i + 3] > 60 && d[i] > 150 && d[i + 1] > 150 && d[i + 2] > 150)`;
const lime = () =>
  // Lime pixels of the waveform canvas outside the window box (a tick must never stick out past its edge).
  `(() => { const c = document.querySelector('.mu-track canvas'); const x = c.getContext('2d'); const t = c.getBoundingClientRect(); const b = document.querySelector('.mu-box').getBoundingClientRect(); const k = c.width / t.width; const l = Math.round((b.left - t.left) * k), r = Math.round((b.right - t.left) * k); const d = x.getImageData(0, 0, c.width, c.height).data; let out = 0; for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++) { if (px >= l && px < r) continue; const i = (py * c.width + px) * 4; if (d[i + 3] > 100 && d[i] > 180 && d[i + 1] > 230 && d[i + 2] < 120) out++; } return out; })()`;

// Neutral ticks (white ~0.5 alpha, never the opaque grey wave) in the tick band, per canvas column: outside the box at the start / middle / end thirds of the whole track,
// and on the box's 2 px border columns (must be none).
const ticks = () =>
  `(() => { const TICKPX = ${TICKPX}; const c = document.querySelector('.mu-track canvas'); const x = c.getContext('2d'); const t = c.getBoundingClientRect(); const b = document.querySelector('.mu-box').getBoundingClientRect(); const k = c.width / t.width; const l = Math.round((b.left - t.left) * k), r = Math.round((b.right - t.left) * k); const y0 = Math.round(c.height - 15 * k), y1 = Math.round(c.height - 3 * k); const d = x.getImageData(0, y0, c.width, y1 - y0).data; const cols = new Array(c.width).fill(0); for (let py = 0; py < y1 - y0; py++) for (let px = 0; px < c.width; px++) { const i = (py * c.width + px) * 4; if (TICKPX(d, i)) cols[px]++; } const sum = (a, z) => { let n = 0; for (let i = Math.ceil(Math.max(0, a)); i < Math.min(c.width, Math.ceil(z)); i++) if (i < l || i >= r) n += cols[i] > 0 ? 1 : 0; return n; }; const W = c.width, e = Math.round(2 * k); let border = 0; for (let i = l; i < Math.min(W, l + e); i++) border += cols[i] > 0 ? 1 : 0; for (let i = Math.max(0, r - e); i < r; i++) border += cols[i] > 0 ? 1 : 0; return { start: sum(0, W / 3), middle: sum(W / 3, 2 * W / 3), end: sum(2 * W / 3, W), border, l, r, W }; })()`;

// The neutral ticks outside the box as runs of adjacent canvas columns (css px): how many runs, the smallest gap between two runs' starts, and the share of the track width they cover.
const tickRuns = () =>
  `(() => { const TICKPX = ${TICKPX}; const c = document.querySelector('.mu-track canvas'); const x = c.getContext('2d'); const t = c.getBoundingClientRect(); const b = document.querySelector('.mu-box').getBoundingClientRect(); const k = c.width / t.width; const l = Math.round((b.left - t.left) * k), r = Math.round((b.right - t.left) * k); const y0 = Math.round(c.height - 15 * k), y1 = Math.round(c.height - 3 * k); const d = x.getImageData(0, y0, c.width, y1 - y0).data; const on = new Array(c.width).fill(false); for (let py = 0; py < y1 - y0; py++) for (let px = 0; px < c.width; px++) { const i = (py * c.width + px) * 4; if (TICKPX(d, i)) on[px] = true; } const starts = [], ends = []; let cols = 0; for (let px = 0; px < c.width; px++) { if (px >= l && px < r) continue; if (on[px]) { cols++; if (!on[px - 1] || px - 1 === r - 1) starts.push(px); if (!on[px + 1] || px + 1 === l) ends.push(px + 1); } } let min = 1e9, clear = 1e9; for (let i = 1; i < starts.length; i++) { min = Math.min(min, (starts[i] - starts[i - 1]) / k); if (starts[i] > ends[i - 1]) clear = Math.min(clear, (starts[i] - ends[i - 1]) / k); } return { runs: starts.length, minGap: starts.length > 1 ? min : 99, minClear: clear > 1e8 ? 99 : clear, cover: cols / (c.width - (r - l)) }; })()`;

const VIEWS = process.env.ONLY ? [[1280, 800, 1]] : [[360, 800, 2], [412, 915, 2], [1280, 800, 1]];
for (const [w, h, dpr] of VIEWS) {
  for (const lang of w === 360 ? ['en', 'hi'] : ['en']) {
    for (const kind of w === 1280 ? ['personal'] : (w === 412 || lang === 'hi') ? ['personal', 'creator'] : ['personal']) {
      const tag = `${w}x${h} ${lang} ${kind}`;
      if (process.env.TAG && !tag.includes(process.env.TAG)) continue;
      const b = await boot({ w, h, dpr, lang, extra: `(${TAP})();` });
      const { page } = b;
      const shot = (n) => page.screenshot({ path: `${OUT}/${w}-${lang}-${kind}-${n}.png` });
      const detent = () => page.evaluate(() => (document.querySelector('.a-sheet')?.className.match(/\b(half|full)\b/) ?? [])[1] ?? 'none');
      const setDetent = async (want) => {
        if ((await detent()) === 'none' || (await detent()) === want) return;
        await page.locator('.a-head').first().tap();
        await sleep(900);
      };
      if (kind === 'personal') {
        await page.evaluate(() => localStorage.setItem('postique.homeSide', 'personal'));
        await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: lang === 'hi' ? 'फ़्लैश' : 'Flash-cut' }) }).first().click();
        await page.waitForSelector('.editor.v2');
        await sleep(1500);
        await addPhotos(page, 5);
        await page.locator('.v2-tool').nth(1).tap();
        await page.waitForSelector('.mu-tile');
        await page.locator('.mu-tile').first().tap();
      } else {
        // A Creator Offer Reel (cr-offer-reel916), no music yet: Add music -> My songs, the same flow.
        const id = await page.evaluate(async () => {
          const { templateOf } = await import('/src/drafts/codec.ts');
          const { newDraft } = await import('/src/ui/Editor.tsx');
          const { newId } = await import('/src/drafts/store.ts');
          const { saver } = await import('/src/drafts/queue.ts');
          const { JOBS } = await import('/src/creator/jobs.ts');
          const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
          const tpl = templateOf('cr-offer-reel916');
          const d = { ...newDraft(tpl), watermark: false, creator: { job: 'cr-offer', fmt: 'reel916', look: JOBS['cr-offer'].defaults(NEUTRAL_KIT) } };
          const did = newId();
          saver.save(did, d, undefined, 'draft');
          await saver.flush();
          return did;
        });
        await page.reload();
        await page.waitForSelector('.grid .card');
        await sleep(900);
        await page.locator(`.dc[data-draft="${id}"] .dc-open`).tap();
        await page.waitForSelector('.editor.v2', { timeout: 20000 });
        await sleep(1800);
        await page.locator('.editor.v2 button', { hasText: /^(Music|संगीत)$/ }).last().tap();
        await page.waitForSelector('.mu-add');
        await page.locator('.mu-tile').first().tap().catch(() => page.locator('.mu-add').tap());
      }
      await page.waitForSelector('.mu-track', { timeout: 20000 });
      await sleep(1500);
      check(`${tag}: Postique song shows no unclear note`, (await page.locator('.mu-note.warn').count()) === 0);
      for (const d of ['half', 'full']) {
        await setDetent(d);
        await shot(`postique-${d}`);
      }
      const songs = [['confident', `${dir}/s3/punjabi-desi-swag.mp3`], ['unclear', noise]];
      if (w === 412 && kind === 'personal') songs.push(['click', clicks]);
      if (w === 360 && lang === 'en' && kind === 'personal') songs.push(['long', longMp3]); // a 6-minute song: ~745 beats on a ~330 px track
      for (const [name, file] of songs) {
        await page.locator('.mu-btn, .mu-add').first().tap();
        await page.waitForSelector('.ms-sheet');
        await page.locator('.ms-seg [role=tab]').nth(1).tap();
        await sleep(400);
        await page.setInputFiles('.ms-sheet input[type=file]', file);
        if (name === 'long') await page.waitForSelector('.ms-sheet .ms-hit', { timeout: 120000 });
        else await sleep(8000);
        await sleep(name === 'long' ? 2000 : 0);
        await page.locator('.ms-sheet .ms-hit').first().click({ force: true });
        await sleep(500);
        await page.getByRole('button', { name: /^(Use|चुनें)/ }).first().click({ force: true });
        await sleep(1800);
        if (name !== 'click') {
          const note = await page.locator('.mu-note.warn').allInnerTexts();
          const who = await page.locator('.mu-who').innerText();
          check(`${tag}: ${name}: note ${name === 'unclear' ? 'shown' : 'hidden'}`, name === 'unclear' ? note.some((t) => /Beat unclear|बीट साफ़/.test(t)) : note.length === 0, `${who.replace(/\n/g, ' | ')} :: ${note.join(' / ')}`);
          const geo = await page.evaluate(() => { const t = document.querySelector('.mu-track').getBoundingClientRect(); const x = document.querySelector('.mu-box').getBoundingClientRect(); return { l: x.left - t.left, r: t.right - x.right, ov: document.documentElement.scrollWidth <= innerWidth }; });
          check(`${tag}: ${name}: box 2px clear, no overflow`, geo.l >= 1.99 && geo.r >= 1.99 && geo.ov, JSON.stringify(geo));
          // Both detents: the half shot is what the owner sees first; the fold report says where the picker, the switch and the note sit.
          await setDetent('half');
          const fold = await page.evaluate(() => {
            const sc = document.querySelector('.a-sheet > .a-scroll')?.getBoundingClientRect();
            const q = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().bottom) : null; };
            return { scrollBottom: sc ? Math.round(sc.bottom) : null, track: q('.mu-track'), sw: q('.mu-sw'), note: q('.mu-sw ~ .mu-note.warn') };
          });
          console.log(`info ${tag}: ${name} half fold ${JSON.stringify(fold)}`);
          if (kind === 'creator' && fold.scrollBottom) check(`${tag}: ${name}: picker inside the half sheet`, fold.track <= fold.scrollBottom + 0.5, JSON.stringify(fold));
          await shot(`${name}-half`);
          await setDetent('full');
          await shot(`${name}-full`);
        }
        if (name === 'confident') {
          // S1 / S6: no lime tick outside the box at the middle, the start and the end of the song; the start/end shots show the ring and the pulse overlay.
          await setDetent('full');
          const tr = page.locator('.mu-track');
          await tr.focus();
          for (const [where, key, n] of [['middle', 'ArrowRight', 0], ['start', 'ArrowLeft', 60], ['end', 'ArrowRight', 120]]) {
            for (let i = 0; i < n; i++) await page.keyboard.press(key);
            await sleep(300);
            const out = await page.evaluate(lime());
            const geo = await page.evaluate(() => { const t = document.querySelector('.mu-track').getBoundingClientRect(); const x = document.querySelector('.mu-box').getBoundingClientRect(); return { l: x.left - t.left, r: t.right - x.right }; });
            check(`${tag}: box at the ${where}: no lime tick outside it (${out} px), ring 2px clear`, out === 0 && geo.l >= 1.99 && geo.r >= 1.99, JSON.stringify(geo));
            const tk = await page.evaluate(ticks());
            // A third that the box covers entirely has no outside pixels to scan.
            const room = (a, z) => Math.max(0, Math.min(z, tk.l) - a) + Math.max(0, z - Math.max(a, tk.r)) > 12;
            const th = tk.W / 3;
            check(`${tag}: box at the ${where}: neutral ticks outside it at the start / middle / end of the whole track (${tk.start}/${tk.middle}/${tk.end}), none on the border (${tk.border})`, (!room(0, th) || tk.start > 0) && (!room(th, 2 * th) || tk.middle > 0) && (!room(2 * th, tk.W) || tk.end > 0) && tk.border === 0, JSON.stringify(tk));
            await page.locator('.mu-sec').screenshot({ path: `${OUT}/${w}-${lang}-${kind}-edge-${where}.png` });
          }
          for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowLeft');
          await sleep(300);
        }
        if (name === 'long') {
          // A 6-minute song (~745 beats, ~186 bars) on a ~330 px track: the picker thins the ticks, they must stay legible (small ticks gone first, never closer than 2 px,
          // never a solid band) and never touch the box border, with the box at the start, middle and end of the song.
          await setDetent('full');
          const tr = page.locator('.mu-track');
          await tr.focus();
          for (let i = 0; i < 300; i++) await page.keyboard.press('ArrowLeft'); // to the very start first (the box keeps its place from the previous song)
          for (const [where, key, n] of [['start', 'ArrowLeft', 0], ['middle', 'ArrowRight', 90], ['end', 'ArrowRight', 200]]) {
            for (let i = 0; i < n; i++) await page.keyboard.press(key);
            await sleep(300);
            const tk = await page.evaluate(ticks());
            const gp = await page.evaluate(tickRuns());
            const out = await page.evaluate(lime());
            const geo = await page.evaluate(() => { const t = document.querySelector('.mu-track').getBoundingClientRect(); const x = document.querySelector('.mu-box').getBoundingClientRect(); return { l: x.left - t.left, r: t.right - x.right }; });
            check(`${tag}: long song, box at the ${where}: ticks present outside the box (${gp.runs} runs), none on the border (${tk.border}), no lime outside (${out} px), ring 2px clear`, gp.runs >= 8 && tk.border === 0 && out === 0 && geo.l >= 1.99 && geo.r >= 1.99, JSON.stringify({ tk, geo }));
            check(`${tag}: long song, box at the ${where}: ticks legible (nearest two ${gp.minGap.toFixed(1)} px apart, >= 2; clear air between ticks ${gp.minClear.toFixed(2)} px, >= 0.5; ${(gp.cover * 100).toFixed(0)} % of the track width is tick, <= 60 %)`, gp.minGap >= 1.95 && gp.minClear >= 0.49 && gp.cover <= 0.6, JSON.stringify(gp));
            await page.locator('.mu-sec').screenshot({ path: `${OUT}/${w}-${lang}-${kind}-long-${where}.png` });
          }
          for (let i = 0; i < 300; i++) await page.keyboard.press('ArrowLeft');
          await sleep(300);
        }
        if (name === 'confident' && lang === 'en' && kind === 'personal') {
          // The pulse: sample the flash opacity while the Reel plays with sound.
          await page.getByText('♪ Play with music').first().tap().catch(() => {});
          await sleep(600);
          const samples = await page.evaluate(() => new Promise((res) => { const el = document.querySelector('.mu-pulse'); const o = []; const t0 = performance.now(); const f = () => { o.push(+getComputedStyle(el).opacity); if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(o); }; f(); }));
          const peaks = samples.filter((v, i) => v > 0.3 && (samples[i - 1] ?? 0) <= v && (samples[i + 1] ?? 0) < v).length;
          check(`${tag}: pulse flashes while playing (3 s: ${peaks} flashes, max ${Math.max(...samples).toFixed(2)})`, peaks >= 3 && Math.max(...samples) > 0.8);
          if (w === 412) {
            // The audible clip: the section frames + the recorded output of the player, muxed. Frames are timestamped; the audio start is aligned to the first frame.
            const fr = `${OUT}/clip`;
            fs.mkdirSync(fr, { recursive: true });
            const el = page.locator('.mu-sec');
            const rec = page.evaluate(() => new Promise((res) => {
              const r = new MediaRecorder(window.__tap.dest.stream);
              const chunks = [];
              r.ondataavailable = (e) => chunks.push(e.data);
              r.onstop = async () => { const buf = new Uint8Array(await new Blob(chunks).arrayBuffer()); let s = ''; for (const v of buf) s += String.fromCharCode(v); res({ b64: btoa(s), t: performance.timeOrigin + t0 }); };
              const t0 = performance.now();
              r.start();
              setTimeout(() => r.stop(), 3600);
            }));
            const tf0 = Date.now();
            let n = 0;
            while (Date.now() - tf0 < 3400) await el.screenshot({ path: `${fr}/f${String(n++).padStart(3, '0')}.png` });
            const dur = (Date.now() - tf0) / 1000;
            const { b64, t } = await rec;
            fs.writeFileSync(`${fr}/a.webm`, Buffer.from(b64, 'base64'));
            const off = ((tf0 - t) / 1000).toFixed(3); // frames start this long after the audio started
            execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(+(n / dur).toFixed(2)), '-i', `${fr}/f%03d.png`, '-ss', String(Math.max(0, +off)), '-i', `${fr}/a.webm`, '-vf', 'scale=iw:-2', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', `${OUT}/pulse-412-sound.mp4`]);
            const vol = execFileSync('ffmpeg', ['-v', 'info', '-i', `${OUT}/pulse-412-sound.mp4`, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).toString();
            fs.rmSync(fr, { recursive: true });
            console.log(`info ${tag}: clip ${n} frames in ${dur.toFixed(1)} s, audio offset ${off} s`);
            void vol;
          }
          await shot('playing');
          await page.getByText(/Pause|⏸|II/).first().tap().catch(() => {});
        }
        if (name === 'click') {
          // S3: flash vs sound. A 120 BPM click track; per frame the flash opacity and the analyser level at the output (no output latency in the tap,
          // the player subtracts the device's own, so a flash within a frame or two of the click = on the sound).
          await setDetent('full');
          await page.getByText('♪ Play with music').first().tap().catch(() => {});
          await sleep(800);
          const s = await page.evaluate(() => new Promise((res) => { const el = document.querySelector('.mu-pulse'); const { an } = window.__tap; const buf = new Float32Array(an.fftSize); const o = []; const t0 = performance.now(); const f = () => { an.getFloatTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v)); o.push([performance.now() - t0, +getComputedStyle(el).opacity, m]); if (performance.now() - t0 < 5000) requestAnimationFrame(f); else res(o); }; f(); }));
          const onsets = (sel, thr) => s.filter((v, i) => i > 0 && sel(v) > thr && sel(s[i - 1]) <= thr).map((v) => v[0]);
          const flashes = onsets((v) => v[1], 0.3);
          const sounds = onsets((v) => v[2], 0.4);
          const d = flashes.map((f) => { const nn = sounds.reduce((a, x) => (Math.abs(x - f) < Math.abs(a - f) ? x : a), sounds[0] ?? 1e9); return f - nn; }).sort((a, c) => a - c);
          const med = d[Math.floor(d.length / 2)];
          console.log(`info ${tag}: ${flashes.length} flashes, ${sounds.length} clicks heard, flash minus click: median ${med?.toFixed(0)} ms, range ${d[0]?.toFixed(0)}..${d.at(-1)?.toFixed(0)} ms`);
          check(`${tag}: flash lands on the click (median ${med?.toFixed(0)} ms)`, d.length >= 4 && sounds.length >= 4 && Math.abs(med) <= 60);
          await page.getByText(/Pause|⏸|II/).first().tap().catch(() => {});
        }
        await setDetent('full');
      }
      check(`${tag}: 0 console errors`, b.errors.length === 0, b.errors.join(' | ').slice(0, 200));
      await b.close();
    }
  }
}
// Any FAIL fails the run (it used to exit 0 whatever was printed).
console.log(st.bad ? `${st.bad} of ${st.n} checks FAILED` : `all ${st.n} checks ok`);
process.exit(st.bad ? 1 : 0);
