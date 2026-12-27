#!/usr/bin/env node
/* node qa/design-engine/calm-sets.mjs [base=8b15bef]: the full order of the designs offered, now and with rank.ts as it was at `base`, for the ten photo sets of
 * arrange-sets.ts and 2-photo picks out of them: with 2 or more photos it must be equal. One photo is printed to be read. */
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openShow } from './page.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const old = `${root}src/engine/design/_rank_base.ts`;
writeFileSync(old, execFileSync('git', ['show', `${process.argv[2] ?? '8b15bef'}:src/engine/design/rank.ts`], { cwd: root }));
let bad = 0;
try {
  const { page, close } = await openShow();
  try {
    const rows = await page.evaluate(async () => {
      const { setsOf } = await import('/qa/design-engine/arrange-sets.ts');
      const now = await import('/src/engine/design/rank.ts');
      const was = await import('/src/engine/design/_rank_base.ts');
      const { OFFERED } = await import('/src/templates/designs/index.ts');
      const sets = Object.entries(await setsOf());
      for (const [name, photos] of [...sets]) for (const k of [0, 2]) if (photos.length >= k + 2 && photos.length > 2) sets.push([`2 of ${name}, from ${k}`, photos.slice(k, k + 2)]);
      /** The whole list as the app makes it: with the design told early, and with all of them arranged. */
      const orders = (m, photos) => {
        const list = m.forAny(OFFERED);
        let first;
        const steps = m.rankSteps(list, photos, undefined, (r) => (first = r));
        let s = steps.next();
        while (!s.done) s = steps.next();
        const row = (r) => `${r.tpl.id} [${r.score.map((v) => +v.toFixed(6))}] ${r.made.order}`;
        return { early: first?.tpl.id, steps: s.value.map(row), all: m.rank(list, photos).map(row) };
      };
      return sets.map(([name, photos]) => ({ name, photos: photos.length, was: orders(was, photos), now: orders(now, photos) }));
    });
    for (const { name, photos, was, now } of rows) {
      const equal = JSON.stringify(was) === JSON.stringify(now);
      const short = (o) => o.steps.map((r) => r.split(' ')[0].slice(2)).join(' ');
      if (photos === 1) console.log(`${name} (1): was ${short(was)}\n${name} (1): now ${short(now)} · told early ${now.early}`);
      else {
        if (!equal) bad++;
        console.log(`${name} (${photos}): ${equal ? 'equal' : 'DIFFERENT'} · ${now.steps.length} designs, first ${now.steps[0]?.split(' ')[0]}${equal ? '' : `\n  was ${was.steps.join(' | ')}\n  now ${now.steps.join(' | ')}`}`);
      }
    }
    const two = rows.filter((r) => r.photos > 1);
    console.log(`2 or more photos: ${two.length - bad} of ${two.length} equal`);
  } finally {
    await close();
  }
} finally {
  rmSync(old);
}
process.exitCode = bad ? 1 : 0;
