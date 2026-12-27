// The finder of example words (src/engine/examples.ts) over every template at its default words. Templates load through Vite.
// Run: node --test qa/example-words.test.mjs     Also writes the printed table: WRITE_TABLE=1 node --test qa/example-words.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
after(() => vite.close());
const { TEMPLATES } = await vite.ssrLoadModule('/src/templates/index.ts');
const { exampleWords, copyText, written } = await vite.ssrLoadModule('/src/engine/examples.ts');
const { plainOf } = await vite.ssrLoadModule('/src/engine/design/compile.ts');
const { defaultSeq, seqFields } = await vite.ssrLoadModule('/src/engine/seq.ts');
const { layoutOf } = await vite.ssrLoadModule('/src/engine/layout.ts');
const { slotMap } = await vite.ssrLoadModule('/src/engine/seq.ts');
const { savedDraft } = await vite.ssrLoadModule('/src/ui/seqEdit.ts');

/** A new post of `tpl`, as the editor opens it (no photos). */
function draft(tpl, set = 'en', over = {}) {
  const seq = tpl.seq ? defaultSeq(tpl.seq) : undefined;
  const text = copyText(tpl, set, layoutOf(tpl), seq);
  return { tpl, raw: [], crop: [], text: { ...text, ...over }, ...(seq ? { seq } : {}), grid: tpl.layouts ? { layout: tpl.layouts[0].id } : undefined };
}
const byId = (id) => TEMPLATES.find((t) => t.id === id);
const texts = (d) => exampleWords(d).map((w) => w.text);
/** Creator posts are never asked. */
const creator = (t) => t.id.startsWith('cr-');
const PERSONAL = TEMPLATES.filter((t) => !creator(t));

test('every price and contact at default words is found, and listed first', () => {
  for (const t of PERSONAL) {
    const d = draft(t);
    const found = exampleWords(d);
    const fields = t.seq ? seqFields(t, d.seq) : t.fields;
    for (const f of fields) {
      const v = d.text[f.key] ?? '';
      if (/₹\s?\d|\bRs\.?\s?\d|\bDM\b|message to order/.test(v)) assert.ok(found.some((w) => w.key === f.key && w.strong), `${t.id} ${f.key}=${v}`);
    }
    const firstWeak = found.findIndex((w) => !w.strong);
    if (firstWeak >= 0) assert.ok(found.slice(firstWeak).every((w) => !w.strong), `${t.id}: strong words come first`);
  }
});

test('furniture is never named', () => {
  for (const t of PERSONAL)
    for (const w of exampleWords(draft(t))) {
      assert.ok(!/\bswipe\b/i.test(w.text), `${t.id}: ${w.text}`);
      assert.ok(!/^\d{1,2}\/\d{1,2}$|^\p{L}$|^0\d$/u.test(w.text.trim()), `${t.id}: ${w.text}`);
      assert.ok(/[\p{L}\p{N}]/u.test(w.text), `${t.id}: ${w.text}`);
    }
});

test('the Hinglish set counts too', () => {
  const t = PERSONAL.find((x) => x.copy?.hinglish && exampleWords(draft(x, 'hinglish')).length);
  assert.ok(t);
  assert.ok(exampleWords(draft(t, 'hinglish')).length > 0);
});

test('a price is named; a changed or emptied one is not', () => {
  const t = byId('drop');
  assert.equal(texts(draft(t))[0], '₹1,299');
  assert.equal(exampleWords(draft(t))[0].strong, true);
  assert.ok(!texts(draft(t, 'en', { price: '₹450' })).includes('₹450'));
  assert.ok(!exampleWords(draft(t, 'en', { price: '' })).some((w) => w.key === 'price'));
});

test('all words changed: nothing to ask', () => {
  for (const t of PERSONAL) {
    const d = draft(t);
    const own = Object.fromEntries(Object.keys(d.text).map((k) => [k, 'mine ' + k]));
    assert.deepEqual(exampleWords(draft(t, 'en', own)), [], t.id);
  }
});

