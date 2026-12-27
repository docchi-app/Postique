/* Part `hold`: hold to compare and swipe between slides, with no photo picked and with one picked. */
import * as P from './ui.mjs';

export async function run(check) {
  for (const kind of ['carousel', 'story']) {
    const s = await P.open({ reduce: true });
    const { page } = s;
    const files = [];
    for (let i = 0; i < 6; i++) files.push(await P.makePhoto(page, `${P.SC}/h${i}.jpg`, 1600 + i * 40, 1200, true));
    await P.post(s, kind, files);
    await P.U.useTool(page, 'look');
    const tabs = page.locator('.a-sheet [role=tab]:visible');
    if (await tabs.count()) await tabs.nth(1).click(), await P.sleep(600);
    await page.locator('.a-sheet button.filter:visible').nth(2).click();
    await P.sleep(900);
    await P.U.useTool(page, 'photos');
    await P.sleep(900);
    const slide = () => page.evaluate(() => [...document.querySelectorAll('.a-row .nums .pchip')].findIndex((e) => e.classList.contains('on')));
    const badge = () => page.locator('.badge.show').count();
    const picked = () => P.seen(page, '.h-actions, .pg-actions');
    /** A still finger: the badge and how the picture changed while it was down. */
    const hold = async (at) => {
      const before = await P.pic(page);
      let on = 0, moved = 0;
      await s.drag([at], [at], 2, async () => ((await P.sleep(900)), (on = await badge()), (moved = P.dist(before, await P.pic(page)))));
      return { on, moved, after: await badge(), ok: on === 1 && moved > 1 && (await badge()) === 0 };
    };
    const say = (h) => `badge ${h.on} then ${h.after}, picture differs ${h.moved.toFixed(2)}`;
    const swipe = async (y) => {
      const c = await P.card(page);
      const from = await slide();
      await s.drag([[c.x + c.width * 0.8, y ?? c.y + c.height * 0.5]], [[c.x + c.width * 0.15, y ?? c.y + c.height * 0.5]], 8);
      await P.sleep(1200);
      return [from, await slide()];
    };

    let c = await P.card(page);
    const h0 = await hold([c.x + c.width * 0.5, c.y + c.height * 0.45]);
    check(`${kind}, none picked: hold shows the original`, h0.ok && !(await picked()), say(h0));
    if (kind === 'carousel') {
      const [a, b] = await swipe();
      check(`${kind}, none picked: a swipe changes slide`, b === a + 1, `${a} -> ${b}`);
      await P.U.goChip(page, 1);
      await P.sleep(900);
    }

    const at = await P.pickOnCard(s);
    check(`${kind}: a photo can be picked`, !!at);
    // Somewhere on the card that is not the picked photo: a hold or swipe there is not a drag of it.
    await P.sleep(900);
    c = await P.card(page);
    // The carousel card has its full-width photo along the bottom: the bare paper is above the title.
    const off = [c.x + c.width * 0.5, c.y + c.height * (kind === 'carousel' ? 0.12 : 0.85)];
    check(`${kind}: the point off the photo is on the post`, await page.evaluate((o) => document.elementFromPoint(...o)?.tagName === 'CANVAS', off), off.map(Math.round).join(' '));
    const h1 = await hold(off);
    check(`${kind}, one picked: hold off the photo shows the original`, h1.ok, say(h1));
    const before = JSON.stringify((await P.stored(page)).data.pan ?? null);
    const h2 = await hold(at);
    console.log(`     ${kind}, one picked: hold ON the picked photo: ${say(h2)}, still picked ${await picked()}`);
    if (kind === 'carousel') {
      const [a, b] = await swipe(off[1]);
      const after = JSON.stringify((await P.stored(page)).data.pan ?? null);
      check(`${kind}, one picked: a swipe off the photo changes slide, and moves no photo`, b === a + 1 && after === before, `${a} -> ${b}, pan ${after}`);
    }
    await s.close();
  }
}
