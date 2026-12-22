/* Part `misc`: a locked design shows its note; in Hindi at 360 px the note and the Photos sheet clip no words. */
import * as P from './ui.mjs';

export async function run(check) {
  const s = await P.open({ lang: 'hi', reduce: true });
  await s.page.setViewportSize({ width: 360, height: 800 });
  const n = await s.page.locator('.grid .card').count();
  let idx = -1;
  for (let i = 0; i < n; i++) if (/एक डोर|Ek Dor/i.test(await s.page.locator('.grid .card').nth(i).innerText())) { idx = i; break; }
  if (idx < 0) return check('locked design found on Home', false);
  await s.page.locator('.grid .card').nth(idx).click();
  await s.page.waitForSelector('.v2-bar');
  await P.sleep(800);
  await P.U.addPhotosFrom(s.page, 4);
  await s.page.locator('.h-thumb:not(.spare):visible').first().click();
  await P.sleep(1200);
  const look = () =>
    s.page.evaluate(() => {
      const seen = (e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('[aria-hidden]');
      const note = [...document.querySelectorAll('.pan-note')].find(seen);
      const clipped = [...document.querySelectorAll('.a-sheet button, .a-sheet span, .a-sheet p')].filter((e) => seen(e) && e.textContent.trim() && !e.querySelector('*') && getComputedStyle(e).overflow !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)).map((e) => e.textContent.trim().slice(0, 20));
      const r = note?.getBoundingClientRect();
      return { note: r ? [Math.round(r.x), Math.round(r.right), Math.round(r.bottom)] : null, clipped };
    });
  const half = await look();
  await s.page.screenshot({ path: `${P.SC}/misc-half.png` });
  check('locked design shows the note (hi, 360)', !!half.note, JSON.stringify(half));
  await s.page.locator('.a-sheet button:visible', { hasText: 'सभी' }).first().click({ timeout: 4000 }).catch(() => {});
  await P.sleep(900);
  await s.page.locator('.a-sheet button:visible', { hasText: 'क्रॉप' }).first().click({ timeout: 4000 }).catch(() => {});
  await P.sleep(900);
  const full = await look();
  await s.page.screenshot({ path: `${P.SC}/misc-full.png` });
  check('full Photos sheet: note there, no clipped words', !!full.note && !full.clipped.length && !half.clipped.length, JSON.stringify(full));
  await s.close();
}
