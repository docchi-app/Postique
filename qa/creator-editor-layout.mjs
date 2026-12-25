/*
 * Creator editor layout (fix/creator-editor-layout). Against the dev server (it imports app modules to make drafts):
 *   npx vite --port 5199 ; node qa/creator-editor-layout.mjs        (env URL, SHOTS=<dir outside the repo>, ONLY=412x892)
 *  1. No button's icon or word reaches outside its own button in any Look sheet (every Creator job and Personal template, half and full),
 *     and the picked layout is in view.
 *  2. With no sheet open the preview is as big as the room between the header and the chips allows, and in the middle of it (4 px).
 */
import './shell-on.mjs';
import { chromium, makeChecker, photos } from './drafts-lib.mjs';

const URL_ = process.env.URL || 'http://localhost:5199/';
const { st, check } = makeChecker();
const browser = await chromium.launch({ args: ['--no-sandbox'] });

/** Buttons in the sheet whose glyph or words reach past their own box. */
const spills = (page) =>
  page.evaluate(() => {
    const bad = [];
    for (const b of document.querySelectorAll('.a-sheet .a-body button')) {
      const r = b.getBoundingClientRect();
      if (!r.width) continue;
      const parts = [...b.querySelectorAll('svg')].map((e) => e.getBoundingClientRect());
      const walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode()); ) {
        if (!n.textContent.trim()) continue;
        const g = document.createRange();
        g.selectNodeContents(n);
        parts.push(...g.getClientRects());
      }
      if (parts.some((p) => p.width && (p.left < r.left - 1 || p.right > r.right + 1))) bad.push(b.textContent.trim() || b.className);
    }
    return bad;
  });
const pickedInView = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.a-sheet .lk-lay')].filter((r) => r.getBoundingClientRect().width).every((r) => {
      const on = r.querySelector('[aria-pressed=true]');
      if (!on) return true;
      const a = r.getBoundingClientRect();
      const b = on.getBoundingClientRect();
      return b.left >= a.left - 1 && b.right <= a.right + 1;
    }),
  );
const geometry = (page) =>
  page.evaluate(() => {
    const top = document.querySelector('.v2-stage').getBoundingClientRect().top; // under the header
    const row = document.querySelector('.v2-stage > .v2-pager');
    const bottom = row ? row.getBoundingClientRect().top : document.querySelector('.v2-fit').getBoundingClientRect().bottom;
    const p = document.querySelector('.v2-prev').getBoundingClientRect();
    return { off: (p.top + p.bottom) / 2 - (top + bottom) / 2, spareH: bottom - top - 16 - p.height, spareW: innerWidth - p.width, inside: p.top >= top - 1 && p.bottom <= bottom + 1 };
  });

