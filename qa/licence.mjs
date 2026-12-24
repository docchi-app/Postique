#!/usr/bin/env node
/*
 * The AAC encoder licence (music R1, W3b AC-B8). The WASM AAC encoder is FFmpeg's (LGPL 2.1+): it must stay a separate, replaceable file.
 *   build:   dist/assets has its own chunk with the encoder, and no other chunk (the main one included) holds a piece of it
 *            (run `npm run build` first; the check reads ./dist).
 *   browser: (dev server) the encoder chunk is NOT requested on a page load, in the editor with a song, or on an export where the browser has a
 *            native AAC encoder (AudioEncoder.isConfigSupported mocked true);
 *            Settings -> Open-source licences shows the LGPL line and its links, and the privacy line of the music beats shows (en and hi).
 *
 *   node qa/licence.mjs      (env URL, default http://localhost:5173)
 */
import './shell-on.mjs';
import fs from 'node:fs';
import path from 'node:path';
process.env.URL ||= 'http://localhost:5173';
const { launch, home, makeChecker } = await import('./drafts-lib.mjs');
const { st, check } = makeChecker();
const dist = path.join(import.meta.dirname, '..', 'dist', 'assets');
const files = fs.existsSync(dist) ? fs.readdirSync(dist).filter((f) => f.endsWith('.js')) : [];
const enc = files.find((f) => /aac-encoder/.test(f));
check('dist/assets has a separate chunk for the AAC encoder (run npm run build first)', !!enc, files.length ? '' : 'no dist');
if (enc) {
  const body = fs.readFileSync(path.join(dist, enc), 'utf8');
  // Three slices of the encoder's own code (its WASM image is base64 inside): none may appear in another chunk.
  const marks = [0.25, 0.5, 0.75].map((f) => body.slice(Math.floor(body.length * f), Math.floor(body.length * f) + 80));
  const others = files.filter((f) => f !== enc);
  const hit = others.filter((f) => { const b = fs.readFileSync(path.join(dist, f), 'utf8'); return marks.some((m) => b.includes(m)); });
  check('no other chunk (the main one included) contains the encoder', hit.length === 0, hit.join(', '));
  const index = fs.readFileSync(path.join(dist, '..', 'index.html'), 'utf8');
  check('index.html does not preload the encoder chunk', !index.includes(enc));
}

for (const lang of ['en', 'hi']) {
  const L = await launch({ w: 390, h: 844, dpr: 1, lang, init: () => { try { localStorage.setItem('postique.dev.hooks', '1'); } catch { /* */ } } });
  const { page } = L;
  const asked = [];
  page.on('request', (r) => /aac-encoder/.test(r.url()) && asked.push(r.url()));
  await home(page);
  await page.waitForTimeout(800);
  check(`${lang}: the encoder chunk is not requested on a page load`, asked.length === 0, asked.join(' '));
  // Settings -> Open-source licences.
  await page.locator('.gb').first().click();
  await page.waitForSelector('.about');
  const about = await page.locator('.about').innerText();
  check(`${lang}: About shows the music privacy line`, lang === 'en' ? about.includes('Your own songs never leave this phone') : about.includes('आपके अपने गाने इस फ़ोन से बाहर नहीं जाते'), about.slice(0, 120));
  await page.locator('.about .link').click();
  await page.waitForSelector('.lic');
  const lic = await page.locator('.lic').innerText();
  const links = await page.locator('.lic a').evaluateAll((as) => as.map((a) => ({ href: a.href, rel: a.rel, target: a.target })));
  check(`${lang}: the licences sheet has the LGPL line, Mediabunny and the source and LGPL links`, /LGPL/.test(lic) && /Mediabunny/.test(lic) && links.length >= 4 && links.some((l) => /lgpl-2\.1/.test(l.href)) && links.some((l) => /ffmpeg\.org/.test(l.href)) && links.every((l) => l.target === '_blank' && /noopener/.test(l.rel)), lic.slice(0, 100));
  const box = await page.locator('.sheet').boundingBox();
  check(`${lang}: the sheet fits the screen (no sideways overflow)`, box.x >= 0 && box.x + box.width <= 390 + 0.5 && (await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)));
  await page.screenshot({ path: path.join(process.env.OUT || '/tmp', `licence-${lang}.png`) });
  await page.keyboard.press('Escape').catch(() => {});
  // A native AAC encoder: the chunk is not asked for on an export.
  asked.length = 0;
  await page.goto(process.env.URL + '/qa/harness.html');
  await page.waitForFunction(() => window.qa);
  const r = await page.evaluate(async () => {
    const real = AudioEncoder.isConfigSupported.bind(AudioEncoder);
    AudioEncoder.isConfigSupported = async (c) => (c.codec === 'mp4a.40.2' ? { supported: true, config: c } : real(c));
    const a = await import('/src/engine/audioExport.ts');
    const native = await a.nativeAac();
    // Decode a section of a generated WAV and prepare: the path must be native and no encoder chunk may be loaded.
    const n = 44100 * 12;
    const wav = new ArrayBuffer(44 + n * 4);
    const dv = new DataView(wav);
    const w = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
    dv.setUint32(24, 44100, true); dv.setUint32(28, 44100 * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 4, true);
    const p = await a.prepareAudio({ src: wav, start: 0, vol: 1 }, 8);
    return { native, path: p.path };
  });
  check(`${lang}: with a native AAC encoder the path is 'native' and the encoder chunk is not requested`, r.native === true && r.path === 'native' && asked.length === 0, JSON.stringify(r) + ' ' + asked.join(' '));
  check(`${lang}: 0 console errors`, L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
  await L.close();
}
if (st.bad) { console.log(`\n${st.bad} FAILED of ${st.n}`); process.exit(1); }
console.log(`\nPASS licence (${st.n} checks)`);
