/*
 * A post with the plain words, saved and opened again: the same words and name come back. In the app's own database, through
 * its own save, list and open code.   npx vite --port 5199 & node qa/design-engine/plain.mjs        (env DEV)
 */
import { chromium } from '../drafts-lib.mjs';

const DEV = process.env.DEV || 'http://localhost:5199/';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(DEV);

const run = () =>
  page.evaluate(async () => {
    const { decode, encode, templateOf } = await import('/src/drafts/codec.ts');
    const { saver } = await import('/src/drafts/queue.ts');
    const db = await import('/src/drafts/db.ts');
    const { templateName } = await import('/src/drafts/store.ts');
    const { plainOf } = await import('/src/engine/design/compile.ts');
    const { DESIGNS } = await import('/src/templates/designs/index.ts');
    const { defaultSeq, seqText } = await import('/src/engine/seq.ts');

    const bad = [];
    let n = 0;
    const check = (name, ok) => (n++, ok || bad.push(name));
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // every word that was stored, as decode gives it back
    const same = (got, want) => Object.entries(want).every(([k, v]) => got[k] === v);
    const draftOf = (tpl, text) => ({ tpl, seq: defaultSeq(tpl.seq), raw: Array(tpl.slots).fill(null), filter: 'original', strength: 70, text, accent: tpl.accents[0], watermark: true, type: {}, crop: Array(tpl.slots).fill('auto') });
    const save = async (id, draft) => {
      saver.save(id, draft, null, 'draft');
      check(`${id}: saved`, await saver.flush());
      return db.getDraft(id);
    };
    const open = (rec) => decode(rec.json, rec.v, new Map());
    const listed = async (tplId) => (await db.listDrafts()).filter((r) => r.tplId === tplId);

    const list = DESIGNS.filter((t) => t.design.plain);
    check(`designs with plain words: ${list.length}, want 31 (5 of them single posts)`, list.length === 31);
    for (const t of list) {
      const d = t.id;
      const json = (await import(`/src/templates/designs/${d.slice(2)}.json`)).default;
      const live = templateOf(d);
      const tpl = plainOf(live);
      const seq = defaultSeq(tpl.seq);
      const en = seqText(tpl, seq, 'en');
      const hindi = seqText(tpl, seq, 'hindi');
      const liveEn = seqText(live, defaultSeq(live.seq), 'en');
      const liveHindi = seqText(live, defaultSeq(live.seq), 'hindi');
      const [a, b] = Object.keys(en).filter((k) => en[k]);
      // A single post is for any photo as it is: both sets are the same words.
      check(`${d}: plain words are not the live ones`, eq(en, liveEn) === (live.seq.max === 1));
      // The plain words have their own Hindi wherever the live ones do (D-124: none was written after that).
      check(`${d}: Hindi differs from English`, !eq(en, hindi) || eq(liveEn, liveHindi));
      const cases = { untouched: en, changed: { ...en, [a]: 'changed' }, cleared: { ...en, [b]: '' }, hindi };
      for (const [name, text] of Object.entries(cases)) {
        const id = `${d}-${name}`;
        const rec = await save(id, draftOf(tpl, text));
        check(`${id}: record marked plain`, rec.plain === true && JSON.parse(rec.json).plain === true);
        const got = await open(rec);
        check(`${id}: same words back`, same(got.text, text));
        check(`${id}: opens as the plain template`, got.tpl === tpl);
        check(`${id}: listed under the neutral name`, templateName(d, false, rec.plain) === json.plainName.en && templateName(d, true, rec.plain) === json.plainName.hi);
        check(`${id}: opened under the neutral name`, got.tpl.name === json.plainName.en && got.tpl.nameHi === json.plainName.hi);
      }
      // a record that lost a key is filled with the plain word, not the live one
      const rec = await db.getDraft(`${d}-untouched`);
      const filled = await open({ ...rec, json: JSON.stringify({ ...JSON.parse(rec.json), text: {} }) });
      check(`${d}: missing keys take the plain words`, tpl.fields.every((f) => filled.text[f.key] === f.value));
      await db.deleteDrafts((await listed(d)).map((r) => r.id));

      // an old record has no mark: the live words, also for any key it left out
      const old = await save(`${d}-old`, draftOf(live, liveEn));
      check(`${d} old: no mark`, !old.plain && !('plain' in JSON.parse(old.json)));
      const got = await open(old);
      check(`${d} old: live template and words`, got.tpl === live && same(got.text, liveEn));
      const bare = await open({ ...old, json: JSON.stringify({ ...JSON.parse(old.json), text: {} }) });
      check(`${d} old: missing keys take the live words`, live.fields.every((f) => bare.text[f.key] === f.value));
      check(`${d} old: live name`, templateName(d, false, old.plain) === templateName(d, false) && templateName(d, false) === live.name);

      // one unfinished draft each: opening again continues the one of the same kind (App.openNew)
      await save(`${d}-p`, draftOf(tpl, en));
      check(`${d}: a plain open does not continue the live draft`, (await db.unfinishedOf(d, true)) === `${d}-p`);
      check(`${d}: a live open does not continue the plain draft`, (await db.unfinishedOf(d, false)) === `${d}-old`);
      await save((await db.unfinishedOf(d, true)) ?? `${d}-p2`, draftOf(tpl, { ...en, [a]: 'again' }));
      const all = await listed(d);
      check(`${d}: two drafts, one plain and one live`, all.length === 2 && all.filter((r) => r.plain).length === 1);
      await db.deleteDrafts(all.map((r) => r.id));
    }

    // left on the device for the Home screen below
    const live = templateOf(list[0].id);
    const tpl = plainOf(live);
    await save('home-plain', draftOf(tpl, seqText(tpl, defaultSeq(tpl.seq), 'en')));
    return { bad, n, name: tpl.name, liveName: live.name };
  });

const res = await run();
// The name Home really writes on the draft's card, after a fresh start.
await page.reload();
const card = page.locator('[data-draft="home-plain"]');
await card.waitFor();
const shown = await card.innerText();
res.n++;
if (!shown.includes(res.name) || shown.includes(res.liveName)) res.bad.push(`Home card says "${shown.replace(/\n/g, ' / ')}", want ${res.name}`);
for (const e of errors) res.bad.push('page error: ' + e);
for (const f of res.bad.slice(0, 30)) console.log('FAIL ' + f);
console.log(`${res.n} checks, ${res.bad.length} failed`);
await browser.close();
process.exit(res.bad.length ? 1 : 0);