test('a post started with own photos and plain words is not asked, unless a price or contact stays', () => {
  for (const t of PERSONAL.filter((x) => x.design?.plain)) assert.deepEqual(exampleWords(draft(plainOf(t))).filter((w) => !w.strong), [], t.id);
});

test('a design names its cover and end words, not only the words of its middle slides', () => {
  const t = texts(draft(byId('d-two-days-udaipur')));
  assert.ok(t.includes('two days in Udaipur'), t.join(' | '));
  assert.ok(texts(draft(byId('d-two-cities'))).includes('Toronto'));
});

test('a counted sentence follows the same rules', () => {
  const t = byId('w0-tips');
  assert.ok(texts(draft(t)).some((v) => /3 carousel mistakes/.test(v)));
});

test('a slide that is not saved does not count', () => {
  // A post with its own photos drops the body slides that have neither a photo nor words of the person's.
  const bodies = (t, d) => slotMap(t, d.seq).bodies.filter((b) => b.count > 0);
  const on = (d, b) => exampleWords(d).filter((w) => w.key.startsWith(`${b.id}.`));
  /** A post of `t` with a photo in every spot but those of `b`. */
  const filled = (t, b) => {
    const d = draft(t);
    d.raw = Array.from({ length: slotMap(t, d.seq).reading.length }, (_, i) =>
      b && i >= b.start && i < b.start + b.count ? null : { width: 10, height: 10 },
    );
    return d;
  };
  let tried = 0;
  for (const t of PERSONAL.filter((x) => x.seq?.own)) {
    for (const b of bodies(t, draft(t))) {
      const named = on(filled(t), b);
      if (!named.length) continue;
      const d = filled(t, b);
      // Only where the files really leave the slide out (a post keeps its fewest slides).
      if (savedDraft(d).seq.some((x) => x.id === b.id)) continue;
      tried++;
      assert.deepEqual(on(d, b), [], `${t.id} ${b.id}: words of a slide that is left out`);
    }
  }
  assert.ok(tried > 0, 'no slide with example words is ever left out: this test checks nothing');
});

test('a Creator post is never asked', () => {
  for (const t of TEMPLATES.filter(creator)) assert.deepEqual(exampleWords({ ...draft(t), creator: { job: t.id, show: {} } }), [], t.id);
});

test('the table of all templates', () => {
  const cell = (s) => s.replace(/\n/g, ' / ').replace(/\|/g, '\\|');
  const rows = PERSONAL.map((t) => {
    const d = draft(t);
    const found = exampleWords(d);
    const keys = new Set(found.map((w) => w.key));
    const fields = t.seq ? seqFields(t, d.seq) : t.fields;
    const rest = fields.filter((f) => !keys.has(f.key) && (d.text[f.key] ?? '').trim()).map((f) => d.text[f.key]);
    const uniq = (a) => [...new Set(a)].map(cell).join(' · ') || '—';
    return `| ${t.id}${t.hidden ? ' (hidden)' : ''} | ${uniq(found.map((w) => (w.strong ? `**${w.text}**` : w.text)))} | ${uniq(rest)} |`;
  });
  assert.equal(rows.length, PERSONAL.length);
  if (!process.env.WRITE_TABLE) return;
  const head = `# Example words, every template at its default words\n\nWritten by \`WRITE_TABLE=1 node --test qa/example-words.test.mjs\`. English set. **Bold**: a price or a contact (listed first). Creator posts are never asked and are not listed. ${rows.length} templates.\n\n| id | words that count | words that do not |\n|---|---|---|\n`;
  writeFileSync(new URL('../docs/team/features/example-words-table.md', import.meta.url), head + rows.join('\n') + '\n');
});

test('the reminder writes up to three words, or all four; "and N more" is for 2 or more', () => {
  const of = (n) => written(['a', 'b', 'c', 'd', 'e'].slice(0, n));
  assert.deepEqual([1, 3, 4, 5].map((n) => [of(n).list.length, of(n).more]), [[1, 0], [3, 0], [4, 0], [3, 2]]);
});
