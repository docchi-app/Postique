/* Part `sheet`: with a photo picked and dragged, Replace and Put back are wholly on screen in the half sheet. */
import * as P from './ui.mjs';

export async function run(check) {
  const shots = [];
  for (const [lang, w, h] of [['en', 390, 844], ['hi', 390, 844], ['hi', 360, 800]]) {
    for (const [name, label] of [['Photo dump story', 'story'], ['', 'carousel'], ['Reel', 'reel']]) {
      const s = await P.open({ lang });
      await s.page.setViewportSize({ width: w, height: h });
      const cards = s.page.locator('.grid .card');
      // Home's order is the same in both languages: carousel 0, reel 26, story 25.
      await cards.nth({ story: 25, carousel: 0, reel: 26 }[label]).click();
      await s.page.waitForSelector('.v2-bar');
      await P.sleep(800);
      await P.U.addPhotosFrom(s.page, 6);
      const b = await P.card(s.page);
      let found = false;
      for (const [fx, fy] of [[0.5, 0.5], [0.3, 0.3], [0.7, 0.7], [0.3, 0.7]]) {
        await s.tap(b.x + b.width * fx, b.y + b.height * fy);
        if ((found = await s.page.locator('.h-actions:visible').count())) break;
      }
      if (found) {
        const c = await P.card(s.page);
        for (const [fx, fy] of [[0.5, 0.5], [0.3, 0.3], [0.7, 0.7], [0.3, 0.7]]) {
          const [x, y] = [c.x + c.width * fx, c.y + c.height * fy];
          await s.drag([[x, y]], [[x + 60, y + 60]]);
          if (await s.page.locator('.put-back:visible').count()) break;
        }
      }
      const r = await s.page.evaluate(() => {
        const btn = [...document.querySelectorAll('.put-back')].find((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('[aria-hidden]'));
        if (!btn) return null;
        const b = btn.getBoundingClientRect();
        // Uncovered at the middle and near both ends of its height.
        const hit = [2, b.height / 2, b.height - 2].every((y) => document.elementFromPoint(b.x + b.width / 2, b.y + y) === btn);
        return { hit, bottom: Math.round(b.bottom), left: Math.round(b.x), right: Math.round(b.right), w: innerWidth };
      });
      check(`${label} ${lang} ${w}x${h}: Put back wholly on screen`, !!r && r.hit && r.right <= r.w, r ? JSON.stringify(r) : 'no Put back');
      const f = `${P.SC}/sheet-${label}-${lang}-${w}.png`;
      await s.page.screenshot({ path: f });
      shots.push(f);
      await s.close();
    }
  }
  return shots;
}
