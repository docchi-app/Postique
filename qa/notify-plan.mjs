/**
 * AC8a: unit tests of the notification rules (src/notify/plan.ts, src/notify/copy.ts) with a fake clock. No browser, no phone.
 *   node qa/notify-plan.mjs           (uses esbuild from node_modules, which Vite already brings)
 * Times are local; TZ is pinned so a run in any region gives the same answer.
 */
process.env.TZ = 'Asia/Kolkata';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const dir = mkdtempSync(join(tmpdir(), 'pq-plan-'));
const out = join(dir, 'plan.mjs');
await build({ entryPoints: ['src/notify/plan.ts', 'src/notify/copy.ts'], outdir: dir, bundle: false, format: 'esm', outExtension: { '.js': '.mjs' }, logLevel: 'error' });
const P = await import(pathToFileURL(join(dir, 'plan.mjs')).href);
const C = await import(pathToFileURL(join(dir, 'copy.mjs')).href);
rmSync(dir, { recursive: true, force: true });
void out;

const T = (d, h, m = 0) => new Date(2026, 11, d, h, m, 0, 0).getTime(); // December 2026: the 14th is a Monday
const H = 3600000;
const DAY = 24 * H;
const prefs = { draft: true, newDesigns: true, resetAt: 0 };
const draft = (id, updated, status = 'draft') => ({ id, status, updated });
const sent = (id, kind, at, extra = {}, state = 'delivered') => ({ id, kind, at, state, ...extra });
const nudge = (id, at, state = 'delivered') => sent('d-' + id + '-' + at, 'draft', at, { draftId: id }, state);
const firstDraft = (now, ledger = [], drafts = [draft('a', now)], p = prefs, cfg) => P.plan(now, ledger, drafts, [], p, cfg).find((x) => x.kind === 'draft');
const firstNew = (now, ledger = [], unseen = ['t1'], p = prefs, drafts = []) => P.plan(now, ledger, drafts, unseen, p).find((x) => x.kind === 'new');

