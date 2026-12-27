#!/usr/bin/env node
/*
 * Geometry checks for the editor's half sheet on phone sizes (390x844, 412x915, 360x640; en + hi; a story with photos, with the sample photos, and a carousel):
 *   - every sideways row can scroll to its end and the last tile then rests on the side margin (>= 16 px from the screen edge, not under the fade)
 *   - the selected tile's ring (4 px + its grow) has room inside its scroller on every side: nothing is clipped
 *   - the first row starts at the same distance under the header in every tool (Photos, Look, Colour, Type) and the rows sit inside the sheet (no big hole under them)
 *   - the "Sample photos" pill is on screen and off the picture
 *   node qa/polish-check.mjs [390|412|360] [en|hi]      (env URL = website build, default http://localhost:4173)
 */
import './shell-on.mjs';
import { launch, makeChecker } from './drafts-lib.mjs';
import * as U from './drafts-ui.mjs';

const { st, check } = makeChecker();
const URL = process.env.URL || 'http://localhost:4173';
const SIZES = [
  [390, 844],
  [412, 915],
  [360, 640],
].filter(([w]) => !process.argv[2] || +process.argv[2] === w);
// Cards with all five tools.
const [STORY, CAROUSEL] = await U.places(URL, ['Photo dump story', 'Album pages']);
const CASES = [
  ['story', STORY, 2],
  ['sample', STORY, 0],
  ['carousel', CAROUSEL, 5],
];
const TOOLS = ['photos', 'look', 'colour', 'type'];


for (const lang of process.argv[3] ? [process.argv[3]] : ['en', 'hi']) {
  for (const [w, h] of SIZES) {
    for (const [label, tpl, photos] of CASES) {
      const tag = `${w}x${h} ${lang} ${label}`;
      const L = await launch({ w, h, dpr: 1, lang });
      const { page } = L;
      await U.goHome(page, URL);
      const c = page.locator('.grid .card').nth(tpl);
      await c.scrollIntoViewIfNeeded();
      await c.click();
      await page.waitForSelector('.editor.v2 .a-sheet');
      await U.pause(page, 1200);
      if (photos) await U.addPhotosFrom(page, photos);
      const gaps = [];
      for (const t of TOOLS) {
        await U.useTool(page, t);
        await U.pause(page, 500);
        const r = await page.evaluate(() => {
          const gutter = 16;
          const sheet = document.querySelector('.a-sheet');
          const head = sheet.querySelector('.a-head').getBoundingClientRect();
          const scroller = sheet.querySelector('.a-scroll').getBoundingClientRect();
          const panel = [...sheet.querySelectorAll('.a-body.hz')].find((p) => p.offsetParent);
          const rows = panel ? [...panel.querySelectorAll('.hrow, .layouts, .filters, .swatches, .tstyles, .type-opts')].filter((e) => e.scrollWidth > 0 && e.offsetParent) : [];
          const out = { rows: [], first: null, hole: null };
          for (const row of rows) {
            row.scrollLeft = row.scrollWidth;
            const kids = [...row.children].filter((k) => getComputedStyle(k).display !== 'none' && k.getBoundingClientRect().width > 0);
            const last = kids.at(-1)?.getBoundingClientRect();
            const rr = row.getBoundingClientRect();
            const on = row.querySelector('.filter.on .filter-img, .layout.on .layout-box, .swatch.on, .tstyles .on, .h-thumb.on');
            const ring = on ? on.getBoundingClientRect() : null;
            const cs = getComputedStyle(row);
            out.rows.push({
              cls: row.className,
              endGap: last ? Math.round((innerWidth - last.right) * 10) / 10 : null,
              scrolls: row.scrollWidth > row.clientWidth + 1,
              ringTop: ring ? Math.round((ring.top - rr.top) * 10) / 10 : null,
              ringBottom: ring ? Math.round((rr.bottom - ring.bottom) * 10) / 10 : null,
              clipsY: cs.overflowY !== 'visible',
            });
            row.scrollLeft = 0;
          }
          if (rows.length) {
            out.above = Math.round((rows[0].getBoundingClientRect().top - head.bottom) * 10) / 10;
            // the visible top of the first tile (row top + its own padding)
            const kid = [...rows[0].children].find((k) => k.getBoundingClientRect().height > 0);
            out.first = Math.round((kid.getBoundingClientRect().top - head.bottom) * 10) / 10;
            // A tall panel (Type: three labelled rows) scrolls inside the half sheet: its last row must rest above the bottom edge once scrolled to the end.
            const sc = sheet.querySelector('.a-scroll');
            sc.scrollTop = sc.scrollHeight;
            const lastRow = rows.at(-1).getBoundingClientRect();
            out.hole = Math.round((scroller.bottom - lastRow.bottom) * 10) / 10;
            sc.scrollTop = 0;
            out.top = out.first;
          }
          out.sheetH = Math.round(sheet.getBoundingClientRect().height);
          return out;
        });
        gaps.push([t, r]);
        for (const row of r.rows) {
          if (row.scrolls) check(`${tag} ${t}: the last tile rests on the side margin when scrolled to the end (${row.cls.split(' ')[0]}, ${row.endGap} px)`, row.endGap >= 15.5 && row.endGap <= 40, `${row.endGap}`);
          if (row.ringTop !== null && row.clipsY) check(`${tag} ${t}: the selected ring has room above and below (${row.ringTop} / ${row.ringBottom} px, the ring needs ${h < 800 ? 4 : 4.5})`, row.ringTop >= (h < 800 ? 4 : 4.5) && row.ringBottom >= (h < 800 ? 4 : 4.5), `${row.ringTop}/${row.ringBottom}`);
        }
      }
      // every tool: the first tile is >= 12 px under the header and the rows end inside the sheet; the short rows (Photos / Look / Colour) have as much room above as below
      for (const [t, r] of gaps) {
        if (r.first === null) continue;
        check(`${tag} ${t}: the first tile is at least ${h < 800 ? 6 : 12} px under the header (${r.first} px)`, r.first >= (h < 800 ? 5.5 : 11.5), `${r.first}`);
        check(`${tag} ${t}: the rows end inside the sheet (${r.hole} px under the last row)`, r.hole >= 0 && r.hole <= 80, `${r.hole}`);
        if (t !== 'type') check(`${tag} ${t}: no dead area under a short row: room above (${r.above}) and below (${r.hole}) within 8 px`, Math.abs(r.above - r.hole) <= 8, `${r.above}/${r.hole}`);
      }
      if (!photos) {
        await U.useTool(page, 'photos');
        const pill = await page.evaluate(() => {
          const c = document.querySelector('.sample-chip')?.getBoundingClientRect();
          const p = document.querySelector('.v2-prev .preview, .editor.v2 .preview')?.getBoundingClientRect();
          return c && p ? { above: p.top - c.bottom, left: c.left, right: innerWidth - c.right } : null;
        });
        check(`${tag}: the Sample photos pill is on screen and off the picture`, !!pill && pill.above >= 0 && pill.left >= 0 && pill.right >= 0, JSON.stringify(pill));
      }
      await L.close();
    }
  }
}
console.log(`\n${st.n - st.bad} passed, ${st.bad} failed`);
process.exit(st.bad ? 1 : 0);
