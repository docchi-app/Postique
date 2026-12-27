#!/usr/bin/env node
/*
 * What is saved when photo spots are empty (`savedDraft`, templates with `seq.own`): empty slides left out, other empty spots repeat the
 * person's photos, the draft unchanged; and the Save sheet makes that many files. About a minute.
 *
 *   node qa/seq-saved.mjs [SHEET_DIR]     (needs `npm run dev` on :5173, or URL=...; SHEET_DIR: one JPEG per template with 5 photos)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { anyway } from './anyway.mjs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const out = process.argv[2];
const url = process.env.URL || 'http://localhost:5173';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 1200))));
const names = fs.readdirSync('public/samples/full').filter((f) => /^(friends|dupatta|bangles|hands|road|sand|silhouette|monsoon|concert|vintage).*jpg$/.test(f)).sort();
const res = await page.evaluate(
  async ([names, shots]) => {
    const [{ newDraft }, S, Q, { TEMPLATES }, R] = await Promise.all(['/src/ui/Editor.tsx', '/src/ui/seqEdit.ts', '/src/engine/seq.ts', '/src/templates/index.ts', '/src/engine/render.ts'].map((m) => import(m)));
    const imgs = [];
    for (const n of names) {
      const el = new Image();
      el.src = '/samples/full/' + n;
      await el.decode();
      imgs.push({ el, w: el.naturalWidth, h: el.naturalHeight });
    }
    const pic = (i) => (i < imgs.length ? imgs[i] : { ...imgs[i % imgs.length] });
    /** The first `n` spots in reading order filled, as a multi-pick does. */
    const fill = (tpl, n) => {
      const d = newDraft(tpl);
      const raw = [...d.raw];
      Q.slotMap(tpl, d.seq).reading.slice(0, n).forEach((s, i) => (raw[s] = pic(i)));
      return { ...d, raw };
    };
    const snap = (d) => JSON.stringify([d.seq, d.text, d.crop, d.raw.map((r) => (r ? imgs.indexOf(r) : null)), (d.spare ?? []).length]);
    const frame = (d, view, w, h) => {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
      R.renderFrame(c, { template: d.tpl, photos: d.raw, text: d.text, accent: d.accent, watermark: false, grid: d.grid, type: d.type, seq: d.seq }, 3.2, view);
      return c;
    };
    const px = (c, x) => c.getContext('2d').getImageData(x, 0, 1, c.height).data;
    const diff = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length;
    const rows = [];
    const sheets = {};
    const own = TEMPLATES.filter((t) => t.seq?.own);
    for (const tpl of own) {
      const all = newDraft(tpl).raw.length;
      for (const n of [1, 3, 5, all]) {
        const d = fill(tpl, n);
        const before = snap(d);
        const s = S.savedDraft(d);
        const kept = Q.slotMap(tpl, d.seq).bodies.filter((b) => !b.count || d.raw.slice(b.start, b.start + b.count).some(Boolean)).map((b) => b.id);
        const problems = [];
        if (snap(d) !== before) problems.push('the draft changed');
        if (s.seq.map((b) => b.id).join() !== kept.join()) problems.push(`slides ${s.seq.map((b) => b.id)} not ${kept}`);
        if (s.raw.length !== Q.seqSlots(tpl, s.seq) || s.crop.length !== s.raw.length) problems.push('slots do not fit the slides');
        if (s.raw.some((r) => !r || !d.raw.includes(r))) problems.push('a spot without one of the photos');
        if (d.raw.some((r) => r && !s.raw.includes(r))) problems.push('a photo is gone');
        if (n === all && s !== d) problems.push('a full draft was touched');
        // Each saved slide against the same place in the whole strip, at its edges.
        const pages = Q.seqPages(tpl.seq, s.seq);
        const strip = frame(s, { x: 0, w: pages * 360 }, pages * 360, 450);
        let worst = 0;
        for (let i = 0; i < pages; i++) {
          const c = frame(s, { x: i * 360, w: 360 }, 360, 450);
          worst = Math.max(worst, diff(px(c, 0), px(strip, i * 360)), diff(px(c, 359), px(strip, i * 360 + 359)));
        }
        if (worst > 6) problems.push(`join differs by ${worst.toFixed(1)}`);
        if (n === 5 && shots) sheets[tpl.id] = frame(s, { x: 0, w: pages * 360 }, pages * 360, 450).toDataURL('image/jpeg', 0.9);
        rows.push({ id: tpl.id, n, pages, worst, problems });
      }
    }
    // Photo on photo, 17 photos picked (slides are added): the last photo is soft all over but for a face at its right, which the closing slide must show whole.
    const soft = Object.assign(document.createElement('canvas'), { width: 1500, height: 1087 });
    const sg = soft.getContext('2d');
    sg.fillStyle = '#3f8f86';
    sg.fillRect(0, 0, 1500, 1087);
    sg.fillStyle = '#ff00ff';
    sg.fillRect(1125, 300, 270, 330);
    const face = { x: 0.75, y: 300 / 1087, w: 0.18, h: 330 / 1087, score: 0.9 };
    const softImg = () => ({ el: soft, w: 1500, h: 1087, info: { ow: 1500, oh: 1087, state: 'done', refine: 'none', kind: 'face', faces: [face], focus: { x: 0.84, y: 0.43 } } });
    const ot = own.find((x) => x.id === 'w5-over');
    const grown = S.growFor(newDraft(ot), 17, 'en').d;
    const raw17 = [...grown.raw];
    Q.slotMap(ot, grown.seq).reading.slice(0, 17).forEach((s, i) => (raw17[s] = pic(i)));
    // The closing slide's spot, whichever photo the pick put there.
    raw17[ot.seq.fixed - 1] = softImg();
    const s17 = S.savedDraft({ ...grown, raw: raw17 });
    const p17 = Q.seqPages(ot.seq, s17.seq);
    const c17 = frame(s17, { x: (p17 - 1) * 360, w: 360 }, 360, 450);
    const d17 = c17.getContext('2d').getImageData(0, 0, 360, 450).data;
    let left = 360, right = -1;
    for (let y = 0; y < 300; y++) for (let x = 0; x < 360; x++) {
      const k = (y * 360 + x) * 4;
      if (d17[k] > 150 && d17[k + 1] < 90 && d17[k + 2] > 150) (left = Math.min(left, x)), (right = Math.max(right, x));
    }
    const over17 = { pages: p17, left, right, filled: s17.raw.every(Boolean), full: (270 * 450) / 1087 };
    // The person's own words keep a slide; cleared words do not. No photo, or no flag: the same draft back.
    const t = own.find((x) => x.seq.body[0].fields.length && Q.slotMap(x, newDraft(x).seq).bodies.length > 2);
    const d = fill(t, 3);
    const bodies = Q.slotMap(t, d.seq).bodies;
    const last = [...Q.slideList(t, d.seq)].reverse().find((p) => p.kind === 'body' && p.slide.fields.length);
    const key = `${last.id}.${last.slide.fields[0].key}`;
    const has = (x) => S.savedDraft(x).seq.some((b) => b.id === last.id);
    const w = S.savedDraft({ ...d, text: { ...d.text, [key]: 'my own words' } });
    const other = TEMPLATES.find((x) => x.seq && !x.seq.own && x.slots);
    const od = { ...newDraft(other), raw: newDraft(other).raw.map((_, i) => (i ? null : imgs[0])) };
    const nd = newDraft(t);
    const rm = S.removeSlide({ ...d, seq: d.seq.slice(0, t.seq.min) }, d.seq[0].id);
    return {
      rows,
      sheets,
      flagged: own.length,
      over17,
      words: { plain: has(d), own: has({ ...d, text: { ...d.text, [key]: 'my own words' } }), cleared: has({ ...d, text: { ...d.text, [key]: '' } }), hindi: has({ ...d, text: Q.seqText(t, d.seq, 'hindi') }), filled: w.raw.every(Boolean), text: w.text[key] },
      same: S.savedDraft(od) === od && S.savedDraft(nd) === nd,
      min: rm.seq.length === t.seq.min,
      bodies: bodies.length,
    };
  },
  [names, !!out],
);
// 12 written in code, plus every live design.
const designs = Object.keys(JSON.parse(fs.readFileSync('qa/design-engine/live.json', 'utf8'))).length;
check(`${12 + designs} templates are flagged`, res.flagged === 12 + designs, String(res.flagged));
for (const r of res.rows) check(`${r.id}, ${r.n} photos: ${r.pages} slides`, !r.problems.length, r.problems.join('; ') || `join ${r.worst.toFixed(1)}`);
const o17 = res.over17;
check('Photo on photo, 17 photos: the closing slide shows its photo\'s face whole, not only the soft part', o17.filled && o17.right < 358 && o17.right - o17.left > o17.full * 0.95, JSON.stringify(o17));
const w = res.words;
check('an empty slide with the template’s words, any set, or cleared words goes', !w.plain && !w.hindi && !w.cleared, JSON.stringify(w));
check('an empty slide with the person’s words stays, filled', w.own && w.filled && w.text === 'my own words');
check('no photo, or a template without the flag: the same draft back', res.same);
check('"Remove slide" still stops at the minimum', res.min);
if (out) {
  fs.mkdirSync(out, { recursive: true });
  for (const [id, u] of Object.entries(res.sheets)) fs.writeFileSync(path.join(out, id + '.jpg'), Buffer.from(u.split(',')[1], 'base64'));
}
// The real Save sheet: 3 photos in Long view.
await page.goto(url);
await page.evaluate(() => (localStorage.clear(), localStorage.setItem('postique.guide.skip', '1')));
await page.reload();
await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: /^Long view$/ }) }).first().click();
await page.waitForSelector('.editor.v2');
await page.locator('input[type=file][multiple]:not([data-start-photos])').setInputFiles(names.slice(0, 3).map((n) => 'public/samples/full/' + n));
await page.waitForTimeout(2500);
const slides = await page.locator('.a-row .nums .pchip').count();
await page.locator('.v2-top .v2-preview').click();
await page.locator('.pv-actions .primary').click();
await anyway(page);
const note = await page.locator('.empty-note').innerText();
check('the Save sheet says what happens to empty spots', /Empty pages are left out\. Empty spots repeat your photos\./.test(note), note.replace(/\s+/g, ' '));
const vid = page.locator('.kind.tick', { hasText: /Swipe video/i });
if ((await vid.count()) && (await vid.getAttribute('aria-checked')) === 'true') await vid.click();
const make = page.getByRole('button', { name: /^Make \d+ files?$/ });
const said = +(await make.innerText()).match(/\d+/)[0];
await make.click();
await page.locator('.sheet h2', { hasText: /^Ready$/ }).waitFor({ timeout: 120000 });
const shown = await page.locator('.sheet img').count();
const want = res.rows.find((r) => r.id === 'w5-long-view' && r.n === 3).pages;
check(`the Save sheet makes ${want} files from a ${slides}-slide post`, said === want && shown >= want && slides > want, `says ${said}, shows ${shown}`);
check('0 page errors', errors.length === 0, errors.join('|'));
await browser.close();
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
