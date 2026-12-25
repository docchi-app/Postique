#!/usr/bin/env node
/* First-user fixes, Creator (first-user-b / b3). Needs a fresh vite dev server (URL, default http://127.0.0.1:5199). */
import './shell-on.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL = process.env.URL || 'http://127.0.0.1:5199';
const OUT = process.env.OUT || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
let fails = 0;
const ok = (name, c) => (console.log((c ? 'ok   ' : 'FAIL ') + name), c || fails++);

async function run(name, { job, fmt, photos = 1, text, lang = 'en', w = 390, h = 844 }, f) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript((lang) => {
    localStorage.setItem('postique.dev.creator', '1');
    localStorage.setItem('postique.lang', lang);
    localStorage.setItem('postique.creator.share', JSON.stringify({ skipUntil: Date.now() + 1e8 }));
  }, lang);
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  try {
    await page.goto(URL);
    await page.waitForSelector('.grid .card');
    await page.evaluate(async ([job, fmt, photos, text]) => {
      const cv = Object.assign(document.createElement('canvas'), { width: 1500, height: 2000 });
      cv.getContext('2d').fillStyle = '#c98a4b';
      cv.getContext('2d').fillRect(0, 0, 1500, 2000);
      const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9));
      const { createCreatorDraft } = await import('/src/creator/draft.ts');
      await createCreatorDraft({ job, fmt, photos: Array(photos).fill({ blob }), ...(text ? { text } : {}) });
    }, [job, fmt, photos, text ?? null]);
    await page.reload();
    await page.locator('.dc[data-draft]').first().click();
    await page.waitForSelector('.v2-top');
    await page.waitForTimeout(900);
    await f(page, async (n) => OUT && (await page.screenshot({ path: `${OUT}/${n}-${lang}-${w}.png` })));
  } catch (e) {
    ok(name + ': ' + String(e).split('\n')[0], false);
  }
  await ctx.close();
}
const share = async (p) => {
  await p.locator('.v2-preview').click();
  await p.waitForSelector('.shd-lead');
  await p.waitForTimeout(700);
};
const miss = (p) => p.locator('.shd-miss span').first().textContent({ timeout: 1500 }).catch(() => '');

