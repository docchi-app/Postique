#!/usr/bin/env node
/*
 * Music W3 polish: the words that promise music in the saved video. "Saves with music" (rows, song sheet, Add music, the info line) shows only when the
 * phone can encode H.264 through WebCodecs; a phone that cannot gets the honest "can't add music on this phone yet" copy and NO promise anywhere.
 * Also: no track carries the "New" badge (none is new in release 1).      node qa/music-copy.mjs     (env URL, default http://localhost:4173)
 */
import { boot, makeChecker, openMusic } from './music-common.mjs';

const { st, check } = makeChecker();
const OK = "try{VideoEncoder.isConfigSupported=async(c)=>({supported:true,config:c});}catch(e){}";
const NO = "try{VideoEncoder.isConfigSupported=async(c)=>({supported:false,config:c});}catch(e){}";
const WORDS = {
  en: { saves: 'Saves with music', no: "Can't add music on this phone yet", noInfo: "can't add music to videos yet", promise: /Saved with the music|Saves with music|Saved with your song/, isNew: /^New$/ },
  hi: { saves: 'म्यूज़िक के साथ सेव', no: 'इस फ़ोन पर अभी म्यूज़िक नहीं जुड़ेगा', noInfo: 'यह फ़ोन अभी वीडियो में म्यूज़िक नहीं जोड़ सकता', promise: /म्यूज़िक के साथ सेव|आपके गाने के साथ सेव/, isNew: /^नया$/ },
};

for (const lang of ['en', 'hi']) {
  const W = WORDS[lang];
  for (const [mode, init] of [['can', OK], ['cannot', NO]]) {
    const tag = `${lang} ${mode}`;
    const b = await boot({ w: 360, h: 800, lang, extra: init, tab: true });
    const { page } = b;
    await page.waitForSelector('.ms-row[data-song]');
    await page.waitForTimeout(500);
    const tags = () => page.locator('.ms-tab:not([hidden]) .ms-list .ms-row[data-song] .ms-tag').allInnerTexts();
    const t = await tags();
    const rows = await page.locator('.ms-tab:not([hidden]) .ms-list .ms-row[data-song]').count();
    check(`[${tag}] Music tab: ${rows} rows, ${mode === 'can' ? 'each says "Saves with music"' : 'none says "Saves with music" (the info line says why)'}`, rows > 0 && t.filter((x) => x === W.saves).length === (mode === 'can' ? rows : 0), JSON.stringify([...new Set(t)]));
    check(`[${tag}] Music tab: no row is badged New`, !t.some((x) => W.isNew.test(x)));
    const info = await page.locator('.ms-tab:not([hidden]) .ms-info').innerText();
    check(`[${tag}] Music tab: the info line ${mode === 'can' ? 'promises music in the video' : "makes no promise and says the phone can't yet"}`, mode === 'can' ? W.promise.test(info) && !info.includes(W.noInfo) : !W.promise.test(info) && info.includes(W.noInfo), info);
    // song sheet
    await page.locator('.ms-row[data-song="own:punjabi-dhol-bounce"] .ms-hit').click();
    await page.waitForSelector('.ms-sheet');
    await page.waitForTimeout(700);
    const sheet = await page.locator('.ms-sheet').innerText();
    check(`[${tag}] song sheet: ${mode === 'can' ? 'promises the music in the video' : 'no promise, says it cannot yet'}`, mode === 'can' ? W.promise.test(sheet) && !sheet.includes(W.no) : !W.promise.test(sheet) && sheet.includes(W.no) && sheet.split(W.no).length === 2, sheet.replace(/\n/g, ' | ').slice(0, 300));
    check(`[${tag}] song sheet: Use this song still works (the song can be used on any phone)`, !(await page.locator('.ms-sheet .primary.wide').isDisabled()));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    // Add music sheet
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('pq-add-music', { detail: { suggest: ['desi'] } })));
    await page.waitForSelector('.ms-sheet.tall');
    await page.waitForTimeout(800);
    const add = await page.locator('.ms-sheet.tall').innerText();
    check(`[${tag}] Add music: ${mode === 'can' ? 'promises the music in the video' : 'no promise, says it cannot yet'}`, mode === 'can' ? W.promise.test(add) && !add.includes(W.noInfo) : !W.promise.test(add) && add.includes(W.noInfo), add.replace(/\n/g, ' | ').slice(0, 200));
    await b.close();
  }
}
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
process.exit(st.bad ? 1 : 0);
