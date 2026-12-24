#!/usr/bin/env node
/*
 * The editor's Music tool and the preview with sound (music R1, W3b AC-B4 + AC-B5), on a phone-sized browser against the dev server
 * (`npx vite --port 5173`) with ffmpeg fixtures. Hooks on: localStorage['postique.dev.hooks'] = '1' (the player's audio clock, and `data-t` on the
 * canvas, the time of the frame drawn).
 *
 * (Run it against a freshly started dev server: it imports /src modules by URL, and a server that has hot-updated a file serves the app a different instance.)
 *
 * AC-B4 (preview sync), Postique beat "Desi Swag" in Flash-cut, 20 s with sound:
 *   - drawn t vs (audio clock - section start): at most 1 frame apart on every sampled frame, across the loop seam too;
 *   - the plan's cut frames sit on the song's beats or hits (1 frame);
 *   - pausing continues silently from the same t (no jump).
 * AC-B5 (390 and 360, en and hi): the Music tool only on Reels; Use sets the song and autosaves `reel.music`; dragging the box moves neither the page
 *   nor the sheet and snaps to a downbeat; Long is disabled for a 14 s song; sync off shows the fixed labels; volume 0 shows the mute icon; the box is
 *   at least 2 px clear of the track's ends; targets >= 44 px; nothing overflows; 0 console errors.
 *
 *   node qa/music-editor.mjs [OUT]     (env URL, default http://localhost:5173; OUT keeps the screenshots)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fixtures } from './fixtures/audio/make.mjs';
process.env.URL ||= 'http://localhost:5173';
const { launch, home, openCard, addPhotos, readDb, makeChecker } = await import('./drafts-lib.mjs');
const OUT = process.argv[2] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const { st, check } = makeChecker();
const dir = fixtures();
// A 14 s song for "Long is disabled": the first 14 s of the 128 BPM click track.
const short14 = path.join(dir, 'click-128-14s.wav');
if (!fs.existsSync(short14)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(dir, 'click-128.wav'), '-t', '14', short14]);
const hooks = () => {
  try {
    localStorage.setItem('postique.dev.hooks', '1'); localStorage.setItem('postique.dev.reels', '1');
  } catch {
    /* an opaque frame */
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const records = async (page) => (await readDb(page)).drafts.map((d) => ({ ...d, j: d.json ? JSON.parse(d.json) : null }));
const lastMusic = async (page) => (await records(page)).map((r) => r.j?.reel?.music).filter(Boolean).pop();
/** The stored music once it satisfies `ok` (the draft autosaves a moment after an edit). */
async function stored(page, ok = () => true, ms = 6000) {
  const t0 = Date.now();
  for (;;) {
    const m = await lastMusic(page);
    if (m && ok(m)) return m;
    if (Date.now() - t0 > ms) return m;
    await sleep(250);
  }
}

