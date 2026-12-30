#!/usr/bin/env node
/*
 * Retired templates (src/templates/retired.ts): no offering surface shows one, and a draft of each still opens, keeps its name and saves.
 * Needs the dev server (it imports the source modules): npx vite --port 5199; then node qa/retired.mjs
 */
import fs from 'node:fs';
import { launch, makeChecker } from './drafts-lib.mjs';

const URL_ = process.env.URL || 'http://localhost:5199/';
const { st, check } = makeChecker();
const L = await launch({});
// A phone from before the fixed copies (retired.ts, REPLACED): it has seen every card but those, one old design aside.
await L.page.addInitScript(() => window.localStorage.getItem('pq.seen.v1') ?? window.localStorage.setItem('pq.seen.v1', JSON.stringify(['d-two-cities', 'd-one-long-sentence'])));
await L.page.goto(URL_);
await L.page.waitForSelector('.grid .card');

const r = await L.page.evaluate(async () => {
  const [{ RETIRED }, h, seen, beats, { templateOf }, codec, { newDraft }, db, { saver }, store] = await Promise.all(
    ['templates/retired.ts', 'ui/homeSplit.ts', 'notify/seen.ts', 'music/ui/beatCards.ts', 'drafts/codec.ts', 'drafts/codec.ts', 'ui/Editor.tsx', 'drafts/db.ts', 'drafts/queue.ts', 'drafts/store.ts'].map((m) => import('/src/' + m)),
  );
  const offered = {
    home: [...h.SPLIT.personal, ...h.SPLIT.creator].map((c) => c.t.id),
    newNotices: seen.HOME_IDS,
    fromPhotos: (await import('/src/templates/designs/index.ts')).OFFERED.map((t) => t.id),
    reels: beats.beatCards().map((c) => c.t.id),
  };
  const drafts = [];
  for (const id of RETIRED) {
    try {
      const t = templateOf(id);
      const key = 'qa-' + id;
      await db.putDraft({ id: key, v: codec.VERSION, tplId: id, json: codec.encode(newDraft(t), () => 'none'), updated: Date.now(), status: 'draft', bytes: 1, photoIds: [], have: 0, total: t.slots });
      const open = async () => {
        const rec = await db.getDraft(key);
        return codec.decode(rec.json, rec.v, new Map());
      };
      const d = await open();
      const field = d.tpl.fields[0].key;
      saver.save(key, { ...d, text: { ...d.text, [field]: 'still mine' } }, undefined, 'draft');
      const ok = (await saver.flush()) && (await open()).text[field] === 'still mine';
      drafts.push({ id, ok, name: store.templateName(id, false), notif: h.notifNameOf(id) });
    } catch (e) {
      drafts.push({ id, ok: false, err: String(e) });
    }
  }
  return { ids: [...RETIRED], offered, drafts, unseen: seen.unseenIds().filter((id) => /^d-(new-keys|two-cities|one-long-sentence|her-hands)/.test(id)) };
});

for (const [surface, ids] of Object.entries(r.offered)) check(`${surface}: no retired template`, !ids.some((i) => r.ids.includes(i)));
check('fixed copies: only those whose old design was never seen count as new', r.unseen.join() === 'd-new-keys-b,d-her-hands-b', r.unseen.join());
const intake = [...fs.readFileSync(new URL('../src/creator/Intake.tsx', import.meta.url), 'utf8').matchAll(/tplId: '([^']+)'/g)].map((m) => m[1]);
check('intake: no retired template', intake.length > 1 && !intake.some((i) => r.ids.includes(i)), intake.join(', '));
const shown = await L.page.locator('[data-tid]').evaluateAll((els) => els.map((e) => e.dataset.tid));
check('Home on screen: no retired card', !shown.some((i) => r.ids.includes(i)), shown.length + ' cards');
for (const d of r.drafts) check(`${d.id}: draft opens and saves`, d.ok, d.err ?? `${d.name} / ${d.notif}`);

// Through the real UI: each draft opens from the drafts list into the editor, not a blank page.
for (const id of r.ids) {
  await L.page.goto(URL_);
  await L.page.evaluate(async (keep) => {
    const db = await import('/src/drafts/db.ts');
    const all = await db.listDrafts();
    const rec = all.find((x) => x.id === keep);
    await db.putDraft({ ...rec, updated: Date.now() + 1e6 });
  }, 'qa-' + id);
  await L.page.reload();
  // The draft itself, not the design's card: a card opens the template page.
  await L.page.getByRole('button', { name: `Open: ${r.drafts.find((d) => d.id === id).name}`, exact: true }).first().click();
  const editor = await L.page.waitForSelector('.editor canvas', { timeout: 10000 }).then(() => true, () => false);
  check(`${id}: opens in the editor from Home`, editor);
}
check('no page errors', !L.errors.length, L.errors.slice(0, 3).join(' | '));
await (L.browser ?? L.ctx).close();
console.log(`${st.n - st.bad}/${st.n}`);
process.exit(st.bad ? 1 : 0);
