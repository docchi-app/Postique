#!/usr/bin/env node
/*
 * The song sheet's two lengths (leftovers B2): the number beside the player says it is the preview. URL=http://localhost:5199 node qa/song-preview.mjs
 * (OUT=<dir outside the repo> writes shots)
 */
import { boot, makeChecker } from './music-common.mjs';

const { st, check } = makeChecker();
for (const w of [320, 360, 390])
  for (const lang of ['en', 'hi']) {
    const b = await boot({ w, h: w === 390 ? 844 : 640, lang, tab: true });
    const { page } = b;
    const tag = `${w} ${lang}`;
    await page.locator('.ms-row[data-song="own:punjabi-dhol-bounce"] .ms-hit').click();
    await page.waitForSelector('.ms-sheet');
    await page.waitForTimeout(900);
    const read = () =>
      page.evaluate(() => {
        const row = document.querySelector('.ms-ss-play');
        const tm = row.querySelector('.ms-tm');
        const a = row.getBoundingClientRect();
        const r = tm.getBoundingClientRect();
        return { text: tm.innerText.replace(/\s+/g, ' ').trim(), inside: r.right <= a.right - 8 && r.top >= a.top && r.bottom <= a.bottom && row.scrollWidth <= row.clientWidth, wave: row.querySelector('canvas').clientWidth };
      });
    const want = lang === 'hi' ? /^प्रीव्यू \d:\d\d$/ : /^Preview \d:\d\d$/;
    let r = await read();
    check(`${tag}: the player's number is named as the preview`, want.test(r.text), r.text);
    check(`${tag}: it fits beside the wave`, r.inside && r.wave >= 120, `wave ${r.wave}`);
    if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/song-${w}-${lang}.png` });
    await page.locator('.ms-ss-play .ms-pp').click();
    await page.waitForTimeout(2500);
    r = await read();
    check(`${tag}: still named while it plays`, want.test(r.text) && r.inside, r.text);
    await b.close();
  }
console.log(`${st.n - st.bad}/${st.n}`);
process.exit(st.bad ? 1 : 0);