let pass = 0;
let fail = 0;
const t = (name, fn) => {
  try {
    fn();
    pass++;
  } catch (e) {
    fail++;
    console.log('FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 4).join('\n     '));
  }
};
const hm = (ms) => {
  const d = new Date(ms);
  return `${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const same = (ms, want, msg) => assert.equal(hm(ms), hm(want), msg);

/* ---------- draft nudge: timing and the window */
t('nudge is ~3 h after leaving, inside the window', () => same(firstDraft(T(14, 11)).at, T(14, 14)));
t('window edge 09:59 (leave 06:59): outside, so the first 19:00 after it (same day)', () => same(firstDraft(T(14, 6, 59)).at, T(14, 19)));
t('window edge 10:00 (leave 07:00): inside, at 10:00', () => same(firstDraft(T(14, 7)).at, T(14, 10)));
t('window end 20:00 (leave 17:00): excluded, next day 19:00', () => same(firstDraft(T(14, 17)).at, T(15, 19)));
t('just before the end 19:59 (leave 16:59): inside', () => same(firstDraft(T(14, 16, 59)).at, T(14, 19, 59)));
t('window edge 21:59 (leave 18:59): next day 19:00', () => same(firstDraft(T(14, 18, 59)).at, T(15, 19)));
t('quiet-hours rollover: leave 23:30 lands 02:30 next day, goes to that day 19:00', () => same(firstDraft(T(14, 23, 30)).at, T(15, 19)));
t('leave 21:00: lands 00:00 next day, that day 19:00', () => same(firstDraft(T(14, 21)).at, T(15, 19)));
t('month boundary: 31 Dec 18:00 rolls to 1 Jan 19:00', () => same(firstDraft(new Date(2026, 11, 31, 18).getTime()).at, new Date(2027, 0, 1, 19).getTime()));
t('test config: 20 s, no window, any hour', () => {
  const now = T(14, 3);
  assert.equal(firstDraft(now, [], undefined, prefs, P.TEST_CONFIG).at, now + 20000);
});

/* ---------- which draft, how often */
t('picks the most recently edited unfinished draft', () => assert.equal(firstDraft(T(14, 11), [], [draft('old', 1), draft('new', 5), draft('mid', 3)]).draftId, 'new'));
t('a Saved ✓ draft is never nudged', () => assert.equal(firstDraft(T(14, 11), [], [draft('x', 9, 'saved')]), undefined));
t('once per draft, for life (delivered nudge)', () => assert.equal(firstDraft(T(14, 11), [nudge('a', T(10, 14))], [draft('a', 9)]), undefined));
t('a tapped nudge counts as used too', () => assert.equal(firstDraft(T(14, 11), [nudge('a', T(10, 14), 'tapped')], [draft('a', 9)]), undefined));
t('a nudge that was only planned (not delivered) does not use the draft up', () => assert.equal(firstDraft(T(14, 11), [nudge('a', T(14, 14), 'scheduled')], [draft('a', 9)]).draftId, 'a'));
t('next unnudged draft is chosen when the newest was nudged already', () => assert.equal(firstDraft(T(14, 11), [nudge('b', T(10, 14))], [draft('a', 1), draft('b', 9)]).draftId, 'a'));
t('draft switch off: no nudge', () => assert.equal(firstDraft(T(14, 11), [], undefined, { ...prefs, draft: false }), undefined));

/* ---------- caps: one a day, 3 drafts and 2 new-designs a week */
t('one a day: a delivered notification on the target day moves the nudge to the next day 19:00', () => same(firstDraft(T(14, 11), [nudge('z', T(14, 10))]).at, T(15, 19)));
t('one a day counts new-designs notifications too', () => same(firstDraft(T(14, 11), [sent('n1', 'new', T(14, 10), { ids: ['q'] })]).at, T(15, 19)));
t('3 drafts a week: the 4th waits until one leaves the 7-day window', () => {
  const ledger = [nudge('p', T(8, 14), 'tapped'), nudge('q', T(10, 14), 'tapped'), nudge('r', T(12, 14), 'tapped')];
  // Monday 14th: 8th is 6 days back, so 3 inside the window; the first day the 8th falls out of (at-7d, at] is the 15th 19:00 (7 d 5 h later)
  const at = firstDraft(T(14, 11), ledger, [draft('a', 9)]).at;
  same(at, T(15, 19));
});
t('week boundary: a nudge drops out of the 7-day count at exactly 7 days, not before', () => {
  const rest = [nudge('q', T(10, 14), 'tapped'), nudge('r', T(12, 14), 'tapped')];
  // 14 Dec 19:30 minus 7 days = 7 Dec 19:30. A nudge AT that moment no longer counts ...
  same(firstDraft(T(14, 16, 30), [nudge('p', T(7, 19, 30), 'tapped'), ...rest], [draft('a', 9)]).at, T(14, 19, 30));
  // ... one a minute later still does, so the nudge waits for the next day.
  same(firstDraft(T(14, 16, 30), [nudge('p', T(7, 19, 31), 'tapped'), ...rest], [draft('a', 9)]).at, T(15, 19));
});
t('2 new-designs notifications in a week: the 3rd waits', () => {
  const ledger = [sent('n1', 'new', T(10, 11), { ids: ['a'] }, 'tapped'), sent('n2', 'new', T(12, 11), { ids: ['b'] }, 'tapped')];
  const n = firstNew(T(14, 11), ledger, ['c']);
  assert.ok(n.at >= T(17, 0), hm(n.at));
});

/* ---------- new designs */
t('new designs: ~4 h after leaving, inside the window', () => same(firstNew(T(14, 11)).at, T(14, 15)));
t('new designs outside the window go to the next 11:00', () => same(firstNew(T(14, 18)).at, T(15, 11)));
t('nothing unseen (the first-run baseline) plans nothing', () => assert.equal(firstNew(T(14, 11), [], []), undefined));
t('a template already announced is not announced again', () => assert.equal(firstNew(T(14, 11), [sent('n1', 'new', T(13, 11), { ids: ['t1'] })], ['t1']), undefined));
t('only the new ones are announced (the earlier bundle is covered)', () => assert.deepEqual(firstNew(T(14, 11), [sent('n1', 'new', T(1, 11), { ids: ['t1'] })], ['t1', 't2']).ids, ['t2']));
t('a planned-only new-designs entry does not cover its templates', () => assert.deepEqual(firstNew(T(14, 11), [sent('n1', 'new', T(14, 15), { ids: ['t1'] }, 'scheduled')], ['t1']).ids, ['t1']));
t('new designs switch off: nothing', () => assert.equal(firstNew(T(14, 11), [], ['t1'], { ...prefs, newDesigns: false }), undefined));
t('draft beats new designs on the same day; new designs move to the next day', () => {
  const plan = P.plan(T(14, 11), [], [draft('a', 9)], ['t1'], prefs);
  assert.equal(plan.length, 2);
  same(plan[0].at, T(14, 14));
  assert.equal(plan[0].kind, 'draft');
  same(plan[1].at, T(15, 11));
});
t('a delivered draft nudge today also moves new designs to the next day', () => same(firstNew(T(14, 11), [nudge('z', T(14, 10))]).at, T(15, 11)));
t('both kinds can be planned for different days when the draft rolls over', () => {
  const plan = P.plan(T(14, 18), [], [draft('a', 9)], ['t1'], prefs);
  same(plan.find((x) => x.kind === 'draft').at, T(15, 19));
  same(plan.find((x) => x.kind === 'new').at, T(16, 11)); // 15th 11:00 is the draft's day (its slot is 19:00): the draft wins, new designs move on
});

/* ---------- ignored streak */
t('3 ignored in a row (both kinds) stop everything', () => {
  const ledger = [nudge('a', T(9, 14)), sent('n1', 'new', T(11, 11), { ids: ['x'] }), nudge('b', T(12, 14))];
  assert.equal(P.ignoredStreak(ledger, 0), 3);
  assert.deepEqual(P.plan(T(14, 11), ledger, [draft('c', 9)], ['t1'], prefs), []);
});
t('2 ignored still plan', () => assert.ok(firstDraft(T(14, 11), [nudge('a', T(9, 14)), nudge('b', T(12, 14))], [draft('c', 9)])));
t('a tap ends the streak', () => {
  const ledger = [nudge('a', T(8, 14)), nudge('b', T(9, 14), 'tapped'), nudge('c', T(10, 14)), nudge('d', T(12, 14))];
  assert.equal(P.ignoredStreak(ledger, 0), 2);
});
t('changing a switch in Settings resets the streak (resetAt)', () => {
  const ledger = [nudge('a', T(9, 14)), nudge('b', T(10, 14)), nudge('c', T(12, 14))];
  assert.deepEqual(P.plan(T(14, 11), ledger, [draft('x', 9)], [], prefs), []);
  assert.ok(P.plan(T(14, 11), ledger, [draft('x', 9)], [], { ...prefs, resetAt: T(13, 0) }).length === 1);
});

/* ---------- ledger helpers */
t('reconcile: shown = delivered; not shown (notifications were off) = dropped; waiting = dropped (about to be cancelled)', () => {
  const l = [sent('a', 'draft', T(14, 14), { draftId: 'a' }, 'scheduled'), sent('b', 'draft', T(14, 15), { draftId: 'b' }, 'scheduled'), sent('c', 'draft', T(15, 14), { draftId: 'c' }, 'scheduled'), sent('d', 'draft', T(1, 14), { draftId: 'd' }, 'tapped')];
  const out = P.reconcile(l, { pending: [{ id: 'c', at: T(15, 14) }], delivered: [{ id: 'a', at: T(14, 14, 3), posted: true }, { id: 'b', at: T(14, 15), posted: false }] }, T(14, 16));
  assert.deepEqual(out.map((e) => [e.id, e.state]), [['a', 'delivered'], ['d', 'tapped']]);
  assert.equal(out[0].at, T(14, 14, 3));
});
t('reconcile: due, armed (the phone accepted it), not waiting and not in the delivered log = delivered (the phone forgot it)', () => assert.equal(P.reconcile([sent('a', 'draft', T(14, 14), { armed: true }, 'scheduled')], { pending: [], delivered: [] }, T(14, 16))[0].state, 'delivered'));
t('reconcile: due but never armed (the app died before the phone took the list) is dropped, so the draft keeps its one nudge', () => {
  // Ledger saved, schedule() never reached the phone, the app is opened again after `at`: the entry must not count as sent.
  const l = [sent('d-x-1', 'draft', T(14, 14), { draftId: 'x' }, 'scheduled')];
  const out = P.reconcile(l, { pending: [], delivered: [] }, T(14, 16));
  assert.deepEqual(out, []);
  // ...and the draft is planned again (the lifetime nudge is unused).
  assert.equal(P.plan(T(14, 16), out, [draft('x', 9)], [], prefs).filter((p) => p.kind === 'draft' && p.draftId === 'x').length, 1);
  // The same entry armed and gone from the phone is delivered, and the draft is not planned again.
  const armed = P.reconcile([{ ...l[0], armed: true }], { pending: [], delivered: [] }, T(14, 16));
  assert.equal(armed[0].state, 'delivered');
  assert.equal(P.plan(T(14, 16), armed, [draft('x', 9)], [], prefs).filter((p) => p.draftId === 'x').length, 0);
});
t('applyTap marks the entry tapped; an unknown one is added', () => {
  const a = P.applyTap([sent('a', 'draft', T(14, 14), { draftId: 'a' })], { id: 'a', kind: 'draft', draftId: 'a' }, T(14, 15));
  assert.equal(a[0].state, 'tapped');
  const b = P.applyTap([], { id: 'zz', kind: 'new', ids: ['q'] }, T(14, 15));
  assert.deepEqual([b[0].id, b[0].state, b[0].kind], ['zz', 'tapped', 'new']);
});
t('prune keeps planned entries and nudges of live drafts, drops old sent ones', () => {
  const old = T(14, 0) - 90 * DAY;
  const l = [nudge('a', old), nudge('b', old), sent('n', 'new', old, { ids: ['x'] }), sent('s', 'draft', T(20, 1), { draftId: 'a' }, 'scheduled')];
  const out = P.prune(l, T(14, 0), new Set(['a']));
  assert.deepEqual(out.map((e) => e.id).sort(), [l[0].id, 's'].sort());
});

/* ---------- copy */
t('copy: rotation is stable per draft id and covers all three', () => {
  assert.equal(C.rotationOf('abc'), C.rotationOf('abc'));
  const seen = new Set(Array.from({ length: 60 }, (_, i) => C.rotationOf('draft-' + i)));
  assert.equal(seen.size, 3);
});
t('copy: exact strings', () => {
  assert.deepEqual(C.draftCopy('Photo dump', 3, 8, 0), { title: 'Your Photo dump is still buffering 👀', body: "So close. 3 more photos and it's ready to post." });
  assert.deepEqual(C.draftCopy('Photo dump', 1, 8, 0).body, "So close. 1 more photo and it's ready to post.");
  assert.deepEqual(C.draftCopy('post', 4, 8, 1), { title: 'Chai still hot? Finish your post', body: '4 photos to go. Beat the chai going cold ☕' });
  assert.equal(C.draftCopy('post', 1, 8, 1).body, '1 photo to go. Beat the chai going cold ☕');
  assert.deepEqual(C.draftCopy('Trip', 2, 8, 2), { title: "Plot twist: your Trip isn't done", body: '2 photos left. Tap to write the ending.' });
  assert.equal(C.draftCopy('Trip', 1, 8, 2).body, '1 photo left. Tap to write the ending.');
  assert.deepEqual(C.draftCopy('Trip', 0, 8, 1), { title: 'Your Trip is ready to post', body: 'All photos are in. One tap to export.' });
  assert.deepEqual(C.PUBLIC_DRAFT, { title: 'Your draft is still buffering 👀', body: 'Tap to pick it back up.' });
  assert.deepEqual(C.newCopy(['Trip']), { title: 'Your feed is about to get a glow-up', body: 'Trip just dropped. Tap to try it with your photos.' });
  assert.deepEqual(C.newCopy(['Trip', 'Besties', 'x']), { title: '3 new designs just dropped', body: 'Trip and more. Tap to see them.' });
});

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
