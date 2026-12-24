#!/usr/bin/env node
/* node qa/design-engine/best.mjs: how many designs must be arranged (BEST, rank.ts) for the same first design as arranging all: the ten sets of arrange-sets.mjs and 30 random draws. */
import { openShow } from './page.mjs';
const PARTS = [['1', '3', '8', '20'], ['dark', 'group', 'wide'], ['upright', 'screenshots', 'same moment']];
const rows = (await Promise.all(PARTS.map(async (names, k) => {
  const { page, close } = await openShow();
  try {
    return await page.evaluate(async ([n, d]) => (await import('/qa/design-engine/arrange-sets.ts')).firsts(n, d), [names, Array.from({ length: 10 }, (_, i) => k * 10 + i + 1)]);
  } finally {
    await close();
  }
}))).flat();
for (const k of [4, 6, 8, 10, 12]) {
  const off = rows.filter((r) => r.full && r.by[Math.min(k, r.by.length) - 1].id !== r.full.id);
  const of = (named) => `${off.filter((r) => named !== r.name.startsWith('draw')).length} of ${rows.filter((r) => named !== r.name.startsWith('draw')).length}`;
  console.log(`best ${k}: another first design in ${of(true)} sets, ${of(false)} draws`);
  // Score: face faults, repeats and poor photos, look-alikes, photos left out, colour near the paper's.
  for (const r of off) { const g = r.by[k - 1]; console.log(`  ${r.name} (${r.photos}): ${g.id} [${g.score}] instead of ${r.full.id} [${r.full.score}]`); }
}
console.log('needed, set by set:', rows.map((r) => `${r.name} ${r.full ? 1 + r.by.findLastIndex((b) => b.id !== r.full.id) + 1 : '-'}`).join(', '));