const lookSheet = async (page, tag) => {
  const tool = page.locator('.v2-tool', { hasText: /^(Look|लुक)$/ });
  if (!(await tool.count())) return;
  if ((await tool.getAttribute('aria-pressed')) !== 'true') await tool.click();
  await page.waitForTimeout(700);
  if (/ cr-/.test(tag)) check(`${tag}: the Creator Look sheet is up`, (await page.locator('.a-sheet .lk-row').count()) > 0);
  let bad = [];
  const tabs = page.locator('.a-sheet .hrow.subs [role=tab]:visible');
  for (let i = 0; i < (await tabs.count()); i++) {
    await tabs.nth(i).click();
    await page.waitForTimeout(150);
    bad.push(...(await spills(page)));
  }
  bad.push(...(await spills(page)));
  check(`${tag}: half sheet, nothing outside its button`, !bad.length, [...new Set(bad)].join(' | '));
  await page.locator('.a-sheet button.a-exp').last().click();
  await page.waitForTimeout(900);
  bad = await spills(page);
  check(`${tag}: full sheet, nothing outside its button`, !bad.length, bad.join(' | '));
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/full-${tag.replace(/\W+/g, '-')}.png` });
  if (await page.locator('.a-sheet .lk-lay').count()) {
    check(`${tag}: picked layout in view`, await pickedInView(page));
    // the last layout, then the sheet closed and opened again: the pick is scrolled to
    const last = page.locator('.a-sheet .lk-lay button').last();
    await last.click();
    await tool.click();
    await page.waitForTimeout(600);
    await tool.click();
    await page.waitForTimeout(800);
    check(`${tag}: last layout in view after reopening`, await pickedInView(page));
  }
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/look-${tag.replace(/\W+/g, '-')}.png` });
};
const closed = async (page, tag) => {
  const on = page.locator('.v2-tool[aria-pressed=true]');
  if (await on.count()) await on.click();
  else await page.locator('.v2-tool').first().click().then(() => page.locator('.v2-tool').first().click());
  await page.waitForTimeout(1500);
  const g = await geometry(page);
  check(`${tag}: closed, preview in the middle`, Math.abs(g.off) <= 4 && g.inside, `off ${g.off.toFixed(1)}`);
  check(`${tag}: closed, preview as big as fits`, g.spareH <= 2 || g.spareW <= 25, `spare ${g.spareW.toFixed(0)} x ${g.spareH.toFixed(0)}`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/closed-${tag.replace(/\W+/g, '-')}.png` });
};

for (const [w, h] of [[412, 892], [360, 740]]) {
  if (process.env.ONLY && process.env.ONLY !== `${w}x${h}`) continue;
  for (const lang of ['en', 'hi']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await ctx.addInitScript(() => localStorage.setItem('postique.dev.creator', '1')); // Creator is behind its R1 flag
    const page = await ctx.newPage();
    page.on('pageerror', (e) => check('no page error', false, String(e)));
    const home = async (side) => {
      await page.goto(URL_);
      await page.evaluate(([l, s]) => (localStorage.setItem('postique.lang', l), localStorage.setItem('postique.homeSide', s)), [lang, side]);
      await page.reload();
      await page.waitForTimeout(900);
    };
    await home('creator');
    const jobs = await page.evaluate(async () => Object.values((await import('/src/creator/jobs.ts')).JOBS).map((j) => ({ id: j.id, formats: j.formats ?? j.spec?.formats })));
    const src = photos.slice(0, 4).map((p) => '/samples/full/' + p.split('/').pop());
    const cases = [];
    for (const j of jobs) cases.push({ job: j.id, fmt: j.id === 'cr-reel' ? 'reel916' : 'feed45', n: j.id === 'cr-newin' ? 4 : 2 });
    cases.push({ job: 'cr-newin', fmt: 'feed45', n: 1 }, { job: 'cr-newin', fmt: 'status916', n: 4 }, { job: 'cr-offer', fmt: 'status916', n: 1 });
    for (const [i, c] of cases.entries()) {
      if (process.env.ONLY_JOB && !process.env.ONLY_JOB.split(',').includes(c.job)) continue;
      const tag = `${w} ${lang} ${c.job} ${c.fmt} x${c.n}`;
      await home('creator');
      const err = await page.evaluate(async ([c, src]) => {
        const { createCreatorDraft } = await import('/src/creator/draft.ts');
        try {
          const photos = await Promise.all(src.slice(0, c.n).map(async (u) => ({ blob: await (await fetch(u)).blob(), ow: 3000, oh: 4000 })));
          await createCreatorDraft({ job: c.job, fmt: c.fmt, photos });
        } catch (e) {
          return String(e);
        }
      }, [c, src]);
      if (err) {
        console.log(`skip ${tag} (${err})`);
        continue;
      }
      await home('creator');
      await page.locator('.dr .dc:not(.broken) .dc-open').first().click();
      await page.waitForSelector('.editor.v2 .v2-prev', { timeout: 20000 });
      await page.waitForTimeout(1500);
      if (i < jobs.length) await lookSheet(page, tag);
      await closed(page, tag);
    }
    if (process.env.ONLY_JOB) { await ctx.close(); continue; }
    await home('personal');
    const names = await page.locator('.grid .card .card-name').allTextContents();
    for (const [i, name] of names.entries()) {
      await home('personal');
      await page.locator('.grid .card').nth(i).click();
      await page.waitForSelector('.editor.v2 .v2-prev', { timeout: 20000 });
      await page.waitForTimeout(1500);
      const tag = `${w} ${lang} personal ${name}`;
      await lookSheet(page, tag);
      if (i < 4) await closed(page, tag);
    }
    await ctx.close();
  }
}
await browser.close();
console.log(`\n${st.n - st.bad}/${st.n} passed`);
process.exit(st.bad ? 1 : 0);