for (const [w, h] of [[390, 844], [360, 800]]) {
  for (const lang of ['en', 'hi']) {
    const tag = `${w}x${h} ${lang}`;
    const L = await launch({ w, h, dpr: 2, lang, init: hooks });
    const { page } = L;
    const shot = (name) => OUT && page.screenshot({ path: `${OUT}/${w}-${lang}-${name}.png` });
    await home(page);

    // Non-beat template: no Music tool.
    await openCard(page, 0);
    const labels = await page.locator('.v2-tool .lbl').allInnerTexts();
    check(`${tag}: no Music tool on a template that is not a Reel`, !labels.some((l) => /Music|संगीत/.test(l)) && labels.length === 5, labels.join('|'));
    await page.evaluate(() => history.back());
    await page.waitForTimeout(600);
    if (!(await page.locator('.grid .card').count())) await home(page);

    await openCard(page, lang === 'hi' ? 'फ़्लैश' : 'Flash-cut');
    await addPhotos(page, 5);
    const tools = await page.locator('.v2-tool .lbl').allInnerTexts();
    check(`${tag}: the Reel has the Music tool, second`, tools.length === 6 && /Music|संगीत/.test(tools[1]), tools.join('|'));
    await page.locator('.v2-tool').nth(1).tap();
    await page.waitForTimeout(900);
    check(`${tag}: no song: Add music (52 px), 3 suggestions, the fixed-timer hint, Short | Long with fixed cuts`,
      (await page.locator('.mu-add').count()) === 1 && (await page.locator('.mu-add').boundingBox()).height >= 52 && (await page.locator('.mu-tile').count()) === 3 && (await page.locator('.mu-note').count()) >= 1 && (await page.locator('.rl-split button small').first().innerText()).match(/fixed|तय/));
    await shot('music-none');
    // Pick the first suggestion.
    await page.locator('.mu-tile').first().tap();
    await page.waitForSelector('.mu-track', { timeout: 20000 });
    await page.waitForTimeout(1500);
    await shot('music-song');
    // The full detent of the same sheet (UI polish: every detent).
    await page.locator('.a-head').first().tap();
    await page.waitForTimeout(900);
    await shot('music-song-full');
    check(`${tag}: at the full detent the whole Music panel scrolls inside the sheet, nothing overflows`, (await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) && (await page.locator('.mu-vol input').isVisible()));
    await page.locator('.a-head').first().tap();
    await page.waitForTimeout(800);
    const rec = await lastMusic(page);
    check(`${tag}: Use sets the song and the draft stores reel.music`, !!rec && rec.src === 'own' && rec.sync === true && Math.abs(rec.vol - 0.8) < 1e-9 && rec.start >= 0, JSON.stringify(rec));
    const song = await page.evaluate(async () => { const s = await window.__pqMusic.library.getOwnSong(JSON.parse(JSON.stringify(window.__pqLast ?? 'x')) && 'punjabi-desi-swag'); return { downbeats: s.downbeats, length: s.length, bpm: s.bpm, id: s.id }; });
    check(`${tag}: the section starts on a downbeat`, song.downbeats.some((d) => Math.abs(d - rec.start) < 0.002), `${rec.start} in ${song.downbeats.slice(0, 4)}`);
    const secs = await page.locator('.preview[data-secs]').getAttribute('data-secs');
    check(`${tag}: the plan is made from the song's beats (data-secs = 9.2 for Short at 104 BPM)`, Math.abs(+secs - 9.23) < 0.1, secs);

    // Geometry: ring inside the track, targets, overflow.
    const geo = await page.evaluate(() => {
      const r = (e) => e.getBoundingClientRect();
      const tr = r(document.querySelector('.mu-track'));
      const bx = r(document.querySelector('.mu-box'));
      const small = [...document.querySelectorAll('.mu button, .mu input[type=range], .mu-track')].map((e) => ({ c: e.className, w: r(e).width, h: r(e).height })).filter((x) => x.h < 43.5 || x.w < 43.5);
      return { left: bx.left - tr.left, right: tr.right - bx.right, trH: tr.height, docW: document.documentElement.scrollWidth, vw: innerWidth, small };
    });
    check(`${tag}: the window ring is at least 2 px clear of the track edges`, geo.left >= 2 - 0.01 && geo.right >= 2 - 0.01, `${geo.left} ${geo.right}`);
    check(`${tag}: track is 56 px, every target is at least 44 px`, Math.abs(geo.trH - 56) < 0.6 && geo.small.length === 0, JSON.stringify(geo.small));
    check(`${tag}: nothing overflows the screen sideways`, geo.docW <= geo.vw);

    // Drag the box far right and release: the page and the sheet do not move; the start snaps to a downbeat.
    const before = await page.evaluate(() => ({ sy: scrollY, sheet: document.querySelector('.a-sheet').getBoundingClientRect().top, sc: document.querySelector('.a-scroll')?.scrollTop }));
    const tb = await page.locator('.mu-track').boundingBox();
    const bb = await page.locator('.mu-box').boundingBox();
    await page.mouse.move(bb.x + bb.width / 2, tb.y + 28);
    await page.mouse.down();
    await page.mouse.move(tb.x + tb.width * 0.62, tb.y + 20, { steps: 8 });
    await page.mouse.move(tb.x + tb.width * 0.6, tb.y + 80, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(700);
    const after = await page.evaluate(() => ({ sy: scrollY, sheet: document.querySelector('.a-sheet').getBoundingClientRect().top, sc: document.querySelector('.a-scroll')?.scrollTop }));
    check(`${tag}: dragging the box moves neither the page nor the sheet`, before.sy === after.sy && Math.abs(before.sheet - after.sheet) < 1 && before.sc === after.sc, JSON.stringify([before, after]));
    const rec2 = await stored(page, (m) => Math.abs(m.start - rec.start) > 1);
    check(`${tag}: released start snaps to a downbeat where the plan fits, saved with the draft`, rec2.start > rec.start + 3 && song.downbeats.some((d) => Math.abs(d - rec2.start) < 0.002) && rec2.start + +secs <= song.length + 0.05, `${rec.start} -> ${rec2.start}`);
    const lab = await page.locator('.mu-bar b').innerText();
    const m = Math.floor(rec2.start / 60), sec = Math.floor(rec2.start % 60);
    check(`${tag}: the label shows the right m:ss`, lab.includes(`${m}:${String(sec).padStart(2, '0')}`), lab);
    await shot('music-dragged');
    // Far left and far right: ring clear of both ends.
    for (const frac of [-0.5, 1.5]) {
      const tb2 = await page.locator('.mu-track').boundingBox();
      const b2 = await page.locator('.mu-box').boundingBox();
      await page.mouse.move(b2.x + b2.width / 2, tb2.y + 28);
      await page.mouse.down();
      await page.mouse.move(tb2.x + tb2.width * (frac < 0 ? -0.1 : 1.1), tb2.y + 28, { steps: 6 });
      const edge = await page.evaluate(() => { const r = (e) => e.getBoundingClientRect(); const tr = r(document.querySelector('.mu-track')), bx = r(document.querySelector('.mu-box')); return { l: bx.left - tr.left, r: tr.right - bx.right }; });
      check(`${tag}: ring >= 2 px clear while dragged to the ${frac < 0 ? 'start' : 'end'}`, edge.l >= 1.99 && edge.r >= 1.99, JSON.stringify(edge));
      await page.mouse.up();
      await page.waitForTimeout(300);
    }
    // Keyboard: arrows move one bar.
    await sleep(1800);
    const k0 = (await stored(page)).start;
    await page.locator('.mu-track').focus();
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(500);
    const k1 = (await stored(page, (m) => m.start !== k0)).start;
    check(`${tag}: left arrow moves one bar back (aria-valuetext set)`, k1 < k0 && !!(await page.locator('.mu-track').getAttribute('aria-valuetext')), `${k0} -> ${k1}`);
    // Sync off: fixed labels.
    await page.locator('.mu-sw').tap();
    await page.waitForTimeout(500);
    const subs = await page.locator('.rl-split button small').allInnerTexts();
    check(`${tag}: sync off shows the fixed-cut labels and saves sync:false`, subs.every((x) => /fixed|तय/.test(x)) && (await stored(page, (m) => m.sync === false)).sync === false && +(await page.locator('.preview[data-secs]').getAttribute('data-secs')) > 9.5, subs.join('|'));
    await page.locator('.mu-sw').tap();
    await page.waitForTimeout(400);
    // Volume 0: mute icon.
    await page.locator('.mu-vol input').evaluate((el) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(el, '0'); el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(400);
    check(`${tag}: volume 0 shows the mute icon and the saved-without-sound note`, (await page.locator('.mu-vol svg[data-icon=mute]').count()) === 1 && (await page.locator('.mu-note').last().innerText()).length > 5 && (await page.locator('.mu-pill').count()) === 0);
    await page.locator('.mu-vol input').evaluate((el) => { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(el, '0.8'); el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(300);

    if (w === 390 && lang === 'en') {
      // ---- AC-B4: the preview with sound, on the audio clock ----
      // Back to the start of the song so the 20 s covers two loops of a 9.2 s section.
      await page.locator('.mu-pill').tap();
      await page.waitForTimeout(1500);
      check(`${tag}: the pill says it is playing`, /Playing|चल रहा/.test(await page.locator('.mu-pill').innerText()));
      const trace = await page.evaluate(async () => {
        const out = [];
        const cv = document.querySelector('canvas[data-t]');
        const start = +document.querySelector('.preview[data-mstart]').dataset.mstart;
        const dur = +document.querySelector('.preview[data-secs]').dataset.secs;
        const t0 = performance.now();
        await new Promise((res) => {
          const tick = () => {
            const c = window.__pqMusic.player.clock();
            out.push({ c, t: +cv.dataset.t, now: performance.now() });
            if (performance.now() - t0 < 20000) requestAnimationFrame(tick); else res();
          };
          requestAnimationFrame(tick);
        });
        return { out, start, dur };
      });
      const FRAME = 1 / 30;
      const wrap = (x, span) => { let y = ((x % span) + span) % span; return y > span / 2 ? y - span : y; };
      const live = trace.out.filter((o) => o.c !== null);
      const diffs = live.map((o) => wrap(o.t - (o.c - trace.start), trace.dur));
      const worst = Math.max(...diffs.map(Math.abs));
      check(`${tag}: drawn t vs audio clock within 1 frame on every sampled frame over 20 s`, live.length > 300 && worst <= FRAME * 1.5, `${live.length} samples, worst ${(worst * 1000).toFixed(1)} ms`);
      // The seam: t wraps without a jump bigger than a frame beyond the clock's own step.
      let seamBad = 0, wraps = 0;
      for (let i = 1; i < live.length; i++) {
        const dt = live[i].t - live[i - 1].t, dc = live[i].c - live[i - 1].c;
        if (dt < -1) wraps++;
        if (Math.abs(wrap(dt - dc, trace.dur)) > FRAME * 1.5) seamBad++;
      }
      check(`${tag}: the loop seam does not jump (more than 1 frame); at least 2 loops were seen`, seamBad === 0 && wraps >= 2, `${wraps} wraps, ${seamBad} jumps`);
      // Cut frames on the beats.
      const plan = await page.evaluate(async () => {
        const { getSong } = await import('/src/music/songs.ts');
        const { beatSourceFor } = await import('/src/ui/reels/reel.ts');
        const { compilePlan } = await import('/src/engine/beat/plan.ts');
        const { default: T } = await import('/src/templates/flashcut.ts').catch(() => ({ default: null }));
        const song = await getSong('own', 'punjabi-desi-swag');
        const start = +document.querySelector('.preview[data-mstart]').dataset.mstart;
        const src = beatSourceFor(song, { src: 'own', id: song.id, start, sync: true, vol: 1 });
        const spec = { cutEvery: { short: 2, long: 2 }, outroBeats: { short: 4, long: 4 }, accents: 'beat', autoPref: 'flash' };
        const p = compilePlan(spec, 'short', src);
        const b0 = src.beats[0];
        return { cuts: p.cutFrames.slice(1), beatT: src.beats.map((b) => b - b0), hitT: (src.hits ?? []).map((h) => h.t - b0), cutEvery: 2, bf: p.beatFrames };
      });
      // B-048: a cut sits on a beat, or on one of the song's hits (a roll, a drop); the nth cut is no longer always the nth grid beat.
      const cutErr = Math.max(...plan.cuts.map((f) => Math.min(...[...plan.beatT, ...plan.hitT].map((x) => Math.abs(f / 30 - x)))));
      check(`${tag}: the plan's cut frames sit on the song's beats or hits (within 1 frame)`, plan.cuts.length >= 3 && cutErr <= FRAME, `${plan.cuts.length} cuts, worst ${(cutErr * 1000).toFixed(1)} ms`);
      // Pause: the picture goes on from the same moment, silent.
      const t1 = +(await page.locator('canvas[data-t]').getAttribute('data-t'));
      await page.locator('.mu-pill').tap();
      await page.waitForTimeout(80);
      const t2 = +(await page.locator('canvas[data-t]').getAttribute('data-t'));
      await page.waitForTimeout(600);
      const t3 = +(await page.locator('canvas[data-t]').getAttribute('data-t'));
      const clk = await page.evaluate(() => window.__pqMusic.player.clock());
      const moved = wrap(t3 - t2, trace.dur);
      check(`${tag}: pausing the sound keeps the picture going from the same t (no jump), silent`, clk === null && moved > 0.3 && wrap(t2 - t1, trace.dur) < 0.5 && wrap(t2 - t1, trace.dur) >= 0, `t ${t1.toFixed(2)} -> ${t2.toFixed(2)} -> ${t3.toFixed(2)}`);
      await page.locator('.mu-pill').tap();
      await page.waitForTimeout(500);
      // Preview screen auto-plays with music; Close stops it.
      await page.locator('.v2-preview').tap();
      await page.waitForSelector('.pv');
      await page.waitForTimeout(1500);
      const pv = await page.evaluate(() => ({ label: document.querySelector('.pv-music')?.textContent, clock: window.__pqMusic.player.clock() }));
      check(`${tag}: the Preview screen plays with the music and says so`, pv.clock !== null && /Playing with|चल रहा/.test(pv.label), JSON.stringify(pv));
      await shot('preview');
      await page.locator('.pv .v2-back').tap();
      await page.waitForTimeout(600);
      check(`${tag}: closing the Preview stops the sound`, (await page.evaluate(() => window.__pqMusic.player.clock())) === null);
    }
    check(`${tag}: 0 console errors`, L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
    await L.close();
  }
}

// ---- A 14 s My song: Long is disabled, the hint says only Short fits (via the handoff for a new draft) ----
{
  const L = await launch({ w: 390, h: 844, dpr: 2, lang: 'en', init: hooks });
  const { page } = L;
  await home(page);
  await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.id = 'pick'; document.body.appendChild(i); });
  await page.setInputFiles('#pick', short14);
  const id = await page.evaluate(async () => {
    const M = await import('/src/music/mine.ts');
    const s = await M.addMine(document.querySelector('#pick').files[0]);
    for (;;) { const x = (await M.listMine()).find((y) => y.id === s.id); if (x.status !== 'finding') return x.status === 'ready' ? x.id : null; await new Promise((r) => setTimeout(r, 50)); }
  });
  check('a 14 s My song is added and ready', !!id);
  await page.evaluate(async (id) => { const H = await import('/src/music/handoff.ts'); H.setPendingReel({ tplId: 'flashcut', len: 'short', music: { src: 'mine', id, start: 0, sync: true, vol: 0.8 } }); }, id);
  await openCard(page, 'Flash-cut');
  await page.waitForTimeout(1500);
  check('a Reel from a song opens on the Music tool with the song set (handoff)', (await page.locator('.v2-tool.on .lbl').innerText()) === 'Music' && (await page.locator('.mu-who b').innerText()).startsWith('click-128-14s'));
  const dis = await page.locator('.rl-split button[aria-disabled=true]').innerText();
  check('Long is disabled for a 14 s song, and the hint says only Short fits', /Song too short/.test(dis) && /only Short fits/.test(await page.locator('.mu-note.warn').innerText()), dis);
  await page.locator('.rl-split button').nth(1).tap({ force: true });
  await page.waitForTimeout(300);
  check('tapping the disabled Long does nothing', /short/.test((await page.locator('.preview[data-reel]').getAttribute('data-reel')) ?? ''));
  if (OUT) await page.screenshot({ path: `${OUT}/390-en-music-short-song.png` });
  // A reopened draft ignores a pending reel: (set one, reopen) is covered in qa/drafts-music.mjs.
  // The song is removed from the phone: the draft opens on the fixed grid with the banner and keeps reel.music in its record.
  await addPhotos(page, 3);
  await page.waitForTimeout(2500);
  await page.evaluate(async (id) => { const M = await import('/src/music/mine.ts'); await M.removeMine(id); }, id);
  await page.goto(process.env.URL);
  await page.waitForSelector('.grid .card');
  await page.waitForTimeout(800);
  await page.locator('.draft-row, .drow, [data-draft]').first().click();
  await page.waitForSelector('.editor.v2 .a-sheet', { timeout: 15000 });
  await page.waitForTimeout(1500);
  if (!(await page.locator('.mu').count())) await page.locator('.v2-tool').nth(1).tap();
  await page.waitForTimeout(800);
  const ban = await page.locator('.mu-banner').innerText().catch(() => '');
  check('a removed My song: the draft opens with the banner "isn\'t on this phone any more" and a Change button', /isn't on this phone any more/.test(ban) && /Change/.test(ban), ban);
  const subs2 = await page.locator('.rl-split button small').allInnerTexts();
  check('a removed My song: the Reel opens on the fixed 0.8 s grid', subs2.every((x) => /fixed/.test(x)) && +(await page.locator('.preview[data-secs]').getAttribute('data-secs')) > 9.5, subs2.join('|'));
  check('a removed My song: the record keeps reel.music until the song is changed', (await lastMusic(page))?.id === id, JSON.stringify(await lastMusic(page)));
  if (OUT) await page.screenshot({ path: `${OUT}/390-en-music-missing.png` });
  check('14 s song: 0 console errors', L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
  await L.close();
}

if (st.bad) { console.log(`\n${st.bad} FAILED of ${st.n}`); process.exit(1); }
console.log(`\nPASS music-editor (${st.n} checks)`);
