/*
 * The template page with real touch, at 360 and 412: npm run dev, then URL=http://localhost:5173 node qa/template-page.mjs [360|412]
 */
import { launch, makeChecker, URL_ } from './drafts-lib.mjs';

const { st, check } = makeChecker();
const widths = process.argv[2] ? [+process.argv[2]] : [360, 412];

async function swipe(cdp, page, x, y, dx, dy) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(700);
}

async function open(page, id) {
  await page.goto(URL_);
  const card = page.locator(`.home .card[data-tid="${id}"]`);
  await card.waitFor();
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await card.tap();
  await page.waitForSelector('.tp.sharp');
  await page.waitForTimeout(500);
}

const state = (page) =>
  page.evaluate(() => ({
    count: document.querySelector('.tp-count')?.textContent,
    held: [...document.querySelectorAll('.tp-slide canvas')].flatMap((c, i) => (c.width ? [i + 1] : [])),
    left: document.querySelector('.tp-strip')?.scrollLeft,
    max: (() => { const e = document.querySelector('.tp-strip'); return e && e.scrollWidth - e.clientWidth; })(),
    slide: document.querySelector('.tp-slide')?.getBoundingClientRect().width,
    y: scrollY,
    sideways: document.documentElement.scrollWidth > innerWidth,
  }));

for (const w of widths) {
  const h = w === 360 ? 800 : 915;
  const tag = `${w}:`;
  const { ctx, page, errors, close } = await launch({ w, h, dpr: 2 });
  const cdp = await ctx.newCDPSession(page);
  // The longest carousel here and two more lengths.
  for (const id of ['w1-birthday', 'd-till-the-lights', 'd-december-kept-b']) {
    await open(page, id);
    let s = await state(page);
    const n = +s.count.split('/')[1];
    check(`${tag} ${id} starts at 1 / ${n}`, s.count === `1 / ${n}`, s.count);
    let most = s.held.length;
    let odd = '';
    let rests = true;
    let counted = true;
    const y = Math.round((await page.locator('.tp-strip').boundingBox()).y + 150);
    for (let i = 0; i < n + 1; i++) {
      await swipe(cdp, page, w - 60, y, -220, 0);
      s = await state(page);
      most = Math.max(most, s.held.length);
      const k = +s.count.split('/')[0];
      // At rest, ready for the next swipe either way and no more: the slide shown and two either side (docs/team/features/smooth-home.md, part 4).
      const near = [k - 2, k - 1, k, k + 1, k + 2].filter((j) => j >= 1 && j <= n);
      if (s.held.join() !== near.join()) odd ||= `on ${k}: ${s.held}`;
      rests &&= Math.abs(s.left - Math.min((k - 1) * s.slide, s.max)) < 2;
      counted &&= k >= Math.min(i + 2, n - 1);
    }
    check(`${tag} ${id} every swipe rests on a slide`, rests);
    check(`${tag} ${id} counter reaches the last`, counted && s.count === `${n} / ${n}`, s.count);
    check(`${tag} ${id} at rest exactly the slides within two hold pixels`, !odd, odd);
    check(`${tag} ${id} at most 5 slides hold pixels`, most <= 5, most);
    check(`${tag} ${id} nothing wider than the screen`, !s.sideways);
    await swipe(cdp, page, w / 2, y, 0, -250);
    const after = await state(page);
    check(`${tag} ${id} up on the picture scrolls the page`, after.y > 100 && after.count === s.count, after.y);
  }

  // Taps 44 px or more.
  const small = await page.evaluate(() => [...document.querySelectorAll('.tp button')].map((b) => b.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length);
  check(`${tag} every button is 44 px or more`, small === 0, small);
  const tops = await page.evaluate(() => [...document.querySelectorAll('.tp-more .tp-col > .card:first-child')].slice(0, 2).map((c) => Math.round(c.getBoundingClientRect().top)));
  check(`${tag} "More like this": cards 1 and 2 have the same top`, tops.length === 2 && tops[0] === tops[1], tops);

  // "Use this template" opens the editor, from slide 1 and from a later one.
  for (const later of [false, true]) {
    await open(page, 'd-till-the-lights');
    if (later) await swipe(cdp, page, w - 60, 250, -220, 0);
    await page.locator('.tp-use').tap();
    const ok = await page.waitForSelector('.editor', { timeout: 8000 }).then(() => true, () => false);
    check(`${tag} Use opens the editor${later ? ' from slide 2' : ''}`, ok);
    await page.waitForTimeout(900);
  }

  // A story keeps a filled picture through the handover.
  await open(page, 'dump');
  check(`${tag} story shows its picture`, await page.evaluate(() => !!document.querySelector('.tp-live canvas')?.width && !document.querySelector('.tp-copy')));
  check(`${tag} no page errors`, errors.length === 0, errors[0] ?? '');
  await close();

  // Reduced motion: a fade only, nothing grows.
  const r = await launch({ w, h, dpr: 2, reduce: true });
  await r.page.goto(URL_);
  const card = r.page.locator('.home .card[data-tid="w1-birthday"]');
  await card.waitFor();
  await card.tap();
  await r.page.waitForSelector('.tp');
  check(`${tag} reduced motion: no growing picture`, await r.page.evaluate(() => !document.querySelector('.tp.enter, .tp.growing') && !document.querySelector('.tp-copy')?.getAnimations().length));
  check(`${tag} reduced motion: no page errors`, r.errors.length === 0, r.errors[0] ?? '');
  await r.close();
}

console.log(`${st.n - st.bad}/${st.n} passed`);
process.exit(st.bad ? 1 : 0);
