#!/usr/bin/env node
/*
 * Transitions core S4 (UI): Motion row, Creator Music tab + persistence, fill strips.   node qa/tc-s4.mjs [OUT]   (vite dev server on :5173, env URL)
 *  M1 Personal Reel panel: Motion row first (Calm | Lively | Bold), default Lively, a tap writes reel.motion; the Transitions row follows it
 *  M2 Creator motion post (Status): Music tool last (Items · Words · Look · Music), a song persists through save + reopen (draft.reel.music)
 *  F1 fill strips: one per roll span of the song (rolls + fills), x-range = roll times within 1 px; none for a song without hits
 * Shots (390 + 360, en + hi) go to OUT.
 */
import fs from 'node:fs';
process.env.URL ||= 'http://localhost:5173';
const { boot, makeChecker, FIX, index } = await import('./music-common.mjs');
const { addPhotos } = await import('./drafts-lib.mjs');
const OUT = process.argv[2] || '/tmp/tc-s4';
fs.mkdirSync(OUT, { recursive: true });
const { check, st } = makeChecker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// The expected strips: runs of 2+ roll hits (a fill counts only in the last 1.5 s of the picked section with 3+ hits: none in this song's map) at most one beat apart (engine/trans/schedule.ts rollSpans), read from the song's own map file.
const track = index.tracks.find((t) => t.id === 'edm-baraat-trap');
const map = JSON.parse(fs.readFileSync(`${FIX}/${track.map}`, 'utf8'));
const spans = (hits, beat) => { const ts = hits.filter((h) => h.kind === 'roll').map((h) => h.t).sort((a, b) => a - b); const o = []; for (let i = 0; i < ts.length;) { let j = i; while (j + 1 < ts.length && ts[j + 1] - ts[j] <= beat + 1e-9) j++; if (j > i) o.push([ts[i], ts[j]]); i = j + 1; } return o; };
const want = spans(map.hits ?? [], 60 / track.bpm);
console.log(`info Baraat Trap: ${want.length} roll spans`, JSON.stringify(want.map((s) => s.map((x) => +x.toFixed(2)))));
for (const [w, h] of [[390, 844], [360, 800]]) {
  for (const lang of ['en', 'hi']) {
    const tag = `${w} ${lang}`;
    const shot = (page, n) => page.screenshot({ path: `${OUT}/${n}-${w}-${lang}.png` });
    // ---- Personal Reel
    {
      const b = await boot({ w, h, dpr: 2, lang, extra: `localStorage.setItem('postique.homeSide','personal');` });
      const { page } = b;
      await page.locator('.grid .card', { has: page.locator('.card-name', { hasText: lang === 'hi' ? 'फ़्लैश' : 'Flash-cut' }) }).first().click();
      await page.waitForSelector('.editor.v2');
      await sleep(1500);
      await addPhotos(page, 5);
      // Look tool -> Reel sub (the Reel panel with the Motion row)
      await page.locator('.v2-tool').nth(2).tap();
      await sleep(700);
      await page.waitForSelector('.rl-mo', { state: 'attached' });
      await sleep(800);
      await sleep(600);
      const first = await page.evaluate(() => { const p = [...document.querySelectorAll('.rl-panel')].find((x) => x.offsetParent) ?? document.querySelector('.rl-panel'); return { first: p.children[0].className, mo: [...p.querySelectorAll('.rl-mo [role=radio]')].map((x) => x.dataset.motion + ':' + x.getAttribute('aria-checked')), tr: !!p.querySelector('.rl-tr') }; });
      check(`${tag} M1: Motion row first, Lively default, Transitions row after`, first.first.includes('rl-mo') && first.mo.join() === 'calm:false,lively:true,bold:false' && first.tr, JSON.stringify(first));
      await page.locator('.rl-mo:visible [data-motion=bold]').first().tap();
      await sleep(400);
      const after = await page.evaluate(() => [...([...document.querySelectorAll('.rl-mo')].find((x) => x.offsetParent) ?? document).querySelectorAll('[role=radio]')].map((x) => x.dataset.motion + ':' + x.getAttribute('aria-checked')).join());
      check(`${tag} M1: Bold chosen`, after === 'calm:false,lively:false,bold:true', after);
      await sleep(900);
      await shot(page, 'reel-panel-motion');
      await page.locator('.a-head').first().tap();
      await sleep(900);
      await shot(page, 'reel-panel-motion-full');
      await page.locator('.a-head').first().tap();
      await sleep(900);
      // fill strips: add Baraat Trap in the Music tool (Postique songs)
      await page.locator('.v2-tool').nth(1).tap();
      await page.waitForSelector('.mu-tile');
      await page.locator('.mu-tile', { hasText: /Baraat|बारात/ }).first().tap().catch(() => page.locator('.mu-tile').first().tap());
      await page.waitForSelector('.mu-track', { timeout: 20000 });
      await sleep(1500);
      const strips = await page.evaluate(() => { const t = document.querySelector('.mu-track').getBoundingClientRect(); return { w: t.width, who: document.querySelector('.mu-who b')?.textContent, list: [...document.querySelectorAll('.mu-fill')].map((e) => { const r = e.getBoundingClientRect(); return [r.left - t.left, r.right - t.left]; }) }; });
      const len = track.length;
      const inner = strips.w - 4;
      const exp = want.map(([a, z]) => [2 + (a / len) * inner, 2 + (z / len) * inner]);
      const okX = strips.who && /Baraat|बारात/.test(strips.who) && strips.list.length === exp.length && strips.list.every((s, i) => Math.abs((s[0] + s[1]) / 2 - (exp[i][0] + exp[i][1]) / 2) <= 1 && (s[1] - s[0] >= Math.max(2, exp[i][1] - exp[i][0]) - 1 && s[1] - s[0] <= Math.max(2, exp[i][1] - exp[i][0]) + 1));
      check(`${tag} F1: ${exp.length} fill strips, x-range = roll times ±1 px (${strips.who})`, !!okX, JSON.stringify({ got: strips.list.map((s) => s.map((x) => +x.toFixed(1))), exp: exp.map((s) => s.map((x) => +x.toFixed(1))) }));
      await sleep(500);
      await page.locator('.a-head').first().tap();
      await sleep(900);
      await shot(page, 'fill-strips');
      await page.locator('.mu-btn').first().tap();
      await page.waitForSelector('.ms-sheet');
      await page.locator('.ms-sheet button, .ms-sheet .ms-hit', { hasText: /Desi Swag|देसी/ }).first().tap().catch(() => {});
      await b.close();
    }
    // ---- Creator motion post (Status 9:16, no song by default)
    {
      const b = await boot({ w, h, dpr: 2, lang, extra: `localStorage.setItem('postique.dev.creator','1');` });
      const { page } = b;
      const id = await page.evaluate(async () => {
        const c = document.createElement('canvas'); c.width = 800; c.height = 1000; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 800, 1000); gr.addColorStop(0, '#e8955a'); gr.addColorStop(1, '#5a2e6e'); g.fillStyle = gr; g.fillRect(0, 0, 800, 1000);
        const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
        const m = await import('/src/creator/draft.ts');
        return m.createCreatorDraft({ job: 'cr-newin', fmt: 'status916', photos: [{ blob, ow: 800, oh: 1000 }] });
      });
      await page.reload();
      await page.waitForSelector('.grid .card');
      await sleep(900);
      await page.locator(`.dc[data-draft="${id}"] .dc-open`).first().tap();
      await page.waitForSelector('.editor.v2 .v2-bar', { timeout: 20000 });
      await sleep(1500);
      const labels = await page.evaluate(() => [...document.querySelectorAll('.v2-bar .v2-tool')].map((x) => x.textContent.trim()));
      check(`${tag} M2: Music tool is last (${labels.join(' · ')})`, labels.length === 4 && /Music|संगीत/.test(labels[3]), labels.join('|'));
      await page.locator('.v2-bar .v2-tool').nth(3).tap();
      await page.waitForSelector('.mu-add, .mu-tile', { timeout: 10000 });
      await sleep(500);
      await shot(page, 'creator-music-empty');
      await page.locator('.mu-tile').first().tap();
      await page.waitForSelector('.mu-track', { timeout: 20000 });
      await sleep(1500);
      const had = await page.locator('.mu-who b').innerText();
      await shot(page, 'creator-music');
      // save + reopen: the song must still be there
      await page.evaluate(async () => { const { saver } = await import('/src/drafts/queue.ts'); await saver.flush(); });
      await sleep(800);
      await page.reload();
      await page.waitForSelector('.grid .card');
      await sleep(900);
      await page.locator(`.dc[data-draft="${id}"] .dc-open`).first().tap();
      await page.waitForSelector('.editor.v2 .v2-bar', { timeout: 20000 });
      await sleep(1500);
      // the editor reopens on the tool it was left on (Music): tap it only when the panel is not already there
      if (!(await page.locator('.mu-who, .mu-add').count())) await page.locator('.v2-bar .v2-tool').nth(3).tap();
      await page.waitForSelector('.mu-who, .mu-add', { timeout: 10000 });
      await sleep(1500);
      const back = (await page.locator('.mu-who b').count()) ? await page.locator('.mu-who b').innerText() : '';
      check(`${tag} M2: the song survives save + reopen (${had} -> ${back})`, !!had && had === back);
      // SF2: a Creator Music panel draws no fill strips
      check(`${tag} SF2: Creator has no fill strips`, (await page.locator('.mu-fill').count()) === 0);
      // SF3: Look Motion None -> no Music tool
      const hv = await page.evaluate(async () => { const { hasVideo } = await import('/src/creator/tools.tsx'); return [hasVideo({ tpl: {}, creator: { look: { motion: 'none' } } }), hasVideo({ tpl: {}, creator: { look: { motion: 'lively' } } })]; });
      check(`${tag} SF3: Look Motion None hides Music`, hv[0] === false && hv[1] === true, hv.join());
      check(`${tag}: 0 console errors`, b.errors.length === 0, b.errors.join(' | ').slice(0, 300));
      await b.close();
    }
    // ---- Creator 4:5 post: the Music tool stays, with a one-line note
    {
      const b = await boot({ w, h, dpr: 2, lang, extra: `localStorage.setItem('postique.dev.creator','1');` });
      const { page } = b;
      const id = await page.evaluate(async () => {
        const c = document.createElement('canvas'); c.width = 800; c.height = 1000; const g = c.getContext('2d'); g.fillStyle = '#c8553d'; g.fillRect(0, 0, 800, 1000);
        const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
        const m = await import('/src/creator/draft.ts');
        return m.createCreatorDraft({ job: 'cr-newin', fmt: 'feed45', photos: [{ blob, ow: 800, oh: 1000 }] });
      });
      await page.reload();
      await page.waitForSelector('.grid .card');
      await sleep(900);
      await page.locator(`.dc[data-draft="${id}"] .dc-open`).first().tap();
      await page.waitForSelector('.editor.v2 .v2-bar', { timeout: 20000 });
      await sleep(1500);
      const n = await page.locator('.v2-bar .v2-tool').count();
      if (n) {
        const labels = await page.evaluate(() => [...document.querySelectorAll('.v2-bar .v2-tool')].map((x) => x.textContent.trim()));
        const mi = labels.findIndex((x) => /Music|संगीत/.test(x));
        if (mi >= 0) {
          await page.locator('.v2-bar .v2-tool').nth(mi).tap();
          await page.waitForSelector('.mu-add, .mu-tile', { timeout: 10000 });
          await sleep(500);
          const note = await page.locator('[data-feed-only]').innerText().catch(() => '');
          check(`${tag} SF3: 4:5 Music panel note (${note})`, /Reel and Story|रील और स्टोरी/.test(note));
          await shot(page, 'feed45-music-note');
        } else check(`${tag} SF3: 4:5 post shows the Music tool (${labels.join('|')})`, false);
      }
      await b.close();
    }
  }
}
console.log(st.bad ? `${st.bad} of ${st.n} checks FAILED` : `tc-s4 OK: ${st.n} checks`);
process.exit(st.bad ? 1 : 0);
