#!/usr/bin/env node
/* Round 2 review: Home's kept space for the drafts row. URL=<dev server> node qa/round2/home.mjs [case]   W=360   ZOOM=1.3 (bigger text, like the phone setting) */
import '../shell-on.mjs';
import { launch } from '../drafts-lib.mjs';
import { zoomText } from './lib.mjs';
const URL_ = process.env.URL || 'http://localhost:5430';
const W = +(process.env.W || 360);
const one = (id, o = {}) => ({ id, tplId: 'TPL', status: 'draft', have: 1, total: 4, ...o });
const n = (k, o) => Array.from({ length: k }, (_, i) => one('d' + i, o));
/** name: [records, language, note forced before the reload (undefined: what the app wrote)] */
const CASES = {
  none: [[]], one: [n(1)], many: [n(4)], full: [n(10)], saved: [n(3, { status: 'saved' })],
  mixed: [[...n(2), one('s', { status: 'saved' })]],
  broken: [n(1, { tplId: 'gone-tpl' })], brokenMix: [[one('b', { tplId: 'gone-tpl' }), ...n(2)]],
  newer: [n(1, { v: 999 })], hi: [n(3), 'hi'], hiBroken: [n(1, { tplId: 'gone-tpl' }), 'hi'],
  firstUpdate: [n(3), 'en', null], blocked: [n(3), 'en', 'blocked'], hang: [n(3), 'en', 'hang'], late: [n(3), 'en', 'late'],
};
for (const [name, [recs, lang = 'en', how]] of Object.entries(CASES)) {
  if (process.argv[2] && !process.argv[2].split(',').includes(name)) continue;
  const { page, errors, close } = await launch({ w: W, h: 760, dpr: 1, lang });
  if (process.env.ZOOM) await zoomText(page, +process.env.ZOOM);
  await page.goto(URL_); await page.waitForSelector('.grid .card'); await page.waitForTimeout(800);
  await page.evaluate(async (recs) => {
    const db = await import('/src/drafts/db.ts'); const { VERSION } = await import('/src/drafts/codec.ts');
    const tpl = (await import('/src/templates/index.ts').catch(() => ({}))).TEMPLATES?.find((t) => !t.hidden)?.id ?? document.querySelector('.grid .card')?.dataset.tpl;
    let k = 0;
    for (const r of recs) await db.putDraft({ v: VERSION, json: '{}', photoIds: [], bytes: 100, created: Date.now(), updated: Date.now() - 1000 * k++, ...r, tplId: r.tplId === 'TPL' ? tpl : r.tplId });
  }, recs);
  await page.goto(URL_); await page.waitForTimeout(1500); // Home reads the list and writes the note
  await page.addInitScript((how) => {
    if (how === null) localStorage.removeItem('pq.draftrow.v1');
    if (how === 'blocked') Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } });
    if (how === 'hang') indexedDB.open = () => ({});
    if (how === 'late') { const o = indexedDB.open.bind(indexedDB); let used; indexedDB.open = (...a) => { const r = {}; setTimeout(() => { const q = o(...a); for (const e of ['onsuccess', 'onerror', 'onupgradeneeded', 'onblocked']) q[e] = (x) => { r.result = q.result; r.transaction = q.transaction; r.error = q.error; r[e]?.(x); }; }, 3000); return r; }; }
    const seen = (window.__t = []);
    const look = () => { const s = document.querySelector('.home .starts') ?? document.querySelector('.grid .card'); if (s) { const y = Math.round((s.getBoundingClientRect().top + scrollY) * 10) / 10; if (seen.at(-1)?.[1] !== y) seen.push([Math.round(performance.now()), y]); } requestAnimationFrame(look); };
    requestAnimationFrame(look);
  }, how);
  const note = await page.evaluate(() => localStorage.getItem('pq.draftrow.v1'));
  await page.reload(); await page.waitForTimeout(how === 'late' ? 5500 : how === 'hang' ? 4000 : 2500);
  const r = await page.evaluate(() => ({ t: window.__t, cards: document.querySelectorAll('.home [data-draft]').length, h: document.querySelector('.dr')?.getBoundingClientRect().height }));
  console.log(name.padEnd(12), 'note', note, 'cards', r.cards, 'row', r.h, 'tops', JSON.stringify(r.t), errors.length ? errors.slice(0, 2) : '');
  await close();
}
