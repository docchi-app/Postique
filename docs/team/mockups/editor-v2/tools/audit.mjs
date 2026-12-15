// Audit A: preview size per tool x detent x screen (story + carousel), and interactive elements under 44 px.
import { launch } from './lib.mjs';
const URL = process.env.URL || 'http://127.0.0.1:4173';
const out = { sizes: {}, small: {} };
for (const [W, H] of [[390, 844], [360, 640], [412, 915]]) {
  for (const tpl of ['dump', 'w0-dump']) {
    const { browser, page } = await launch({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.goto(`${URL}/#mock=1&dir=a&tpl=${tpl}&lang=en`); await page.waitForSelector('.editor.v2'); await page.waitForTimeout(1200);
    await page.locator('.h-add').click(); await page.waitForTimeout(2200);
    const m = () => page.evaluate(() => { const r = document.querySelector('.preview .live').getBoundingClientRect(); const sh = document.querySelector('.a-sheet')?.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.top)}` + (sh ? ` sheet ${Math.round(sh.height)}` : ''); });
    const small = () => page.evaluate(() => [...document.querySelectorAll('.editor.v2 button, .editor.v2 [role=tab], .editor.v2 input, .editor.v2 textarea')].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); if (!r.width || cs.visibility === 'hidden' || cs.display === 'none') return false; if (r.bottom < 0 || r.top > innerHeight) return false; const p = e.closest('.a-scroll'); if (p) { const pr = p.getBoundingClientRect(); if (r.bottom < pr.top || r.top > pr.bottom || r.right < 0 || r.left > innerWidth) return false; } if (r.left > innerWidth || r.right < 0) return false; return r.width < 43.5 || r.height < 43.5; }).map((e) => `${e.className || e.tagName}[${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}]`));
    const key = `${W}x${H} ${tpl}`; out.sizes[key] = {}; out.small[key] = new Set();
    for (const t of ['Photos', 'Words', 'Look', 'Colour', 'Type']) {
      if (t === 'Photos') { await page.locator('.v2-tool', { hasText: /^Words/ }).click(); await page.waitForTimeout(300); }
      await page.locator('.v2-tool', { hasText: new RegExp('^' + t) }).click(); await page.waitForTimeout(600);
      out.sizes[key][t + ' half'] = await m(); (await small()).forEach((x) => out.small[key].add(t + ': ' + x));
      if (!(await page.locator('.a-exp').count())) continue;
      await page.locator('.a-exp').click(); await page.waitForTimeout(700);
      out.sizes[key][t + ' full'] = await m(); (await small()).forEach((x) => out.small[key].add(t + ' full: ' + x));
      await page.locator('.a-exp').click(); await page.waitForTimeout(500);
    }
    await page.locator('.v2-tool.on').click(); await page.waitForTimeout(700);
    out.sizes[key].closed = await m(); (await small()).forEach((x) => out.small[key].add('closed: ' + x));
    await browser.close();
  }
}
for (const k of Object.keys(out.sizes)) { console.log('\n' + k); console.log(JSON.stringify(out.sizes[k])); console.log('SMALL:', [...out.small[k]].join(' | ')); }
