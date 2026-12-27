/* Part `layout`: a Layout change keeps the dragged photo's place with the photo (or resets it), and puts it back on return. */
import * as P from './ui.mjs';

export async function run(check) {
  // Home cards whose design has Layout choices.
  for (const [kind, cardAt] of (process.env.CARDS || 'story:Photo dump story,festive:Festive card').split(',').map((v) => v.split(':'))) {
    P.CARD[kind] = cardAt;
    const s = await P.open({ reduce: true });
    const { page } = s;
    const files = [];
    for (let i = 0; i < 6; i++) files.push(await P.makePhoto(page, `${P.SC}/y${i}.jpg`, 1600 + i * 40, 1200, true));
    await P.post(s, kind, files);
    const q = await P.pickOnCard(s);
    await P.pinch(s, q, 2);
    await s.drag([q], [[q[0] + 40, q[1] + 30]]);
    const read = async () => {
      const d = await P.stored(page);
      // Which photo (by its stored order) holds a place, and the place.
      return (d.data.pan ?? []).map((p, i) => (p ? `#${i} ${p.z.toFixed(2)}:${p.u.toFixed(2)},${p.v.toFixed(2)}` : null)).filter(Boolean).join(' ') || 'auto';
    };
    const was = await read();
    if (await page.locator('.h-thumb.on:visible').count()) await page.locator('.h-thumb.on:visible').first().click();
    await P.sleep(900);
    const first = await P.pic(page);
    await P.U.useTool(page, 'look');
    const tabs = page.locator('.a-sheet [role=tab]:visible');
    if (await tabs.count()) await tabs.nth(0).click(), await P.sleep(600);
    const layouts = page.locator('.a-sheet button.layout:visible');
    const n = await layouts.count();
    const start = Math.max(0, await layouts.evaluateAll((e) => e.findIndex((b) => b.classList.contains('on'))));
    const seen = [];
    for (let i = 0; i < n; i++) {
      if (i === start) continue;
      await layouts.nth(i).click();
      await P.sleep(1200);
      seen.push(await read());
      await page.screenshot({ path: `${P.SC}/layout-${kind}-${i}.png` });
    }
    if (n < 2) {
      console.log(`     ${kind} card ${cardAt}: no Layout choices`);
      await s.close();
      continue;
    }
    check(`${kind} card ${cardAt}: ${n} layouts, the place stays with its photo or is reset`, was !== 'auto' && n > 1 && seen.every((v) => v === was || v === 'auto'), `was ${was}; ${seen.join(' | ')}`);
    await layouts.nth(start).click();
    await P.sleep(1500);
    const back = await read();
    const diff = P.dist(first, await P.pic(page));
    check(`${kind} card ${cardAt}: the first layout again looks as before`, back === was && diff < 2, `${back}, picture differs ${diff.toFixed(2)}`);
    await s.close();
  }
}
