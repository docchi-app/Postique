// Review: a song on the post, then "Another design", then Undo (the app's own functions). node qa/swp-review-song.mjs <url of a dev server>
import { launch } from './drafts-lib.mjs';
const { page: p } = await launch({});
await p.goto(process.argv[2]);
console.log(JSON.stringify(await p.evaluate(async () => {
  const m = (x) => import('/src/' + x);
  const [{ openChoice, replaceChoice }, { restore }, { DESIGNS }, { defaultSeq }] = await Promise.all([m('ui/fromPhotos.ts'), m('ui/history.ts'), m('templates/designs/index.ts'), m('engine/seq.ts')]);
  const [a, b] = DESIGNS.filter((t) => t.seq);
  const ph = [{ src: new File(['1'], '1'), w: 9, h: 9 }];
  const c = (t) => { const seq = defaultSeq(t); return { design: t, seq, order: Array(newN(t, seq)).fill(0), unused: [] }; };
  const { slotMap } = await m('engine/seq.ts'); function newN(t, seq) { return slotMap(t, seq).reading.length; }
  const first = { ...openChoice(ph, c(a)), reel: { len: 15, music: { id: 'song', start: 0 } } };
  const next = replaceChoice(first, ph, c(b)); const undone = restore(first, next);
  return { before: first.reel.music, afterAnotherDesign: next.reel?.music ?? null, afterUndo: undone.reel?.music ?? null };
})));
process.exit(0);