for (const [lang, w, h] of [['en', 390, 844], ['hi', 360, 640]]) {
  const en = lang === 'en';
  await run('1 ba', { job: 'cr-ba', fmt: 'feed45', lang, w, h }, async (p, shot) => {
    await shot('ba-items');
    await share(p);
    ok(`1 ${lang} missing After is said`, (await miss(p)) === (en ? 'Add the After photo first' : 'पहले "बाद में" वाली फ़ोटो जोड़ें'));
    ok(`3 ${lang} no number: no WhatsApp page`, await p.evaluate(async () => (await import('/src/drafts/codec.ts')).templateOf('cr-ba').seq.tail.length === 0));
    const on = await p.locator('.shd-mode button[aria-pressed=true]').allTextContents();
    ok(`5 ${lang} a Post opens on Photo (${on})`, on[0]?.startsWith(en ? 'Photo' : 'फ़ोटो') || !on.length);
    await shot('ba-share');
    const pick = p.waitForEvent('filechooser', { timeout: 4000 }).then(() => true, () => false);
    await p.locator('.shd-miss button').click();
    ok(`1 ${lang} the button opens the After box`, await pick);
  });
  await run('1 offer', { job: 'cr-offer', fmt: 'status916', text: { big: '', title: '' }, lang, w, h }, async (p, shot) => {
    await share(p);
    ok(`1 ${lang} offer without a number is said`, (await miss(p)) === (en ? 'Your offer has no number yet' : 'ऑफ़र में अभी कोई नंबर नहीं है'));
    await shot('offer-share');
    await p.locator('.shd-miss button').click();
    await p.waitForTimeout(1200);
    ok(`1 ${lang} the button goes to the number field`, await p.evaluate(() => document.activeElement?.getAttribute('data-key') === 'big'));
    const hints = await p.locator('.v2 [placeholder]').evaluateAll((els) => els.map((e) => e.getAttribute('placeholder')));
    ok(`2 ${lang} number hint is an example`, hints.includes(en ? 'e.g. 15' : 'जैसे 15'));
    ok(`2 ${lang} date hint is an example, not a fixed past day`, hints.some((h) => h.startsWith(en ? 'e.g. Till Sunday' : 'जैसे रविवार') && !/21 (Dec|दिसंबर)/.test(h)));
    await shot('offer-words');
  });
}
await run('finished', { job: 'cr-newin', fmt: 'feed45' }, async (p) => {
  await share(p);
  ok('1 a finished post sees nothing new', (await p.locator('.shd-miss').count()) === 0);
});
await run('double tap', { job: 'cr-offer', fmt: 'status916' }, async (p) => {
  const b = await p.locator('.v2-preview').boundingBox();
  const at = [b.x + b.width / 2, b.y + b.height / 2];
  await p.mouse.click(...at);
  await p.waitForTimeout(150);
  await p.mouse.click(...at);
  await p.waitForTimeout(900);
  ok('4 a double tap leaves the sheet open', (await p.locator('.shd').count()) === 1);
});
await run('caption', { job: 'cr-fest', fmt: 'feed45', photos: 0 }, async (p) => {
  const pick = p.waitForEvent('filechooser', { timeout: 4000 }).then(() => true, () => false);
  await p.locator('.ci-cap:visible').first().click();
  ok('8 the words under the box open the picker', await pick);
});
// 9: the last page keeps words the person typed, with or without a number
for (const [lang, w, h] of [['en', 390, 844], ['hi', 360, 640]]) {
  const typed = lang === 'en' ? 'DM us to book' : 'बुक करने के लिए संदेश भेजें';
  const pages = (p) => p.evaluate(async () => {
    const { listDrafts } = await import('/src/drafts/db.ts');
    const { templateOf } = await import('/src/drafts/codec.ts');
    const { seqPages, seqOfLength } = await import('/src/engine/seq.ts');
    const rec = (await listDrafts())[0];
    const d = typeof rec.json === 'string' ? JSON.parse(rec.json) : rec.json;
    const spec = templateOf('cr-ba').seq;
    return seqPages(spec, d.seq ?? seqOfLength(spec, 1), d.text);
  });
  await run('9 untouched', { job: 'cr-ba', fmt: 'feed45', photos: 2, lang, w, h }, async (p) => ok(`9 ${lang} no number, untouched words: one page`, (await pages(p)) === 1));
  await run('9 typed', { job: 'cr-ba', fmt: 'feed45', photos: 2, lang, w, h, text: { ot: typed } }, async (p, shot) => {
    ok(`9 ${lang} no number, typed words: the last page stays`, (await pages(p)) === 2);
    await p.getByRole('tab', { name: lang === 'en' ? 'Words' : 'शब्द' }).or(p.locator('.v2 button', { hasText: lang === 'en' ? 'Words' : 'शब्द' })).first().click();
    await p.waitForTimeout(500);
    ok(`9 ${lang} its box stays`, (await p.locator('.v2 [data-key="ot"]').count()) > 0);
    await shot('ba-typed');
  });
}
// 10: Festival Words opens on the greeting, and the chosen line is on screen and marked
for (const [lang, w, h] of [['en', 390, 844], ['hi', 360, 640]]) {
  await run('10 fest', { job: 'cr-fest', fmt: 'feed45', lang, w, h }, async (p, shot) => {
    await p.locator('.v2 button', { hasText: lang === 'en' ? 'Words' : 'शब्द' }).first().click();
    await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const first = document.querySelector('.fields [data-key]')?.getAttribute('data-key');
      const row = document.querySelector('.fields .cr-phr');
      const on = row?.querySelector('.on')?.getBoundingClientRect();
      const a = row?.getBoundingClientRect();
      return { first, seen: !!on && on.left >= a.left - 1 && on.right <= a.right + 1 };
    });
    ok(`10 ${lang} greeting is first (${r.first})`, r.first === 'greet');
    ok(`10 ${lang} the chosen greeting is marked and on screen`, r.seen);
    await shot('fest-words');
  });
}
// 11: the item boxes and their count match what is on
for (const [lang, w, h] of [['en', 390, 844], ['hi', 360, 640]]) {
  const look = async (p) => {
    if (!(await p.locator('.ci-strip').count())) await p.locator('.v2 button', { hasText: lang === 'en' ? /^(Items|Photos)$/ : /^(आइटम|फ़ोटो)$/ }).last().click();
    await p.waitForTimeout(900);
    return p.evaluate(() => ({ labels: [...(document.querySelector('.ci-strip')?.querySelectorAll('.ci-cap') ?? [])].map((e) => e.textContent), title: document.body.innerText }));
  };
  await run('11 offer reel', { job: 'cr-offer', fmt: 'reel916', photos: 1, lang, w, h }, async (p, shot) => {
    const r = await look(p);
    ok(`11 ${lang} offer Reel: one box and an optional one (${r.labels})`, r.labels.length === 2);
    await shot('offer-reel-items');
  });
  await run('11 product reel', { job: 'cr-reel', fmt: 'reel916', photos: 3, lang, w, h }, async (p, shot) => {
    const r = await look(p);
    ok(`11 ${lang} one product: its photos (${r.labels})`, r.labels[0] === (lang === 'en' ? 'Photo 1' : 'फ़ोटो 1') && r.labels.length === 4);
    await shot('reel-items');
  });
}
await browser.close();
console.log(fails ? `${fails} FAILED` : 'all ok');
process.exit(fails ? 1 : 0);
