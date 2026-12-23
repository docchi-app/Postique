/*
 * Does every photo of a strip, contact sheet or grid stay in its place? The page behind paper.mjs.
 * The parts as they are in the post (after pullBack and clearJoins) against the design: a set may move or shrink, but as one.
 */
import { compileDesign, partsNow } from '../../src/engine/design/compile';
import { expand } from '../../src/engine/design/parts';
import type { Design, FreePart } from '../../src/engine/design/types';
import { defaultSeq, slideList } from '../../src/engine/seq';
import type { SeqSlide } from '../../src/engine/types';
import { facePhotos } from './faces';

type Boxy = FreePart & { x: number; y: number; w: number; h: number };
/** `turn`: the test photos start that many places further on, so other faces meet the joins. */
export async function paper(d: Design, turns: number, minus: boolean) {
  const t = compileDesign(d);
  const all = defaultSeq(t.seq!);
  // Also without each middle slide in turn: then `pullBack` works too.
  const seqs: SeqSlide[][] = minus && all.length > 1 ? [all, ...all.map((_, k) => all.filter((_, j) => j !== k))] : [all];
  const out: string[] = [];
  let looked = 0;
  for (const seq of seqs) {
    const list = slideList(t, seq);
    const count = Math.max(...list.flatMap((p) => p.slots)) + 1;
    const base = await facePhotos(count, (photos) => ({ template: t, photos, text: {}, accent: t.accents[0], watermark: false, seq }) as never);
    for (let turn = 0; turn < turns; turn++) {
      const photos = base.map((_, i) => base[(i + turn) % base.length]);
      list.forEach((p, i) => {
        // The slide's own design: by its words and spots, a repeated middle slide has the same.
        const now = partsNow(t, seq, photos, i) as Boxy[];
        const at = [...t.seq!.head, ...t.seq!.body, ...t.seq!.tail].indexOf(p.slide);
        let q = 0;
        for (const made of d.slides[at].parts) {
          const was = expand([made]) as Boxy[];
          const from = q;
          q += was.length;
          if (made.kind !== 'strip' && made.kind !== 'contact' && made.kind !== 'grid') continue;
          const a = was[0];
          const b = now[from];
          const k = b.w / a.w;
          was.forEach((o, j) => {
            if (!j) return;
            looked++;
            const n = now[from + j];
            const off = Math.hypot(n.x - b.x - (o.x - a.x) * k, n.y - b.y - (o.y - a.y) * k);
            if (off > 0.05) out.push(`${seq.length} middle slides, photos +${turn}, slide ${i + 1}: ${made.kind} photo ${j} is ${off.toFixed(1)} off its place`);
          });
        }
      });
    }
  }
  return { looked, out: [...new Set(out)] };
}
